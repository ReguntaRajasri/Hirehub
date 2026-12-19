const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.JWT_SECRET = 'test-secret';
process.env.NODE_ENV = 'test';
const app = require('../app');
const Application = require('../models/Application');
const User = require('../models/User');

let mongod;
const pw = 'Passw0rdTest';
const mk = async (role, email) => {
  const res = await request(app).post('/api/auth/register').send({ name: `${role} user`, email, password: pw, role });
  return { token: res.body.data.token, id: res.body.data.user._id, res };
};
const jobBody = (o = {}) => ({
  title: 'React Developer', company: 'Acme', location: 'Hyderabad', employmentType: 'Full-time',
  description: 'Build user interfaces with React and talk to a Node API every day.',
  requiredSkills: 'React, Node', salary: { min: 500000, max: 900000 }, ...o,
});

beforeAll(async () => {
  // Use TEST_MONGO_URI (a throwaway local database) if set, otherwise an in-memory MongoDB
  if (process.env.TEST_MONGO_URI) {
    await mongoose.connect(process.env.TEST_MONGO_URI);
    await mongoose.connection.dropDatabase();
  } else {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
  }
  await Application.syncIndexes();
  await User.syncIndexes();
});
afterAll(async () => {
  if (process.env.TEST_MONGO_URI) await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

describe('Auth', () => {
  test('registers, hides password, rejects duplicate email (409)', async () => {
    const a = await mk('candidate', 'c1@test.com');
    expect(a.res.status).toBe(201);
    expect(a.res.body.data.user.password).toBeUndefined();
    const dup = await request(app).post('/api/auth/register').send({ name: 'Dup', email: 'c1@test.com', password: pw, role: 'candidate' });
    expect(dup.status).toBe(409);
  });
  test('rejects weak password and invalid email (400)', async () => {
    const r = await request(app).post('/api/auth/register').send({ name: 'X Y', email: 'bad', password: 'short', role: 'candidate' });
    expect(r.status).toBe(400);
    expect(r.body.errors.length).toBeGreaterThan(0);
  });
  test('cannot self-register as admin', async () => {
    const r = await request(app).post('/api/auth/register').send({ name: 'Evil', email: 'e@test.com', password: pw, role: 'admin' });
    expect(r.status).toBe(400);
  });
  test('login success, wrong password 401, /me needs valid token', async () => {
    const ok = await request(app).post('/api/auth/login').send({ email: 'c1@test.com', password: pw });
    expect(ok.status).toBe(200);
    const bad = await request(app).post('/api/auth/login').send({ email: 'c1@test.com', password: 'Wrong1234' });
    expect(bad.status).toBe(401);
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
    expect((await request(app).get('/api/auth/me').set('Authorization', 'Bearer garbage')).status).toBe(401);
    expect((await request(app).get('/api/auth/me').set('Authorization', `Bearer ${ok.body.data.token}`)).status).toBe(200);
  });
});

describe('Jobs, applications and RBAC', () => {
  let rec, rec2, cand, jobId, appId;
  beforeAll(async () => {
    rec = await mk('recruiter', 'r1@test.com');
    rec2 = await mk('recruiter', 'r2@test.com');
    cand = await mk('candidate', 'c2@test.com');
  });
  const auth = (t) => ({ Authorization: `Bearer ${t}` });

  test('candidate cannot post a job (403); recruiter can (201)', async () => {
    expect((await request(app).post('/api/jobs').set(auth(cand.token)).send(jobBody())).status).toBe(403);
    const r = await request(app).post('/api/jobs').set(auth(rec.token)).send(jobBody());
    expect(r.status).toBe(201);
    jobId = r.body.data.job._id;
    expect(r.body.data.job.requiredSkills).toEqual(['react', 'node']);
  });
  test('validation: missing fields -> 400', async () => {
    expect((await request(app).post('/api/jobs').set(auth(rec.token)).send({ title: 'x' })).status).toBe(400);
  });
  test('search, filter and pagination', async () => {
    const hit = await request(app).get('/api/jobs?q=react&employmentType=Full-time&limit=5');
    expect(hit.body.data.jobs).toHaveLength(1);
    expect(hit.body.data.pagination.total).toBe(1);
    expect((await request(app).get('/api/jobs?q=nonexistentxyz')).body.data.jobs).toHaveLength(0);
    expect((await request(app).get('/api/jobs?skills=react')).body.data.jobs).toHaveLength(1);
  });
  test('invalid ObjectId -> 400, unknown id -> 404', async () => {
    expect((await request(app).get('/api/jobs/not-an-id')).status).toBe(400);
    expect((await request(app).get(`/api/jobs/${new mongoose.Types.ObjectId()}`)).status).toBe(404);
  });
  test('candidate applies once; duplicate -> 409', async () => {
    const r = await request(app).post('/api/applications').set(auth(cand.token)).field('jobId', jobId).field('coverLetter', 'Hello');
    expect(r.status).toBe(201);
    appId = r.body.data.application._id;
    const dup = await request(app).post('/api/applications').set(auth(cand.token)).field('jobId', jobId);
    expect(dup.status).toBe(409);
  });
  test('concurrent duplicate submissions: only one succeeds', async () => {
    const other = await mk('candidate', 'c3@test.com');
    const results = await Promise.all([1, 2, 3, 4].map(() =>
      request(app).post('/api/applications').set(auth(other.token)).field('jobId', jobId)));
    expect(results.filter((r) => r.status === 201)).toHaveLength(1);
    expect(await Application.countDocuments({ candidateId: other.id, jobId })).toBe(1);
  });
  test('recruiter sees applicants; another recruiter cannot (403)', async () => {
    const ok = await request(app).get(`/api/jobs/${jobId}/applications`).set(auth(rec.token));
    expect(ok.status).toBe(200);
    expect(ok.body.data.applications.length).toBeGreaterThanOrEqual(1);
    expect((await request(app).get(`/api/jobs/${jobId}/applications`).set(auth(rec2.token))).status).toBe(403);
    expect((await request(app).get(`/api/jobs/${jobId}/applications`).set(auth(cand.token))).status).toBe(403);
  });
  test('status update: owner ok, invalid status 400, other recruiter 403', async () => {
    const ok = await request(app).patch(`/api/applications/${appId}/status`).set(auth(rec.token)).send({ status: 'Interview' });
    expect(ok.status).toBe(200);
    expect(ok.body.data.application.status).toBe('Interview');
    expect((await request(app).patch(`/api/applications/${appId}/status`).set(auth(rec.token)).send({ status: 'Hired' })).status).toBe(400);
    expect((await request(app).patch(`/api/applications/${appId}/status`).set(auth(rec2.token)).send({ status: 'Selected' })).status).toBe(403);
  });
  test('candidate sees own applications with updated status', async () => {
    const r = await request(app).get('/api/applications/my').set(auth(cand.token));
    expect(r.body.data.applications[0].status).toBe('Interview');
  });
  test('only owner can edit/delete; closed jobs reject applications', async () => {
    expect((await request(app).put(`/api/jobs/${jobId}`).set(auth(rec2.token)).send({ title: 'Hacked title' })).status).toBe(403);
    expect((await request(app).put(`/api/jobs/${jobId}`).set(auth(rec.token)).send({ status: 'closed' })).status).toBe(200);
    const late = await mk('candidate', 'c4@test.com');
    expect((await request(app).post('/api/applications').set(auth(late.token)).field('jobId', jobId)).status).toBe(400);
    expect((await request(app).get(`/api/jobs/${jobId}`)).status).toBe(404); // hidden from public
    expect((await request(app).delete(`/api/jobs/${jobId}`).set(auth(rec2.token))).status).toBe(403);
    expect((await request(app).delete(`/api/jobs/${jobId}`).set(auth(rec.token))).status).toBe(200);
    expect(await Application.countDocuments({ jobId })).toBe(0);
  });
  test('admin routes are forbidden for non-admins', async () => {
    expect((await request(app).get('/api/admin/stats').set(auth(rec.token))).status).toBe(403);
    await User.create({ name: 'Admin', email: 'admin@test.com', password: pw, role: 'admin' });
    const login = await request(app).post('/api/auth/login').send({ email: 'admin@test.com', password: pw });
    const stats = await request(app).get('/api/admin/stats').set(auth(login.body.data.token));
    expect(stats.status).toBe(200);
  });
});
