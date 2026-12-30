import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../app.js';

let mongoServer: MongoMemoryServer;
const CSRF = { 'X-Requested-With': 'XMLHttpRequest' };

describe('Project Collaboration Workflows: Roles, Tasks, Resources & Bookmarks', () => {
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

  it('supports structured role application, recruitment pause/reopen, tasks, resources, and bookmarks', async () => {
    const owner = request.agent(app);
    const dev = request.agent(app);

    await owner.post('/api/v1/auth/register').set(CSRF).send({
      name: 'Owner Maya',
      email: 'owner@example.com',
      password: 'Password123',
    });
    const devReg = await dev.post('/api/v1/auth/register').set(CSRF).send({
      name: 'Dev Alex',
      email: 'dev@example.com',
      password: 'Password123',
    });
    const devId = devReg.body.data.user.id;

    // Update dev profile with preferred roles & skills for collaborator discovery
    await dev.patch('/api/v1/users/me').set(CSRF).send({
      skills: ['React', 'TypeScript'],
      preferredRoles: ['Frontend Developer'],
      availability: '8 hrs/week',
    });

    const collabRes = await owner.get('/api/v1/users/collaborators?skill=React');
    expect(collabRes.status).toBe(200);
    expect(collabRes.body.data.users).toHaveLength(1);

    // Owner publishes project with terms & whatYouGain
    const projRes = await owner.post('/api/v1/projects').set(CSRF).send({
      title: 'Design System Workbench',
      description: 'Collaborative web application for testing accessible UI tokens.',
      problemStatement: 'Designers and devs lack a shared token previewer.',
      category: 'web_development',
      requiredSkills: ['React', 'TypeScript'],
      requiredRoles: [{ title: 'Frontend Developer', count: 1 }],
      collaborationType: 'open_source',
      whatYouGain: 'Real React + TypeScript architecture experience and portfolio credit.',
      weeklyCommitment: '6 hrs/week',
      expectedDuration: '4 weeks',
      teamSize: 3,
    });
    expect(projRes.status).toBe(201);
    const projectId = projRes.body.data.project._id;

    // Bookmark / Save project
    const saveRes = await dev.post(`/api/v1/users/me/saved-projects/${projectId}`).set(CSRF);
    expect(saveRes.status).toBe(200);
    const savedList = await dev.get('/api/v1/users/me/saved-projects');
    expect(savedList.body.data.projects).toHaveLength(1);

    // Pause recruitment blocks new application
    await owner.patch(`/api/v1/projects/${projectId}`).set(CSRF).send({ recruitmentStatus: 'paused' });
    const pausedApply = await dev
      .post(`/api/v1/projects/${projectId}/applications`)
      .set(CSRF)
      .send({
        roleApplied: 'Frontend Developer',
        contributionNote: 'I can build the token preview grid and theme switcher.',
      });
    expect(pausedApply.status).toBe(400);

    // Reopen recruitment -> apply -> accept
    await owner.patch(`/api/v1/projects/${projectId}`).set(CSRF).send({ recruitmentStatus: 'open' });
    const applyRes = await dev
      .post(`/api/v1/projects/${projectId}/applications`)
      .set(CSRF)
      .send({
        roleApplied: 'Frontend Developer',
        relevantSkills: ['React', 'TypeScript'],
        availability: '8 hrs/week',
        contributionNote: 'I can build the token preview grid and theme switcher.',
      });
    expect(applyRes.status).toBe(201);
    const appId = applyRes.body.data.application._id;

    const acceptRes = await owner
      .patch(`/api/v1/applications/${appId}/review`)
      .set(CSRF)
      .send({ decision: 'accepted', decisionNote: 'Welcome aboard!' });
    expect(acceptRes.status).toBe(200);

    // Create task assigned to Dev + add GitHub resource
    const taskRes = await owner.post(`/api/v1/projects/${projectId}/tasks`).set(CSRF).send({
      title: 'Implement token previewer table',
      priority: 'high',
      assigneeId: devId,
    });
    expect(taskRes.status).toBe(201);
    const taskId = taskRes.body.data.task._id;

    const myTasks = await dev.get('/api/v1/tasks/me');
    expect(myTasks.body.data.tasks).toHaveLength(1);

    const taskDone = await dev
      .patch(`/api/v1/projects/${projectId}/tasks/${taskId}/status`)
      .set(CSRF)
      .send({ status: 'done' });
    expect(taskDone.status).toBe(200);
    expect(taskDone.body.data.task.status).toBe('done');

    const resLink = await dev.post(`/api/v1/projects/${projectId}/resources`).set(CSRF).send({
      title: 'GitHub Repository',
      type: 'github',
      url: 'https://github.com/example/design-workbench',
    });
    expect(resLink.status).toBe(201);

    const ws = await dev.get(`/api/v1/projects/${projectId}/workspace`);
    expect(ws.status).toBe(200);
    expect(ws.body.data.tasks).toHaveLength(1);
    expect(ws.body.data.resources).toHaveLength(1);
  });
});
