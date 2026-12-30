import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../app.js';

let mongoServer: MongoMemoryServer;
const CSRF = { 'X-Requested-With': 'XMLHttpRequest' };

describe('Real Data, Empty States & Auth Isolation', () => {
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

  it('newly registered user has zero fake personal records', async () => {
    const agent = request.agent(app);
    const reg = await agent.post('/api/v1/auth/register').set(CSRF).send({
      name: 'Fresh User',
      email: 'fresh@example.com',
      password: 'Password123',
    });
    expect(reg.status).toBe(201);

    const [proj, saved, tasks, apps, notifs] = await Promise.all([
      agent.get('/api/v1/users/me/projects'),
      agent.get('/api/v1/users/me/saved-projects'),
      agent.get('/api/v1/tasks/me'),
      agent.get('/api/v1/applications/me'),
      agent.get('/api/v1/notifications'),
    ]);

    expect(proj.body.data.projects).toEqual([]);
    expect(saved.body.data.projects).toEqual([]);
    expect(tasks.body.data.tasks).toEqual([]);
    expect(apps.body.data.applications).toEqual([]);
    expect(notifs.body.data.items).toEqual([]);
    expect(notifs.body.data.unreadCount).toBe(0);
  });

  it('enforces strict isolation, logout revocation, and login persistence', async () => {
    const userA = request.agent(app);
    const userB = request.agent(app);

    await userA.post('/api/v1/auth/register').set(CSRF).send({
      name: 'User A',
      email: 'usera@example.com',
      password: 'Password123',
    });
    await userB.post('/api/v1/auth/register').set(CSRF).send({
      name: 'User B',
      email: 'userb@example.com',
      password: 'Password123',
    });

    const projRes = await userA.post('/api/v1/projects').set(CSRF).send({
      title: 'User A Private Project',
      description: 'Real project created by User A for collaboration.',
      category: 'web_development',
      requiredSkills: ['TypeScript'],
      expectedDuration: '2 weeks',
      teamSize: 3,
      visibility: 'private',
    });
    expect(projRes.status).toBe(201);
    const projectId = projRes.body.data.project._id;

    // User B cannot view private project or workspace
    const bDetail = await userB.get(`/api/v1/projects/${projectId}`);
    expect(bDetail.status).toBe(403);

    const bWorkspace = await userB.get(`/api/v1/projects/${projectId}/workspace`);
    expect(bWorkspace.status).toBe(403);

    const bProjects = await userB.get('/api/v1/users/me/projects');
    expect(bProjects.body.data.projects).toEqual([]);

    // User A logs out -> loses access
    const logoutRes = await userA.post('/api/v1/auth/logout').set(CSRF);
    expect(logoutRes.status).toBe(200);

    const afterLogout = await userA.get('/api/v1/auth/me');
    expect(afterLogout.status).toBe(401);

    // User A logs back in -> retrieves real project
    const loginAgain = await userA.post('/api/v1/auth/login').set(CSRF).send({
      email: 'usera@example.com',
      password: 'Password123',
    });
    expect(loginAgain.status).toBe(200);

    const aProjects = await userA.get('/api/v1/users/me/projects');
    expect(aProjects.body.data.projects).toHaveLength(1);
    expect(aProjects.body.data.projects[0].title).toBe('User A Private Project');
  });
});
