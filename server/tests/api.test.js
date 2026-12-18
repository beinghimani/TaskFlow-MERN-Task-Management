const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

const { app } = require('../server');
const connectDB = require('../config/db');
const User = require('../models/User');
const Task = require('../models/Task');

const TEST_EMAIL_PREFIX = 'taskflow.test.';
const RUN_ID = Date.now();
let server;
let baseUrl;

async function api(path, { method = 'GET', body, token, rawBody } = {}) {
  const headers = {};
  if (body !== undefined || rawBody !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: rawBody !== undefined ? rawBody : body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = text;
  }
  return { status: res.status, body: json };
}

async function registerUser(label) {
  const email = `${TEST_EMAIL_PREFIX}${RUN_ID}.${label}@example.com`;
  const password = 'TestPass123!';
  const result = await api('/api/auth/register', {
    method: 'POST',
    body: { name: `Test ${label}`, email, password },
  });
  assert.equal(result.status, 201, JSON.stringify(result.body));
  assert.ok(result.body.token);
  return { email, password, token: result.body.token };
}

before(async () => {
  await connectDB();
  server = app.listen(0);
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  try {
    const emailFilter = { email: { $regex: `^${TEST_EMAIL_PREFIX.replace(/\./g, '\\.')}` } };
    const users = await User.find(emailFilter).select('_id');
    await Task.deleteMany({ user: { $in: users.map((u) => u._id) } });
    await User.deleteMany(emailFilter);
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await mongoose.disconnect();
  }
});

test('GET /api/health returns ok', async () => {
  const res = await api('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'ok');
});

test('unknown API route returns JSON 404', async () => {
  const res = await api('/api/does-not-exist');
  assert.equal(res.status, 404);
  assert.equal(res.body.message, 'Route not found');
});

test('malformed JSON body returns 400', async () => {
  const res = await api('/api/auth/login', { method: 'POST', rawBody: '{bad json' });
  assert.equal(res.status, 400);
  assert.equal(res.body.message, 'Invalid JSON body');
});

test('auth: validation, register, duplicate, login, and JWT payload', async () => {
  const suffix = `auth.${RUN_ID}`;
  const email = `${TEST_EMAIL_PREFIX}${suffix}@example.com`;
  const password = 'TestPass123!';

  let res = await api('/api/auth/register', { method: 'POST', body: {} });
  assert.equal(res.status, 400);

  res = await api('/api/auth/register', {
    method: 'POST',
    body: { name: 'A', email, password },
  });
  assert.equal(res.status, 400);

  res = await api('/api/auth/register', {
    method: 'POST',
    body: { name: 'Auth Tester', email: 'not-an-email', password },
  });
  assert.equal(res.status, 400);

  res = await api('/api/auth/register', {
    method: 'POST',
    body: { name: 'Auth Tester', email, password: '123' },
  });
  assert.equal(res.status, 400);

  // Uppercase email should normalize and register successfully
  res = await api('/api/auth/register', {
    method: 'POST',
    body: { name: 'Auth Tester', email: email.toUpperCase(), password },
  });
  assert.equal(res.status, 201);
  assert.ok(res.body.token);
  assert.equal(res.body.user, undefined);

  const payload = jwt.verify(res.body.token, process.env.JWT_SECRET);
  const savedUser = await User.findOne({ email });
  assert.ok(savedUser);
  assert.equal(payload.userId, savedUser._id.toString());
  assert.notEqual(savedUser.password, password);

  res = await api('/api/auth/register', {
    method: 'POST',
    body: { name: 'Auth Tester', email, password },
  });
  assert.equal(res.status, 409);

  res = await api('/api/auth/login', {
    method: 'POST',
    body: { email: email.toUpperCase(), password },
  });
  assert.equal(res.status, 200);
  assert.ok(res.body.token);

  res = await api('/api/auth/login', {
    method: 'POST',
    body: { email, password: 'WrongPassword' },
  });
  assert.equal(res.status, 401);

  res = await api('/api/auth/login', {
    method: 'POST',
    body: { email: 'nobody@example.com', password },
  });
  assert.equal(res.status, 401);
});

test('authMiddleware rejects missing, invalid, and userId-less tokens', async () => {
  let res = await api('/api/tasks');
  assert.equal(res.status, 401);

  res = await api('/api/tasks', { token: 'not.a.valid.token' });
  assert.equal(res.status, 401);

  const tokenWithoutUserId = jwt.sign({ sub: '123' }, process.env.JWT_SECRET, { expiresIn: '1h' });
  res = await api('/api/tasks', { token: tokenWithoutUserId });
  assert.equal(res.status, 401);
});

test('tasks: CRUD, validation, and per-user ownership isolation', async () => {
  const owner = await registerUser('owner');
  const other = await registerUser('other');

  let res = await api('/api/tasks', { token: owner.token });
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, []);

  res = await api('/api/tasks', {
    method: 'POST',
    token: owner.token,
    body: { title: '   ', description: 'missing title' },
  });
  assert.equal(res.status, 400);

  res = await api('/api/tasks', {
    method: 'POST',
    token: owner.token,
    body: { title: 'Bad priority', priority: 'Urgent' },
  });
  assert.equal(res.status, 400);

  res = await api('/api/tasks', {
    method: 'POST',
    token: owner.token,
    body: {
      title: 'Write integration tests',
      description: 'Cover the task API',
      priority: 'High',
      status: 'Pending',
      dueDate: '2026-12-31',
    },
  });
  assert.equal(res.status, 201);
  const taskId = res.body._id;
  assert.ok(taskId);
  assert.equal(res.body.title, 'Write integration tests');
  assert.equal(res.body.priority, 'High');

  res = await api('/api/tasks', { token: owner.token });
  assert.equal(res.status, 200);
  assert.equal(res.body.length, 1);

  res = await api(`/api/tasks/${taskId}`, { token: owner.token });
  assert.equal(res.status, 200);
  assert.equal(res.body._id, taskId);

  res = await api(`/api/tasks/${taskId}`, {
    method: 'PUT',
    token: owner.token,
    body: { status: 'Completed', priority: 'Low' },
  });
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'Completed');
  assert.equal(res.body.priority, 'Low');

  res = await api(`/api/tasks/${taskId}`, {
    method: 'PUT',
    token: owner.token,
    body: { status: 'Invalid' },
  });
  assert.equal(res.status, 400);

  res = await api(`/api/tasks/${taskId}`, {
    method: 'PUT',
    token: owner.token,
    body: { user: new mongoose.Types.ObjectId().toString() },
  });
  assert.equal(res.status, 200);
  assert.equal(res.body.user, (await User.findOne({ email: owner.email }))._id.toString());

  res = await api(`/api/tasks/${taskId}`, { token: other.token });
  assert.equal(res.status, 404);

  res = await api(`/api/tasks/${taskId}`, { method: 'DELETE', token: other.token });
  assert.equal(res.status, 404);

  res = await api('/api/tasks/not-a-valid-id', { token: owner.token });
  assert.equal(res.status, 404);

  res = await api(`/api/tasks/${taskId}`, { method: 'DELETE', token: owner.token });
  assert.equal(res.status, 200);

  res = await api(`/api/tasks/${taskId}`, { token: owner.token });
  assert.equal(res.status, 404);
});
