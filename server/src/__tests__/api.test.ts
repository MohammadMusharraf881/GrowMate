import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../app.js';

let mongoServer: MongoMemoryServer;

const CSRF_HEADER = { 'X-Requested-With': 'XMLHttpRequest' };

describe('Growmate End-to-End API Flow', () => {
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

  it('rejects state-changing requests missing CSRF header', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Test User', email: 'test@example.com', password: 'Password123' });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('CSRF_HEADER_MISSING');
  });

  it('rejects disallowed Origin and allows local Vite fallback Origin in non-prod', async () => {
    const badOrigin = await request(app)
      .post('/api/v1/auth/register')
      .set({ ...CSRF_HEADER, Origin: 'https://evil.example.com' })
      .send({ name: 'Test User', email: 'evil@example.com', password: 'Password123' });

    expect(badOrigin.status).toBe(403);
    expect(badOrigin.body.error.code).toBe('CORS_ORIGIN_MISMATCH');

    const viteOrigin = await request(app)
      .post('/api/v1/auth/register')
      .set({ ...CSRF_HEADER, Origin: 'http://localhost:5174' })
      .send({ name: 'Vite User', email: 'vite5174@example.com', password: 'Password123' });

    expect(viteOrigin.status).toBe(201);
  });

  it('supports full lifecycle: auth -> project -> apply -> accept -> milestones -> complete', async () => {
    const organizerAgent = request.agent(app);
    const applicantAgent = request.agent(app);

    // 1. Register Organizer & Applicant
    const orgReg = await organizerAgent
      .post('/api/v1/auth/register')
      .set(CSRF_HEADER)
      .send({ name: 'Maya Organizer', email: 'maya@example.com', password: 'Password123' });
    expect(orgReg.status).toBe(201);
    const organizerId = orgReg.body.data.user.id;

    const appReg = await applicantAgent
      .post('/api/v1/auth/register')
      .set(CSRF_HEADER)
      .send({ name: 'Alex Builder', email: 'alex@example.com', password: 'Password123' });
    expect(appReg.status).toBe(201);
    const applicantId = appReg.body.data.user.id;

    // 2. Organizer creates a project
    const createProj = await organizerAgent
      .post('/api/v1/projects')
      .set(CSRF_HEADER)
      .send({
        title: 'Community Garden Tracker',
        description: 'Build a simple web app to track shared watering and harvest schedules.',
        category: 'community',
        requiredSkills: ['React', 'TypeScript'],
        expectedDuration: '3 weeks',
        teamSize: 3,
      });
    expect(createProj.status).toBe(201);
    const projectId = createProj.body.data.project._id;

    // 3. Discovery search & filter
    const listRes = await request(app).get('/api/v1/projects?q=Garden&category=community');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data).toHaveLength(1);

    // 4. Unauthorized workspace access blocked
    const unauthWs = await applicantAgent.get(`/api/v1/projects/${projectId}/workspace`);
    expect(unauthWs.status).toBe(403);

    // 5. Applicant applies & duplicate application is blocked
    const applyRes = await applicantAgent
      .post(`/api/v1/projects/${projectId}/applications`)
      .set(CSRF_HEADER)
      .send({ contributionNote: 'I can build the React frontend and schedule UI.' });
    expect(applyRes.status).toBe(201);
    const applicationId = applyRes.body.data.application._id;

    const dupApply = await applicantAgent
      .post(`/api/v1/projects/${projectId}/applications`)
      .set(CSRF_HEADER)
      .send({ contributionNote: 'Trying to apply again with another note.' });
    expect(dupApply.status).toBe(409);

    // 6. Organizer accepts application
    const reviewRes = await organizerAgent
      .patch(`/api/v1/applications/${applicationId}/review`)
      .set(CSRF_HEADER)
      .send({ decision: 'accepted' });
    expect(reviewRes.status).toBe(200);
    expect(reviewRes.body.data.application.status).toBe('accepted');

    // 7. Organizer creates two milestones (one assigned to Alex, one to Maya)
    const m1 = await organizerAgent
      .post(`/api/v1/projects/${projectId}/milestones`)
      .set(CSRF_HEADER)
      .send({ title: 'Build React UI', assigneeId: applicantId });
    expect(m1.status).toBe(201);

    const m2 = await organizerAgent
      .post(`/api/v1/projects/${projectId}/milestones`)
      .set(CSRF_HEADER)
      .send({ title: 'Write launch guide', assigneeId: organizerId });
    expect(m2.status).toBe(201);

    // Member cannot create milestones
    const memberCreateM = await applicantAgent
      .post(`/api/v1/projects/${projectId}/milestones`)
      .set(CSRF_HEADER)
      .send({ title: 'Unauthorized milestone' });
    expect(memberCreateM.status).toBe(403);

    // Member can update their assigned milestone, but not unassigned/someone else's
    const updateAssigned = await applicantAgent
      .patch(`/api/v1/projects/${projectId}/milestones/${m1.body.data.milestone._id}/status`)
      .set(CSRF_HEADER)
      .send({ status: 'done' });
    expect(updateAssigned.status).toBe(200);

    const updateOther = await applicantAgent
      .patch(`/api/v1/projects/${projectId}/milestones/${m2.body.data.milestone._id}/status`)
      .set(CSRF_HEADER)
      .send({ status: 'done' });
    expect(updateOther.status).toBe(403);

    // 8. Workspace shows 50% progress
    const wsRes = await applicantAgent.get(`/api/v1/projects/${projectId}/workspace`);
    expect(wsRes.status).toBe(200);
    expect(wsRes.body.data.progress.percent).toBe(50);
    expect(wsRes.body.data.teamMembers).toHaveLength(2);

    // 9. Organizer marks project completed
    const completeRes = await organizerAgent
      .patch(`/api/v1/projects/${projectId}`)
      .set(CSRF_HEADER)
      .send({
        status: 'completed',
        outcomeSummary: 'Launched with 15 local gardeners!',
        outcomeUrl: 'https://example.com/garden',
      });
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.data.project.status).toBe('completed');
  });
});
