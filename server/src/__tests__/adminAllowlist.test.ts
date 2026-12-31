import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../app.js';
import { User } from '../models/User.js';
import { env } from '../config/env.js';
import {
  canAutoPromoteAccount,
  getAdminAllowlist,
  isEmailInAdminAllowlist,
} from '../services/adminAllowlistService.js';
import { parseEmailArg, promoteUserToAdmin } from '../utils/bootstrapAdmin.js';

let mongoServer: MongoMemoryServer;
const CSRF = { 'X-Requested-With': 'XMLHttpRequest' };

describe('Admin Email Allowlist & Privilege Escalation Protection', () => {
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
    env.ADMIN_EMAILS = '';
  });

  it('normalizes whitespace, handles case-insensitive matching, and handles empty allowlists', () => {
    const raw = '  Musharraf1857@GMAIL.com ,  another-admin@gmail.com  , ';
    expect(getAdminAllowlist(raw)).toEqual([
      'musharraf1857@gmail.com',
      'another-admin@gmail.com',
    ]);

    expect(isEmailInAdminAllowlist('musharraf1857@gmail.com', raw)).toBe(true);
    expect(isEmailInAdminAllowlist('  ANOTHER-ADMIN@GMAIL.COM ', raw)).toBe(true);
    expect(isEmailInAdminAllowlist('outsider@gmail.com', raw)).toBe(false);

    expect(getAdminAllowlist('')).toEqual([]);
    expect(getAdminAllowlist('   ')).toEqual([]);
    expect(isEmailInAdminAllowlist('musharraf1857@gmail.com', '')).toBe(false);
  });

  it('disables automatic promotion for unverified email accounts on register and login', async () => {
    env.ADMIN_EMAILS = 'musharraf1857@gmail.com';

    // Registering with an allowlisted email must NOT grant admin automatically
    const agent = request.agent(app);
    const reg = await agent.post('/api/v1/auth/register').set(CSRF).send({
      name: 'Allowlisted User',
      email: 'musharraf1857@gmail.com',
      password: 'Password123',
      role: 'admin', // attempted mass-assignment must be ignored
    });
    expect(reg.status).toBe(201);
    expect(reg.body.data.user.role).toBe('user');

    // Logging in with an unverified account must NOT auto-promote
    const login = await agent.post('/api/v1/auth/login').set(CSRF).send({
      email: 'musharraf1857@gmail.com',
      password: 'Password123',
    });
    expect(login.status).toBe(200);
    expect(login.body.data.user.role).toBe('user');

    const dbUser = await User.findOne({ email: 'musharraf1857@gmail.com' }).lean();
    expect(dbUser?.role).toBe('user');
    expect(canAutoPromoteAccount(dbUser!)).toEqual({
      eligible: false,
      reason: 'EMAIL_VERIFICATION_REQUIRED',
    });
  });

  it('promotes only allowlisted existing accounts via bootstrap, preserves existing admins if removed, and blocks escalation', async () => {
    const allowlistedAgent = request.agent(app);
    await allowlistedAgent.post('/api/v1/auth/register').set(CSRF).send({
      name: 'Future Admin',
      email: 'musharraf1857@gmail.com',
      password: 'Password123',
    });

    const regularAgent = request.agent(app);
    await regularAgent.post('/api/v1/auth/register').set(CSRF).send({
      name: 'Ordinary User',
      email: 'ordinary@example.com',
      password: 'Password123',
    });

    // Empty allowlist blocks allowlist-enforced promotion
    await expect(
      promoteUserToAdmin('musharraf1857@gmail.com', { enforceAllowlist: true, allowlistRaw: '' })
    ).rejects.toMatchObject({ statusCode: 403, code: 'NOT_IN_ADMIN_ALLOWLIST' });

    // Non-allowlisted email is rejected
    env.ADMIN_EMAILS = 'musharraf1857@gmail.com';
    await expect(
      promoteUserToAdmin('ordinary@example.com', { enforceAllowlist: true })
    ).rejects.toMatchObject({ statusCode: 403, code: 'NOT_IN_ADMIN_ALLOWLIST' });

    // Allowlisted existing account is promoted cleanly
    const promoted = await promoteUserToAdmin('MUSHARRAF1857@gmail.com', {
      enforceAllowlist: true,
    });
    expect(promoted.alreadyAdmin).toBe(false);

    // Removing email from ADMIN_EMAILS later does NOT downgrade existing admin on login
    env.ADMIN_EMAILS = '';
    const adminLogin = await allowlistedAgent.post('/api/v1/auth/login').set(CSRF).send({
      email: 'musharraf1857@gmail.com',
      password: 'Password123',
    });
    expect(adminLogin.status).toBe(200);
    expect(adminLogin.body.data.user.role).toBe('admin');

    // Ordinary user cannot escalate privileges via PATCH /users/me or access /admin/users
    await regularAgent.patch('/api/v1/users/me').set(CSRF).send({ role: 'admin', name: 'Ordinary User' });
    const meRes = await regularAgent.get('/api/v1/auth/me');
    expect(meRes.body.data.user.role).toBe('user');

    const adminAttempt = await regularAgent.get('/api/v1/admin/users');
    expect(adminAttempt.status).toBe(403);

    // Final-admin protection remains enforced
    const finalDel = await allowlistedAgent
      .delete(`/api/v1/admin/users/${promoted.userId}`)
      .set(CSRF);
    expect(finalDel.status).toBe(400); // Admin self-delete blocked
  });

  it('validates CLI arguments, rejects invalid/inactive/nonexistent accounts, and preserves idempotency', async () => {
    expect(parseEmailArg(['--email', 'admin@example.com'])).toBe('admin@example.com');
    expect(parseEmailArg(['--email=admin@example.com'])).toBe('admin@example.com');
    expect(parseEmailArg([])).toBe('');

    env.ADMIN_EMAILS = 'inactive@example.com,valid@example.com';

    // Invalid email format
    await expect(
      promoteUserToAdmin('not-an-email', { enforceAllowlist: true })
    ).rejects.toMatchObject({ statusCode: 400, code: 'INVALID_EMAIL' });

    // Nonexistent user
    await expect(
      promoteUserToAdmin('valid@example.com', { enforceAllowlist: true })
    ).rejects.toMatchObject({ statusCode: 404, code: 'USER_NOT_FOUND' });

    // Suspended/deleted user is rejected
    const agent = request.agent(app);
    const reg = await agent.post('/api/v1/auth/register').set(CSRF).send({
      name: 'Suspended User',
      email: 'inactive@example.com',
      password: 'Password123',
    });
    await User.findByIdAndUpdate(reg.body.data.user.id, {
      $set: { accountStatus: 'suspended' },
    });

    await expect(
      promoteUserToAdmin('inactive@example.com', { enforceAllowlist: true })
    ).rejects.toMatchObject({ statusCode: 404, code: 'USER_NOT_FOUND' });

    // Active allowlisted user promotes once and is idempotent on repeat
    await User.findByIdAndUpdate(reg.body.data.user.id, {
      $set: { accountStatus: 'active' },
    });
    const first = await promoteUserToAdmin('inactive@example.com', { enforceAllowlist: true });
    expect(first.alreadyAdmin).toBe(false);
    const second = await promoteUserToAdmin('inactive@example.com', { enforceAllowlist: true });
    expect(second.alreadyAdmin).toBe(true);
  });
});
