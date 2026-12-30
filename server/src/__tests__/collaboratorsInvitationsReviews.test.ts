import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../app.js';
import { User } from '../models/User.js';

let mongoServer: MongoMemoryServer;
const CSRF = { 'X-Requested-With': 'XMLHttpRequest' };

async function registerAndUpdate(
  name: string,
  email: string,
  profile: Record<string, unknown>
) {
  const agent = request.agent(app);
  const reg = await agent.post('/api/v1/auth/register').set(CSRF).send({
    name,
    email,
    password: 'Password123',
  });
  expect(reg.status).toBe(201);
  if (Object.keys(profile).length > 0) {
    const upd = await agent.patch('/api/v1/users/me').set(CSRF).send(profile);
    expect(upd.status).toBe(200);
  }
  return { agent, userId: reg.body.data.user.id as string };
}

describe('Find Collaborators, Invitations & Reviews', () => {
  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
  }, 60000);

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  beforeEach(async () => {
    const collections = await mongoose.connection.db?.collections();
    if (collections) {
      for (const col of collections) {
        await col.deleteMany({});
      }
    }
  });

  describe('Skill-Based Collaborator Search', () => {
    it('supports single skill, multi-keyword, case-insensitive search, pagination, and exclusions', async () => {
      const alice = await registerAndUpdate('Alice Owner', 'alice@example.com', {
        skills: ['React', 'TypeScript'],
        experienceLevel: 'advanced',
      });
      await registerAndUpdate('Bob Fullstack', 'bob@example.com', {
        skills: ['React', 'Node.js', 'MongoDB'],
        experienceLevel: 'intermediate',
        availability: 'Weekends',
      });
      await registerAndUpdate('Charlie Backend', 'charlie@example.com', {
        skills: ['Node.js', 'Express.js', 'Python'],
        experienceLevel: 'intermediate',
      });
      const suspended = await registerAndUpdate('Suspended User', 'susp@example.com', {
        skills: ['React', 'Node.js'],
      });
      await User.findByIdAndUpdate(suspended.userId, { $set: { accountStatus: 'suspended' } });

      // Search by React (case-insensitive) -> excludes Alice (current user) & Suspended User -> returns Bob
      const reactRes = await alice.agent.get('/api/v1/collaborators?q=react');
      expect(reactRes.status).toBe(200);
      expect(reactRes.body.data).toHaveLength(1);
      expect(reactRes.body.data[0].name).toBe('Bob Fullstack');
      expect(reactRes.body.data[0].averageRating).toBeNull();
      expect(reactRes.body.data[0].reviewCount).toBe(0);

      // Search by Node.js -> returns Bob and Charlie
      const nodeRes = await alice.agent.get('/api/v1/collaborators?q=Node.js');
      expect(nodeRes.status).toBe(200);
      expect(nodeRes.body.data).toHaveLength(2);

      // Multi-skill search "React Node.js" -> only Bob has both
      const multiRes = await alice.agent.get('/api/v1/collaborators?q=React%20Node.js');
      expect(multiRes.status).toBe(200);
      expect(multiRes.body.data).toHaveLength(1);
      expect(multiRes.body.data[0].name).toBe('Bob Fullstack');

      // Pagination check
      const page1 = await alice.agent.get('/api/v1/collaborators?page=1&limit=1');
      expect(page1.status).toBe(200);
      expect(page1.body.data).toHaveLength(1);
      expect(page1.body.meta.total).toBe(2);
      expect(page1.body.meta.totalPages).toBe(2);
    });
  });

  describe('Project Invitations Lifecycle & Security', () => {
    it('supports send, duplicate prevention, self-invite rejection, accept, decline, withdraw, and capacity enforcement', async () => {
      const owner = await registerAndUpdate('Owner One', 'owner@example.com', {
        skills: ['Product'],
      });
      const dev1 = await registerAndUpdate('Dev One', 'dev1@example.com', {
        skills: ['React'],
      });
      const dev2 = await registerAndUpdate('Dev Two', 'dev2@example.com', {
        skills: ['Node.js'],
      });

      const projRes = await owner.agent.post('/api/v1/projects').set(CSRF).send({
        title: 'Build Real Collaboration App',
        description: 'A real collaborative project built by a focused two-person team.',
        category: 'web_development',
        requiredSkills: ['React', 'Node.js'],
        requiredRoles: [
          { title: 'Frontend Developer', count: 1 },
          { title: 'Backend Developer', count: 1 },
        ],
        expectedDuration: '4 weeks',
        teamSize: 2, // owner + 1 member max
      });
      expect(projRes.status).toBe(201);
      const projectId = projRes.body.data.project._id as string;

      // Reject self-invitation
      const selfInv = await owner.agent.post('/api/v1/invitations').set(CSRF).send({
        projectId,
        inviteeId: owner.userId,
        roleTitle: 'Frontend Developer',
        message: 'Inviting myself should fail validation.',
      });
      expect(selfInv.status).toBe(400);

      // Reject unauthorized invitation from non-owner
      const unauthInv = await dev1.agent.post('/api/v1/invitations').set(CSRF).send({
        projectId,
        inviteeId: dev2.userId,
        roleTitle: 'Backend Developer',
        message: 'I do not own this project so this should fail.',
      });
      expect(unauthInv.status).toBe(403);

      // Send valid invitation to dev1
      const inv1 = await owner.agent.post('/api/v1/invitations').set(CSRF).send({
        projectId,
        inviteeId: dev1.userId,
        roleTitle: 'Frontend Developer',
        message: 'We would love your React skills on the frontend!',
      });
      expect(inv1.status).toBe(201);
      const inv1Id = inv1.body.data.invitation._id as string;

      // Prevent duplicate pending invitation
      const dupInv = await owner.agent.post('/api/v1/invitations').set(CSRF).send({
        projectId,
        inviteeId: dev1.userId,
        roleTitle: 'Frontend Developer',
        message: 'Duplicate pending invitation should be rejected.',
      });
      expect(dupInv.status).toBe(409);

      // Send valid invitation to dev2
      const inv2 = await owner.agent.post('/api/v1/invitations').set(CSRF).send({
        projectId,
        inviteeId: dev2.userId,
        roleTitle: 'Backend Developer',
        message: 'Join us as our backend developer!',
      });
      expect(inv2.status).toBe(201);
      const inv2Id = inv2.body.data.invitation._id as string;

      // Security: dev2 cannot accept dev1's invitation
      const hijack = await dev2.agent.patch(`/api/v1/invitations/${inv1Id}/accept`).set(CSRF);
      expect(hijack.status).toBe(403);

      // dev1 accepts invitation -> becomes active team member & fills teamSize=2
      const accept1 = await dev1.agent.patch(`/api/v1/invitations/${inv1Id}/accept`).set(CSRF);
      expect(accept1.status).toBe(200);
      expect(accept1.body.data.invitation.status).toBe('accepted');

      // dev2 tries to accept -> rejected due to capacity overflow (teamSize=2 already reached)
      const accept2 = await dev2.agent.patch(`/api/v1/invitations/${inv2Id}/accept`).set(CSRF);
      expect(accept2.status).toBe(409);

      // Owner withdraws inv2
      const withdraw2 = await owner.agent.patch(`/api/v1/invitations/${inv2Id}/withdraw`).set(CSRF);
      expect(withdraw2.status).toBe(200);
      expect(withdraw2.body.data.invitation.status).toBe('withdrawn');

      // Inviting to closed/paused project fails
      await owner.agent
        .patch(`/api/v1/projects/${projectId}`)
        .set(CSRF)
        .send({ recruitmentStatus: 'closed' });
      const closedInv = await owner.agent.post('/api/v1/invitations').set(CSRF).send({
        projectId,
        inviteeId: dev2.userId,
        roleTitle: 'Backend Developer',
        message: 'Should fail because recruitment is closed.',
      });
      expect(closedInv.status).toBe(400);
    });

    it('supports declining an invitation', async () => {
      const owner = await registerAndUpdate('Owner Two', 'owner2@example.com', {});
      const dev = await registerAndUpdate('Dev Decline', 'devdec@example.com', {});

      const projRes = await owner.agent.post('/api/v1/projects').set(CSRF).send({
        title: 'Decline Flow Test Project',
        description: 'Testing declining a project invitation cleanly.',
        category: 'open_source',
        requiredSkills: ['TypeScript'],
        expectedDuration: '2 weeks',
        teamSize: 3,
      });
      const projectId = projRes.body.data.project._id as string;

      const inv = await owner.agent.post('/api/v1/invitations').set(CSRF).send({
        projectId,
        inviteeId: dev.userId,
        roleTitle: 'Contributor',
        message: 'Would you like to collaborate on this open-source tool?',
      });
      const invId = inv.body.data.invitation._id as string;

      const dec = await dev.agent.patch(`/api/v1/invitations/${invId}/decline`).set(CSRF);
      expect(dec.status).toBe(200);
      expect(dec.body.data.invitation.status).toBe('declined');

      const rec = await dev.agent.get('/api/v1/invitations/received?status=declined');
      expect(rec.status).toBe(200);
      expect(rec.body.data.invitations).toHaveLength(1);
    });
  });

  describe('Completed Project Reviews & Reputation', () => {
    it('enforces completion, membership, no self/duplicate reviews, and calculates genuine averages', async () => {
      const owner = await registerAndUpdate('Review Owner', 'revowner@example.com', {});
      const member = await registerAndUpdate('Review Member', 'revmember@example.com', {});
      const outsider = await registerAndUpdate('Outsider User', 'outsider@example.com', {});

      const projRes = await owner.agent.post('/api/v1/projects').set(CSRF).send({
        title: 'Completed Collaboration Project',
        description: 'A project that goes from open to completed for genuine reviews.',
        category: 'web_development',
        requiredSkills: ['React'],
        expectedDuration: '3 weeks',
        teamSize: 3,
      });
      const projectId = projRes.body.data.project._id as string;

      // Member joins via invitation
      const inv = await owner.agent.post('/api/v1/invitations').set(CSRF).send({
        projectId,
        inviteeId: member.userId,
        roleTitle: 'Frontend Developer',
        message: 'Join this project so we can build it together.',
      });
      await member.agent
        .patch(`/api/v1/invitations/${inv.body.data.invitation._id}/accept`)
        .set(CSRF);

      // Reject review before project completion
      const earlyRev = await owner.agent.post('/api/v1/reviews').set(CSRF).send({
        projectId,
        revieweeId: member.userId,
        overallRating: 5,
        communicationRating: 5,
        reliabilityRating: 5,
        contributionRating: 5,
        collaborationRating: 5,
        comment: 'Too early to review before completion!',
      });
      expect(earlyRev.status).toBe(400);

      // Mark project completed
      const compRes = await owner.agent.patch(`/api/v1/projects/${projectId}`).set(CSRF).send({
        status: 'completed',
        outcomeSummary: 'Successfully launched the MVP together.',
      });
      expect(compRes.status).toBe(200);

      // Reject review from non-member outsider
      const outsiderRev = await outsider.agent.post('/api/v1/reviews').set(CSRF).send({
        projectId,
        revieweeId: member.userId,
        overallRating: 4,
        communicationRating: 4,
        reliabilityRating: 4,
        contributionRating: 4,
        collaborationRating: 4,
        comment: 'Outsider trying to leave a fake review.',
      });
      expect(outsiderRev.status).toBe(403);

      // Reject self-review
      const selfRev = await owner.agent.post('/api/v1/reviews').set(CSRF).send({
        projectId,
        revieweeId: owner.userId,
        overallRating: 5,
        communicationRating: 5,
        reliabilityRating: 5,
        contributionRating: 5,
        collaborationRating: 5,
        comment: 'Self-review should always be blocked.',
      });
      expect(selfRev.status).toBe(400);

      // Owner reviews member
      const validRev = await owner.agent.post('/api/v1/reviews').set(CSRF).send({
        projectId,
        revieweeId: member.userId,
        overallRating: 5,
        communicationRating: 5,
        reliabilityRating: 4,
        contributionRating: 5,
        collaborationRating: 5,
        comment: 'Great teammate, delivered clean components on time.',
      });
      expect(validRev.status).toBe(201);

      // Prevent duplicate review
      const dupRev = await owner.agent.post('/api/v1/reviews').set(CSRF).send({
        projectId,
        revieweeId: member.userId,
        overallRating: 4,
        communicationRating: 4,
        reliabilityRating: 4,
        contributionRating: 4,
        collaborationRating: 4,
        comment: 'Duplicate review attempt should fail.',
      });
      expect(dupRev.status).toBe(409);

      // Verify genuine average calculation on member's reviews & search results
      const memberRevs = await owner.agent.get(`/api/v1/users/${member.userId}/reviews`);
      expect(memberRevs.status).toBe(200);
      expect(memberRevs.body.data.stats.averageRating).toBe(5);
      expect(memberRevs.body.data.stats.reviewCount).toBe(1);

      // Verify new user (outsider) has no fabricated score
      const outsiderRevs = await owner.agent.get(`/api/v1/users/${outsider.userId}/reviews`);
      expect(outsiderRevs.status).toBe(200);
      expect(outsiderRevs.body.data.stats.averageRating).toBeNull();
      expect(outsiderRevs.body.data.stats.reviewCount).toBe(0);
    });
  });
});
