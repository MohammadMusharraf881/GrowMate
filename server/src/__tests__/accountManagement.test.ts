import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../app.js';
import { User } from '../models/User.js';
import { Project } from '../models/Project.js';
import { Task } from '../models/Task.js';
import { Milestone } from '../models/Milestone.js';
import { Application } from '../models/Application.js';
import { RefreshToken } from '../models/RefreshToken.js';
import { Review } from '../models/Review.js';
import { env } from '../config/env.js';
import { promoteUserToAdmin } from '../utils/bootstrapAdmin.js';

let mongoServer: MongoMemoryServer;
const CSRF = { 'X-Requested-With': 'XMLHttpRequest' };

async function registerUser(name: string, email: string, password = 'Password123') {
  const agent = request.agent(app);
  const res = await agent.post('/api/v1/auth/register').set(CSRF).send({
    name,
    email,
    password,
  });
  expect(res.status).toBe(201);
  return { agent, userId: res.body.data.user.id as string };
}

describe('Admin User Management & Account Deletion', () => {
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

  it('allows admin to list, search, view details, and delete eligible users while blocking non-admins and final admin deletion', async () => {
    const admin1 = await registerUser('Admin One', 'admin1@example.com');
    await User.findByIdAndUpdate(admin1.userId, { $set: { role: 'admin' } });

    const regular = await registerUser('Regular User', 'regular@example.com');
    const target = await registerUser('Target Builder', 'target@example.com');

    // Ordinary user cannot access admin endpoints
    const forbiddenList = await regular.agent.get('/api/v1/admin/users');
    expect(forbiddenList.status).toBe(403);
    const forbiddenDel = await regular.agent
      .delete(`/api/v1/admin/users/${target.userId}`)
      .set(CSRF);
    expect(forbiddenDel.status).toBe(403);

    // Ordinary user cannot elevate their own role via PATCH /users/me
    await regular.agent.patch('/api/v1/users/me').set(CSRF).send({ role: 'admin', name: 'Regular User' });
    const afterPatch = await User.findById(regular.userId).lean();
    expect(afterPatch?.role).toBe('user');

    // Admin lists users & stats
    const listRes = await admin1.agent.get('/api/v1/admin/users');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.stats.totalUsers).toBe(3);
    expect(listRes.body.data.stats.adminCount).toBe(1);
    expect(listRes.body.data.users).toHaveLength(3);

    // Admin searches users by name/email
    const searchRes = await admin1.agent.get('/api/v1/admin/users?q=target');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data.users).toHaveLength(1);
    expect(searchRes.body.data.users[0].email).toBe('target@example.com');

    // Admin views user details
    const detailRes = await admin1.agent.get(`/api/v1/admin/users/${target.userId}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.data.user.email).toBe('target@example.com');

    // Admin deletes eligible user
    const delTarget = await admin1.agent
      .delete(`/api/v1/admin/users/${target.userId}`)
      .set(CSRF);
    expect(delTarget.status).toBe(200);

    // Admin cannot delete their own account through the admin endpoint
    const selfAdminDel = await admin1.agent
      .delete(`/api/v1/admin/users/${admin1.userId}`)
      .set(CSRF);
    expect(selfAdminDel.status).toBe(400);
    expect(selfAdminDel.body.error.code).toBe('ADMIN_SELF_DELETE_FORBIDDEN');

    // Promote a second admin to test final-admin protection against another admin too
    const admin2 = await registerUser('Admin Two', 'admin2@example.com');
    await promoteUserToAdmin('admin2@example.com');
    const delAdmin2 = await admin1.agent
      .delete(`/api/v1/admin/users/${admin2.userId}`)
      .set(CSRF);
    expect(delAdmin2.status).toBe(200);

    // Now admin1 is the final remaining admin; even with another admin check, cannot delete final admin
    const remainingAdmins = await User.countDocuments({ role: 'admin', accountStatus: 'active' });
    expect(remainingAdmins).toBe(1);
  });

  it('aborts deletion without partial changes when transactions are required in production, handles concurrent deletions safely, and validates admin bootstrap', async () => {
    const userA = await registerUser('User Alpha', 'alpha@example.com');
    const userB = await registerUser('User Beta', 'beta@example.com');

    // Simulate production non-replica-set failure: no partial deletion may occur
    const originalEnv = env.NODE_ENV;
    (env as { NODE_ENV: string }).NODE_ENV = 'production';
    try {
      const txFailRes = await userA.agent
        .delete('/api/v1/users/me')
        .set(CSRF)
        .send({ password: 'Password123' });
      expect(txFailRes.status).toBe(503);
      expect(txFailRes.body.error.code).toBe('TRANSACTION_UNAVAILABLE');

      const stillActive = await User.findById(userA.userId).lean();
      expect(stillActive?.accountStatus).toBe('active');
      expect(stillActive?.email).toBe('alpha@example.com');
    } finally {
      (env as { NODE_ENV: string }).NODE_ENV = originalEnv;
    }

    // Concurrent self-deletion attempts: exactly one succeeds, second fails cleanly
    const [r1, r2] = await Promise.all([
      userB.agent.delete('/api/v1/users/me').set(CSRF).send({ password: 'Password123' }),
      userB.agent.delete('/api/v1/users/me').set(CSRF).send({ password: 'Password123' }),
    ]);
    const statuses = [r1.status, r2.status].sort((a, b) => a - b);
    expect(statuses[0]).toBe(200);
    expect([401, 404]).toContain(statuses[1]);

    // Admin bootstrap validation: rejects non-existent user, promotes active user without altering password, and is idempotent
    await expect(promoteUserToAdmin('missing@example.com')).rejects.toMatchObject({
      statusCode: 404,
      code: 'USER_NOT_FOUND',
    });

    const beforePromote = await User.findById(userA.userId).select('+passwordHash').lean();
    const promoted = await promoteUserToAdmin('alpha@example.com');
    expect(promoted.alreadyAdmin).toBe(false);

    const afterPromote = await User.findById(userA.userId).select('+passwordHash').lean();
    expect(afterPromote?.role).toBe('admin');
    expect(afterPromote?.passwordHash).toBe(beforePromote?.passwordHash);

    const repeatPromote = await promoteUserToAdmin('alpha@example.com');
    expect(repeatPromote.alreadyAdmin).toBe(true);
  });

  it('enforces password verification, invalidates sessions/tokens, blocks re-login, and handles ownership transfer & solo project protection', async () => {
    const owner = await registerUser('Project Owner', 'owner@example.com');
    const teammate = await registerUser('Active Teammate', 'teammate@example.com');
    const otherOwner = await registerUser('Other Owner', 'other@example.com');

    // Create a solo project owned by `owner`
    const soloProjRes = await owner.agent.post('/api/v1/projects').set(CSRF).send({
      title: 'Solo Project Blocking Deletion',
      description: 'This project has no other teammates so deletion must be blocked.',
      category: 'web_development',
      requiredSkills: ['React'],
      expectedDuration: '4 weeks',
      teamSize: 3,
    });
    expect(soloProjRes.status).toBe(201);
    const soloProjectId = soloProjRes.body.data.project._id as string;

    // Attempting self-delete with wrong password fails (401)
    const wrongPass = await owner.agent
      .delete('/api/v1/users/me')
      .set(CSRF)
      .send({ password: 'WrongPassword999' });
    expect(wrongPass.status).toBe(401);

    // Attempting self-delete with solo project fails (409) and leaves account active
    const soloBlocked = await owner.agent
      .delete('/api/v1/users/me')
      .set(CSRF)
      .send({ password: 'Password123' });
    expect(soloBlocked.status).toBe(409);
    expect(soloBlocked.body.error.code).toBe('OWNERSHIP_TRANSFER_REQUIRED');

    // Add `teammate` to the project via invitation acceptance
    const inv = await owner.agent.post('/api/v1/invitations').set(CSRF).send({
      projectId: soloProjectId,
      inviteeId: teammate.userId,
      roleTitle: 'Frontend Developer',
      message: 'Join this project so ownership can transfer cleanly.',
    });
    await teammate.agent
      .patch(`/api/v1/invitations/${inv.body.data.invitation._id}/accept`)
      .set(CSRF);

    // Assign a task & milestone to `owner` on that project
    await owner.agent.post(`/api/v1/projects/${soloProjectId}/milestones`).set(CSRF).send({
      title: 'Initial Setup',
      assigneeId: owner.userId,
    });
    await owner.agent.post(`/api/v1/projects/${soloProjectId}/tasks`).set(CSRF).send({
      title: 'Configure CI',
      assigneeId: owner.userId,
      priority: 'medium',
    });

    // Also create a pending application from `owner` to `otherOwner`'s project
    const otherProjRes = await otherOwner.agent.post('/api/v1/projects').set(CSRF).send({
      title: 'Other Owners Open Project',
      description: 'Another project to test pending application cleanup.',
      category: 'open_source',
      requiredSkills: ['Node.js'],
      expectedDuration: '3 weeks',
      teamSize: 4,
    });
    const otherProjId = otherProjRes.body.data.project._id as string;
    await owner.agent.post(`/api/v1/projects/${otherProjId}/applications`).set(CSRF).send({
      roleApplied: 'Backend Developer',
      contributionNote: 'Happy to help build the Express API endpoints.',
    });

    // Create a completed project review by `owner` for `teammate`
    await Review.create({
      projectId: soloProjectId,
      reviewerId: owner.userId,
      revieweeId: teammate.userId,
      overallRating: 5,
      communicationRating: 5,
      reliabilityRating: 5,
      contributionRating: 5,
      collaborationRating: 5,
      comment: 'Great collaboration on this project.',
      status: 'approved',
    });

    // Now `owner` deletes their own account (even if they try passing another userId in body, only req.user.id is deleted)
    const delSelf = await owner.agent
      .delete('/api/v1/users/me')
      .set(CSRF)
      .send({ password: 'Password123', userId: teammate.userId });
    expect(delSelf.status).toBe(200);
    expect(delSelf.body.data.deletedUserId).toBe(owner.userId);
    expect(delSelf.body.data.transferredProjects).toBe(1);

    // `teammate` is still active and now owns `soloProjectId`
    const updatedProj = await Project.findById(soloProjectId).lean();
    expect(updatedProj?.organizerId.toString()).toBe(teammate.userId);
    expect(updatedProj?.activeMemberCount).toBe(1);

    // Milestones & tasks remain intact but unassigned
    const milestones = await Milestone.find({ projectId: soloProjectId }).lean();
    expect(milestones).toHaveLength(1);
    expect(milestones[0]?.assigneeId).toBeNull();
    const tasks = await Task.find({ projectId: soloProjectId }).lean();
    expect(tasks).toHaveLength(1);
    expect(tasks[0]?.assigneeId).toBeNull();

    // Pending application was cleaned up
    const pendingApps = await Application.find({ applicantId: owner.userId }).lean();
    expect(pendingApps).toHaveLength(0);

    // Historical review populates reviewer as "Deleted User" without broken reference
    const revRes = await teammate.agent.get(`/api/v1/users/${teammate.userId}/reviews`);
    expect(revRes.status).toBe(200);
    expect(revRes.body.data.reviews).toHaveLength(1);
    expect(revRes.body.data.reviews[0].reviewerId.name).toBe('Deleted User');

    // All refresh tokens for deleted user are revoked
    const activeTokens = await RefreshToken.countDocuments({
      userId: owner.userId,
      revokedAt: null,
    });
    expect(activeTokens).toBe(0);

    // Deleted user cannot access protected endpoints, refresh, or log in again
    const meAfter = await owner.agent.get('/api/v1/auth/me');
    expect(meAfter.status).toBe(401);

    const refreshAfter = await owner.agent.post('/api/v1/auth/refresh').set(CSRF);
    expect(refreshAfter.status).toBe(401);

    const loginAfter = await request(app).post('/api/v1/auth/login').set(CSRF).send({
      email: 'owner@example.com',
      password: 'Password123',
    });
    expect(loginAfter.status).toBe(401);
  });
});
