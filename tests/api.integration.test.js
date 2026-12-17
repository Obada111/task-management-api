require('dotenv/config');

const assert = require('node:assert/strict');
const bcrypt = require('bcrypt');
const { once } = require('node:events');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { after, before, test } = require('node:test');

const app = require('../dist/app').default;
const { getJwtSecret } = require('../dist/config/jwt');
const { connectToDatabase } = require('../dist/data-source');
const { TaskModel } = require('../dist/entities/Task');
const { UserModel } = require('../dist/entities/User');

const suffix = `${Date.now()}-${process.pid}`;
const apiPrefix = `API integration ${suffix}`;
const webTitle = `Web integration ${suffix}`;
const createdTaskIds = [];
const createdUserIds = [];

let server;
let baseUrl;
let firstUser;
let secondUser;
let secondUserTaskId;

async function request(path, options = {}) {
  const headers = { ...options.headers };
  const requestOptions = {
    method: options.method || 'GET',
    headers,
    redirect: options.redirect || 'follow',
  };

  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }
  if (options.cookie) {
    headers.Cookie = options.cookie;
  }
  if (options.json !== undefined) {
    headers['Content-Type'] = 'application/json';
    requestOptions.body = JSON.stringify(options.json);
  }
  if (options.form !== undefined) {
    headers['Content-Type'] = 'application/x-www-form-urlencoded';
    requestOptions.body = new URLSearchParams(options.form);
  }

  return fetch(`${baseUrl}${path}`, requestOptions);
}

function getAuthCookie(response) {
  const setCookie = response.headers.get('set-cookie');
  assert.ok(setCookie, 'login should set the authentication cookie');
  assert.match(setCookie, /^taskManagerToken=/);
  assert.match(setCookie, /HttpOnly/i);
  assert.match(setCookie, /SameSite=Lax/i);
  return setCookie.split(';', 1)[0];
}

async function registerAndLogin(email, name) {
  const registration = await request('/api/auth/register', {
    method: 'POST',
    json: { name, email, password: 'correct horse battery' },
  });
  assert.equal(registration.status, 201);
  const registrationResult = await registration.json();
  assert.equal(Object.hasOwn(registrationResult.user, 'password'), false);
  createdUserIds.push(registrationResult.user.id);

  const login = await request('/api/auth/login', {
    method: 'POST',
    json: { email, password: 'correct horse battery' },
  });
  assert.equal(login.status, 200);
  const loginResult = await login.json();

  return {
    id: registrationResult.user.id,
    email: registrationResult.user.email,
    name: registrationResult.user.name,
    token: loginResult.token,
    cookie: getAuthCookie(login),
  };
}

async function createApiTask(user, input) {
  const response = await request('/api/tasks', {
    method: 'POST',
    token: user.token,
    json: input,
  });
  assert.equal(response.status, 201);
  const result = await response.json();
  createdTaskIds.push(result.data.id);
  return result.data;
}

before(async () => {
  await connectToDatabase();
  server = app.listen(0);
  await once(server, 'listening');
  const address = server.address();
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  if (mongoose.connection.readyState === 1) {
    await TaskModel.deleteMany({ id: { $in: createdTaskIds } }).exec();
    await UserModel.deleteMany({ id: { $in: createdUserIds } }).exec();
  }

  if (server) {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
  }
  await mongoose.disconnect();
});

test('JWT authentication, owned task CRUD, queries, statistics, and cache isolation', async () => {
  let response = await request('/api/tasks');
  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), {
    success: false,
    message: 'Authentication required',
  });

  response = await request('/api/tasks', { token: 'not-a-valid-jwt' });
  assert.equal(response.status, 401);
  assert.equal((await response.json()).message, 'Invalid or expired token');

  response = await request('/api/auth/register', {
    method: 'POST',
    json: { name: 'Invalid', email: 'not-an-email', password: 'short' },
  });
  assert.equal(response.status, 400);

  firstUser = await registerAndLogin(
    `first-${suffix}@example.com`,
    `First ${suffix}`,
  );
  secondUser = await registerAndLogin(
    `second-${suffix}@example.com`,
    `Second ${suffix}`,
  );

  const firstUserDocument = await UserModel.findOne({ id: firstUser.id })
    .select('+password')
    .lean();
  assert.ok(firstUserDocument);
  assert.notEqual(firstUserDocument.password, 'correct horse battery');
  assert.equal(
    await bcrypt.compare('correct horse battery', firstUserDocument.password),
    true,
  );

  response = await request('/api/auth/register', {
    method: 'POST',
    json: {
      name: 'Duplicate',
      email: firstUser.email.toUpperCase(),
      password: 'correct horse battery',
    },
  });
  assert.equal(response.status, 409);

  response = await request('/api/auth/login', {
    method: 'POST',
    json: { email: firstUser.email, password: 'incorrect password' },
  });
  assert.equal(response.status, 401);

  const claims = jwt.verify(firstUser.token, getJwtSecret(), {
    algorithms: ['HS256'],
  });
  assert.equal(claims.sub, firstUser.id);
  assert.equal(claims.email, firstUser.email);
  assert.equal(claims.name, firstUser.name);
  assert.ok(claims.exp > claims.iat);

  response = await request('/api/auth/me', { token: firstUser.token });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).user.id, firstUser.id);

  response = await request('/api/tasks?search=' + encodeURIComponent(apiPrefix), {
    token: firstUser.token,
  });
  assert.equal((await response.json()).pagination.total, 0);

  response = await request('/api/tasks/stats', { token: firstUser.token });
  const initialStats = (await response.json()).data;

  const alpha = await createApiTask(firstUser, {
    title: `${apiPrefix} Alpha`,
    description: 'First task',
    status: 'pending',
    priority: 'low',
    dueDate: '2026-12-31',
  });
  const beta = await createApiTask(firstUser, {
    title: `${apiPrefix} Beta`,
    description: 'Second task',
    status: 'in-progress',
    priority: 'high',
    dueDate: '2026-12-29',
  });
  const gamma = await createApiTask(firstUser, {
    title: `${apiPrefix} Gamma`,
    description: 'Third task',
    status: 'completed',
    priority: 'high',
  });

  assert.match(alpha.id, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
  assert.equal(gamma.dueDate, undefined);
  const storedAlpha = await TaskModel.findOne({ id: alpha.id }).lean();
  assert.equal(storedAlpha.id, alpha.id);
  assert.equal(storedAlpha.userId, firstUser.id);
  assert.equal(storedAlpha._id.toString().length, 24);

  response = await request(`/api/tasks?search=${encodeURIComponent(apiPrefix)}&limit=2`, {
    token: firstUser.token,
  });
  let result = await response.json();
  assert.equal(result.data.length, 2);
  assert.equal(result.pagination.total, 3);
  assert.equal(result.pagination.totalPages, 2);

  response = await request(`/api/tasks?search=${encodeURIComponent(apiPrefix)}&page=2&limit=2`, {
    token: firstUser.token,
  });
  result = await response.json();
  assert.equal(result.data.length, 1);
  assert.equal(result.data[0].id, alpha.id);

  response = await request(
    `/api/tasks?status=completed&priority=high&search=${encodeURIComponent(apiPrefix)}`,
    { token: firstUser.token },
  );
  result = await response.json();
  assert.deepEqual(result.data.map((task) => task.id), [gamma.id]);

  response = await request(`/api/tasks?search=${encodeURIComponent(`${apiPrefix} .*`)}`, {
    token: firstUser.token,
  });
  assert.equal((await response.json()).data.length, 0);

  response = await request(`/api/tasks?search=${encodeURIComponent(apiPrefix)}&sortBy=title&order=asc`, {
    token: firstUser.token,
  });
  result = await response.json();
  assert.deepEqual(result.data.map((task) => task.id), [alpha.id, beta.id, gamma.id]);

  response = await request(`/api/tasks?search=${encodeURIComponent(apiPrefix)}&sortBy=priority&order=desc`, {
    token: firstUser.token,
  });
  result = await response.json();
  const highPriorityTasks = [beta, gamma].sort((a, b) => a.id.localeCompare(b.id));
  assert.deepEqual(
    result.data.map((task) => task.id),
    [...highPriorityTasks.map((task) => task.id), alpha.id],
  );

  response = await request(`/api/tasks?search=${encodeURIComponent(apiPrefix)}&sortBy=dueDate&order=asc`, {
    token: firstUser.token,
  });
  result = await response.json();
  assert.deepEqual(result.data.map((task) => task.id), [beta.id, alpha.id, gamma.id]);

  response = await request('/api/tasks/stats', { token: firstUser.token });
  result = await response.json();
  assert.equal(result.data.total, initialStats.total + 3);
  assert.equal(result.data.byStatus.pending, initialStats.byStatus.pending + 1);
  assert.equal(result.data.byStatus['in-progress'], initialStats.byStatus['in-progress'] + 1);
  assert.equal(result.data.byStatus.completed, initialStats.byStatus.completed + 1);
  assert.equal(result.data.byPriority.high, initialStats.byPriority.high + 2);

  response = await request(`/api/tasks/${alpha.id}`, { token: firstUser.token });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).data.id, alpha.id);

  response = await request(`/api/tasks/${alpha.id}`, {
    method: 'PUT',
    token: firstUser.token,
    json: { title: `${apiPrefix} Alpha updated`, description: 'Updated task' },
  });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).data.title, `${apiPrefix} Alpha updated`);
  assert.equal(
    (await TaskModel.findOne({ id: alpha.id }).lean()).title,
    `${apiPrefix} Alpha updated`,
  );

  response = await request(`/api/tasks/${beta.id}/status`, {
    method: 'PATCH',
    token: firstUser.token,
    json: { status: 'completed' },
  });
  assert.equal(response.status, 200);
  response = await request('/api/tasks/stats', { token: firstUser.token });
  result = await response.json();
  assert.equal(result.data.byStatus['in-progress'], initialStats.byStatus['in-progress']);
  assert.equal(result.data.byStatus.completed, initialStats.byStatus.completed + 2);

  const otherUserTask = await createApiTask(secondUser, {
    title: `${apiPrefix} Other user`,
    description: 'Private to the second user',
  });
  secondUserTaskId = otherUserTask.id;
  response = await request(`/api/tasks?search=${encodeURIComponent(apiPrefix)}`, {
    token: secondUser.token,
  });
  result = await response.json();
  assert.deepEqual(result.data.map((task) => task.id), [otherUserTask.id]);
  assert.equal(result.pagination.total, 1);

  response = await request(`/api/tasks?search=${encodeURIComponent(apiPrefix)}`, {
    token: firstUser.token,
  });
  assert.equal((await response.json()).pagination.total, 3);
  response = await request('/api/tasks/stats', { token: secondUser.token });
  assert.equal((await response.json()).data.total, 1);
  response = await request('/api/tasks/stats', { token: firstUser.token });
  assert.equal((await response.json()).data.total, initialStats.total + 3);

  response = await request(`/api/tasks/${alpha.id}`, { token: secondUser.token });
  assert.equal(response.status, 404);
  response = await request(`/api/tasks/${alpha.id}`, {
    method: 'PUT',
    token: secondUser.token,
    json: { title: 'Unauthorized update' },
  });
  assert.equal(response.status, 404);
  response = await request(`/api/tasks/${alpha.id}`, {
    method: 'DELETE',
    token: secondUser.token,
  });
  assert.equal(response.status, 404);

  response = await request('/api/tasks?status=unknown', { token: firstUser.token });
  assert.equal(response.status, 400);
  response = await request('/api/tasks/not-a-uuid', { token: firstUser.token });
  assert.equal(response.status, 400);
  response = await request('/api/tasks', {
    method: 'POST',
    token: firstUser.token,
    json: { title: 'Invalid date', dueDate: '2026-02-31' },
  });
  assert.equal(response.status, 400);

  response = await request(`/api/tasks/${gamma.id}`, {
    method: 'DELETE',
    token: firstUser.token,
  });
  assert.equal(response.status, 200);
  assert.equal(await TaskModel.findOne({ id: gamma.id }).lean(), null);

  response = await request(`/api/tasks?search=${encodeURIComponent(apiPrefix)}&limit=2`, {
    token: firstUser.token,
  });
  assert.equal((await response.json()).pagination.total, 2);

  response = await request('/api/auth/logout', {
    method: 'POST',
    cookie: firstUser.cookie,
  });
  assert.equal(response.status, 200);
  assert.match(response.headers.get('set-cookie'), /taskManagerToken=;/);
  response = await request('/api/tasks');
  assert.equal(response.status, 401);
  response = await request('/api/tasks', { token: firstUser.token });
  assert.equal(response.status, 200);
});

test('Handlebars auth and task pages preserve the signed-in user flow', async () => {
  let response = await request('/login');
  assert.equal(response.status, 200);
  assert.match(await response.text(), /id="login-form"/);

  response = await request('/register');
  assert.equal(response.status, 200);
  assert.match(await response.text(), /id="register-form"/);

  response = await request('/tasks', { redirect: 'manual' });
  assert.equal(response.status, 302);
  assert.match(response.headers.get('location'), /^\/login\?next=/);

  const login = await request('/api/auth/login', {
    method: 'POST',
    json: {
      email: firstUser.email,
      password: 'correct horse battery',
    },
  });
  assert.equal(login.status, 200);
  const cookie = getAuthCookie(login);

  response = await request('/tasks', { cookie });
  assert.equal(response.status, 200);
  assert.match(await response.text(), new RegExp(`${apiPrefix} Alpha updated`));

  response = await request('/tasks/new', { cookie });
  assert.equal(response.status, 200);
  assert.match(await response.text(), /Create Task/);

  response = await request('/tasks', {
    method: 'POST',
    cookie,
    form: {
      title: webTitle,
      description: 'Created from a form',
      status: 'pending',
      priority: 'medium',
      dueDate: '',
    },
    redirect: 'manual',
  });
  assert.equal(response.status, 303);
  const taskUrl = response.headers.get('location');
  const webId = taskUrl.split('/').pop();
  createdTaskIds.push(webId);
  assert.match(webId, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
  assert.equal((await TaskModel.findOne({ id: webId }).lean()).userId, firstUser.id);

  response = await request(taskUrl, { cookie });
  assert.equal(response.status, 200);
  assert.match(await response.text(), new RegExp(webTitle));

  response = await request(`/tasks/${secondUserTaskId}`, { cookie });
  assert.equal(response.status, 404);

  response = await request(`/tasks/${webId}/edit`, { cookie });
  assert.equal(response.status, 200);

  response = await request(`/tasks/${webId}/edit`, {
    method: 'POST',
    cookie,
    form: {
      title: `${webTitle} updated`,
      description: 'Updated from a form',
      status: 'completed',
      priority: 'high',
      dueDate: '',
    },
    redirect: 'manual',
  });
  assert.equal(response.status, 303);

  response = await request(`/tasks/${webId}/delete`, {
    method: 'POST',
    cookie,
    redirect: 'manual',
  });
  assert.equal(response.status, 303);
  assert.equal(await TaskModel.findOne({ id: webId }).lean(), null);

  response = await request('/logout', {
    method: 'POST',
    cookie,
    redirect: 'manual',
  });
  assert.equal(response.status, 303);
  assert.equal(response.headers.get('location'), '/login');
  response = await request('/api/auth/me');
  assert.equal(response.status, 401);
});
