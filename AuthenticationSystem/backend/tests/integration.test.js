'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { loadConfig } = require('../src/config/env');
const { createApp } = require('../src/app');
const { createPasswordHasher } = require('../src/utils/passwordHasher');
const { createTestDatabase } = require('./helpers');

const SECRET = 'test-secret-'.padEnd(48, 'x');
const ADA = { fullName: 'Ada Lovelace', email: 'ada@example.com', password: 'analytical1', confirmPassword: 'analytical1' };

async function startServer({ db = createTestDatabase(), configEnv = {} } = {}) {
  const config = loadConfig({ SESSION_SECRET: SECRET, ...configEnv });
  // low cost factor so the tests run fast
  const passwordHasher = createPasswordHasher({ rounds: 4 });
  const { app, sessionStore } = createApp({ config, db, passwordHasher });
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  return {
    db,
    config,
    port,
    async close() {
      await new Promise((resolve) => server.close(resolve));
      sessionStore.close();
    }
  };
}

function createClient(port) {
  const cookies = new Map();

  function cookieHeader() {
    return [...cookies].map(([name, value]) => `${name}=${value}`).join('; ');
  }

  function remember(setCookieHeaders = []) {
    for (const line of setCookieHeaders) {
      const [pair, ...attributes] = line.split(';').map((part) => part.trim());
      const index = pair.indexOf('=');
      const name = pair.slice(0, index);
      const value = pair.slice(index + 1);
      const expires = attributes.find((a) => /^expires=/i.test(a));
      const expired = value === '' || (expires && new Date(expires.slice(8)).getTime() <= Date.now());
      if (expired) {
        cookies.delete(name);
      } else {
        cookies.set(name, value);
      }
    }
  }

  function request(method, path, { body, rawBody, headers = {} } = {}) {
    return new Promise((resolve, reject) => {
      const payload = rawBody !== undefined ? rawBody : body !== undefined ? JSON.stringify(body) : undefined;
      const requestHeaders = { ...headers };
      if (payload !== undefined && !('Content-Type' in requestHeaders)) {
        requestHeaders['Content-Type'] = 'application/json';
      }
      if (payload !== undefined) {
        requestHeaders['Content-Length'] = Buffer.byteLength(payload);
      }
      if (cookies.size && !('Cookie' in requestHeaders)) {
        requestHeaders.Cookie = cookieHeader();
      }
      const req = http.request({ host: '127.0.0.1', port, method, path, headers: requestHeaders }, (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          let json = null;
          try {
            json = JSON.parse(text);
          } catch (error) {
            json = null;
          }
          const setCookies = res.headers['set-cookie'] || [];
          remember(setCookies);
          resolve({ status: res.statusCode, headers: res.headers, text, json, setCookies });
        });
      });
      req.on('error', reject);
      if (payload !== undefined) {
        req.write(payload);
      }
      req.end();
    });
  }

  return {
    cookies,
    get: (path, options) => request('GET', path, options),
    post: (path, body, options = {}) => request('POST', path, { ...options, body }),
    postRaw: (path, rawBody, options = {}) => request('POST', path, { ...options, rawBody }),
    clearCookies: () => cookies.clear()
  };
}

async function withServer(options, run) {
  if (typeof options === 'function') {
    run = options;
    options = {};
  }
  const server = await startServer(options);
  try {
    await run(server, createClient(server.port));
  } finally {
    await server.close();
  }
}

async function registerAndLogin(client, user = ADA) {
  assert.equal((await client.post('/api/auth/register', user)).status, 201);
  const login = await client.post('/api/auth/login', { email: user.email, password: user.password });
  assert.equal(login.status, 200);
  return login;
}

test('registration succeeds and never exposes or stores the plain password', () =>
  withServer(async (server, client) => {
    const response = await client.post('/api/auth/register', ADA);
    assert.equal(response.status, 201);
    assert.equal(response.json.user.email, 'ada@example.com');
    assert.equal(response.json.user.fullName, 'Ada Lovelace');
    assert.ok(response.json.user.id);
    assert.equal(response.text.includes(ADA.password), false);
    assert.equal(/password/i.test(Object.keys(response.json.user).join()), false);

    const row = server.db.prepare('SELECT password FROM users').get();
    assert.notEqual(row.password, ADA.password);
    assert.equal(row.password.includes(ADA.password), false);
    assert.ok(row.password.length > 30);
    assert.deepEqual(client.cookies.size, 0, 'registering does not sign you in');
  }));

test('registering the same email twice is refused (even in different letter case)', () =>
  withServer(async (server, client) => {
    assert.equal((await client.post('/api/auth/register', ADA)).status, 201);
    const again = await client.post('/api/auth/register', { ...ADA, email: 'ADA@Example.COM' });
    assert.equal(again.status, 409);
    assert.match(again.json.errors.email, /already exists/i);
    assert.equal(server.db.prepare('SELECT COUNT(*) AS n FROM users').get().n, 1);
  }));

test('the server validates registration input itself', () =>
  withServer(async (server, client) => {
    const cases = [
      [{}, ['fullName', 'email', 'password']],
      [{ ...ADA, email: 'not-an-email' }, ['email']],
      [{ ...ADA, password: 'short1', confirmPassword: 'short1' }, ['password']],
      [{ ...ADA, password: 'nonumbershere', confirmPassword: 'nonumbershere' }, ['password']],
      [{ ...ADA, confirmPassword: 'different1' }, ['confirmPassword']],
      [{ ...ADA, fullName: '   ' }, ['fullName']],
      [{ fullName: { a: 1 }, email: ['x@y.co'], password: 12345678, confirmPassword: 12345678 }, ['fullName', 'email', 'password']]
    ];
    for (const [body, expectedFields] of cases) {
      const response = await client.post('/api/auth/register', body);
      assert.equal(response.status, 400, JSON.stringify(body));
      for (const field of expectedFields) {
        assert.ok(response.json.errors[field], `expected an error for ${field} in ${JSON.stringify(body)}`);
      }
    }
    const array = await client.postRaw('/api/auth/register', '[1,2,3]');
    assert.equal(array.status, 400);
    assert.equal(server.db.prepare('SELECT COUNT(*) AS n FROM users').get().n, 0, 'nothing was saved');
  }));

test('sign in sets a secure session cookie; failed sign in sets none', () =>
  withServer(async (server, client) => {
    await client.post('/api/auth/register', ADA);

    const failed = await client.post('/api/auth/login', { email: ADA.email, password: 'wrong-pass1' });
    assert.equal(failed.status, 401);
    assert.equal(failed.setCookies.length, 0);

    const ok = await client.post('/api/auth/login', { email: ADA.email, password: ADA.password });
    assert.equal(ok.status, 200);
    assert.equal(ok.json.user.email, ADA.email);
    assert.equal(ok.text.includes(ADA.password), false);

    const cookie = ok.setCookies.find((line) => line.startsWith('gatehouse.sid='));
    assert.ok(cookie, 'session cookie was set');
    assert.match(cookie, /;\s*HttpOnly/i);
    assert.match(cookie, /;\s*SameSite=Lax/i);
    assert.match(cookie, /;\s*Path=\//i);
    assert.match(cookie, /;\s*Expires=/i);
  }));

test('wrong password and unknown email give the same generic answer', () =>
  withServer(async (server, client) => {
    await client.post('/api/auth/register', ADA);
    const wrongPassword = await client.post('/api/auth/login', { email: ADA.email, password: 'wrong-pass1' });
    const unknownEmail = await client.post('/api/auth/login', { email: 'nobody@example.com', password: 'wrong-pass1' });
    assert.equal(wrongPassword.status, 401);
    assert.equal(unknownEmail.status, 401);
    assert.deepEqual(wrongPassword.json, unknownEmail.json);
    assert.match(wrongPassword.json.message, /incorrect email or password/i);
  }));

test('sign in with missing fields is a 400 and never reaches the password check', () =>
  withServer(async (server, client) => {
    assert.equal((await client.post('/api/auth/login', {})).status, 400);
    assert.equal((await client.post('/api/auth/login', { email: ADA.email })).status, 400);
    assert.equal((await client.post('/api/auth/login', { email: ['a'], password: {} })).status, 400);
  }));

test('SQL injection text in sign-in fields is just a wrong password', () =>
  withServer(async (server, client) => {
    await client.post('/api/auth/register', ADA);
    const response = await client.post('/api/auth/login', { email: "' OR '1'='1' --", password: "' OR '1'='1" });
    assert.equal(response.status, 401);
    assert.equal(server.db.prepare('SELECT COUNT(*) AS n FROM users').get().n, 1);
  }));

test('/api/auth/me needs a session', () =>
  withServer(async (server, client) => {
    const anonymous = await client.get('/api/auth/me');
    assert.equal(anonymous.status, 401);
    assert.equal(anonymous.json.code, 'UNAUTHENTICATED');

    await registerAndLogin(client);
    const signedIn = await client.get('/api/auth/me');
    assert.equal(signedIn.status, 200);
    assert.equal(signedIn.json.user.email, ADA.email);
    assert.equal(signedIn.json.user.fullName, ADA.fullName);
    assert.equal(JSON.stringify(signedIn.json).includes('password'), false);
  }));

test('the dashboard page redirects visitors who are not signed in', () =>
  withServer(async (server, client) => {
    const anonymous = await client.get('/dashboard');
    assert.equal(anonymous.status, 302);
    assert.match(anonymous.headers.location, /^\/login\.html/);
    assert.equal(anonymous.text.includes('Welcome'), false, 'no dashboard HTML leaks to visitors');

    await registerAndLogin(client);
    const signedIn = await client.get('/dashboard');
    assert.equal(signedIn.status, 200);
    assert.match(signedIn.headers['content-type'], /html/);
    assert.match(signedIn.text, /Welcome/);
    assert.equal(signedIn.headers['cache-control'], 'no-store');
  }));

test('the dashboard file cannot be fetched around the guard', () =>
  withServer(async (server, client) => {
    for (const path of ['/dashboard.html', '/protected/dashboard.html', '/../protected/dashboard.html', '/%2e%2e/protected/dashboard.html']) {
      const response = await client.get(path);
      assert.notEqual(response.status, 200, path);
      assert.equal(response.text.includes('Welcome'), false, path);
    }
  }));

test('public pages and assets are served without signing in', () =>
  withServer(async (server, client) => {
    for (const path of ['/login.html', '/register.html', '/css/styles.css', '/js/login.js']) {
      assert.equal((await client.get(path)).status, 200, path);
    }
    const root = await client.get('/');
    assert.equal(root.status, 302);
    assert.equal(root.headers.location, '/login.html');
  }));

test('the root address sends a signed-in user to the dashboard', () =>
  withServer(async (server, client) => {
    await registerAndLogin(client);
    const root = await client.get('/');
    assert.equal(root.headers.location, '/dashboard');
  }));

test('the session persists across requests', () =>
  withServer(async (server, client) => {
    await registerAndLogin(client);
    for (let i = 0; i < 3; i++) {
      assert.equal((await client.get('/api/auth/me')).status, 200);
    }
  }));

test('the session survives a server restart (stored in SQLite)', async () => {
  const db = createTestDatabase();
  let savedCookies;
  const first = await startServer({ db });
  try {
    const client = createClient(first.port);
    await registerAndLogin(client);
    savedCookies = new Map(client.cookies);
  } finally {
    await first.close();
  }

  const second = await startServer({ db });
  try {
    const sameCookies = createClient(second.port);
    for (const [name, value] of savedCookies) {
      sameCookies.cookies.set(name, value);
    }
    assert.equal((await sameCookies.get('/api/auth/me')).status, 200);
  } finally {
    await second.close();
  }
});

test('an expired session is rejected and the dashboard redirects', () =>
  withServer(async (server, client) => {
    await registerAndLogin(client);
    assert.equal((await client.get('/api/auth/me')).status, 200);

    server.db.prepare('UPDATE sessions SET expires_at = ?').run(Date.now() - 1000);
    assert.equal((await client.get('/api/auth/me')).status, 401);
    assert.equal((await client.get('/dashboard')).status, 302);
  }));

test('activity extends the session (rolling expiry)', () =>
  withServer(async (server, client) => {
    await registerAndLogin(client);
    server.db.prepare('UPDATE sessions SET expires_at = ?').run(Date.now() + 5_000);
    await client.get('/api/auth/me');
    const { expires_at: expiresAt } = server.db.prepare('SELECT expires_at FROM sessions').get();
    assert.ok(expiresAt > Date.now() + 60_000, 'expiry moved forward after a request');
  }));

test('a forged or tampered session cookie is ignored', () =>
  withServer(async (server, client) => {
    await registerAndLogin(client);
    const [name, value] = [...client.cookies][0];
    const forged = createClient(server.port);
    assert.equal((await forged.get('/api/auth/me', { headers: { Cookie: `${name}=${value.slice(0, -3)}abc` } })).status, 401);
    assert.equal((await forged.get('/api/auth/me', { headers: { Cookie: `${name}=s%3Aabc.def` } })).status, 401);
    assert.equal((await forged.get('/api/auth/me', { headers: { Cookie: `${name}=garbage` } })).status, 401);
  }));

test('signing in again replaces the session ID (no session fixation)', () =>
  withServer(async (server, client) => {
    await registerAndLogin(client);
    const firstCookie = client.cookies.get('gatehouse.sid');
    await client.post('/api/auth/login', { email: ADA.email, password: ADA.password });
    const secondCookie = client.cookies.get('gatehouse.sid');
    assert.notEqual(firstCookie, secondCookie);
    assert.equal((await client.get('/api/auth/me')).status, 200);
    const old = createClient(server.port);
    old.cookies.set('gatehouse.sid', firstCookie);
    assert.equal((await old.get('/api/auth/me')).status, 401, 'the old session ID no longer works');
  }));

test('logout destroys the session on the server and clears the cookie', () =>
  withServer(async (server, client) => {
    await registerAndLogin(client);
    const stolenCookie = client.cookies.get('gatehouse.sid');
    assert.equal(server.db.prepare('SELECT COUNT(*) AS n FROM sessions').get().n, 1);

    const logout = await client.post('/api/auth/logout', {});
    assert.equal(logout.status, 200);
    assert.ok(logout.setCookies.some((c) => /^gatehouse\.sid=;/.test(c) && /Expires=Thu, 01 Jan 1970/.test(c)), 'cookie cleared');
    assert.equal(server.db.prepare('SELECT COUNT(*) AS n FROM sessions').get().n, 0, 'session row deleted');

    assert.equal((await client.get('/api/auth/me')).status, 401);
    assert.equal((await client.get('/dashboard')).status, 302);

    const replay = createClient(server.port);
    replay.cookies.set('gatehouse.sid', stolenCookie);
    assert.equal((await replay.get('/api/auth/me')).status, 401);
  }));

test('logout when not signed in is harmless', () =>
  withServer(async (server, client) => {
    assert.equal((await client.post('/api/auth/logout', {})).status, 200);
  }));

test('repeated failed sign-ins are blocked, even with the right password afterwards', () =>
  withServer({ configEnv: { LOGIN_MAX_FAILED_ATTEMPTS: '3' } }, async (server, client) => {
    await client.post('/api/auth/register', ADA);
    for (let i = 0; i < 3; i++) {
      assert.equal((await client.post('/api/auth/login', { email: ADA.email, password: `wrong-pass${i}` })).status, 401);
    }
    const blocked = await client.post('/api/auth/login', { email: ADA.email, password: ADA.password });
    assert.equal(blocked.status, 429);
    assert.equal(blocked.json.code, 'RATE_LIMITED');
    assert.ok(Number(blocked.headers['retry-after']) > 0);
    assert.equal(blocked.setCookies.length, 0, 'no session for a blocked request');

    await client.post('/api/auth/register', { ...ADA, email: 'grace@example.com' });
    const other = await client.post('/api/auth/login', { email: 'grace@example.com', password: ADA.password });
    assert.equal(other.status, 200);
  }));

test('a successful sign-in resets the failure count', () =>
  withServer({ configEnv: { LOGIN_MAX_FAILED_ATTEMPTS: '3' } }, async (server, client) => {
    await client.post('/api/auth/register', ADA);
    for (let round = 0; round < 3; round++) {
      await client.post('/api/auth/login', { email: ADA.email, password: 'wrong-pass1' });
      await client.post('/api/auth/login', { email: ADA.email, password: 'wrong-pass2' });
      assert.equal((await client.post('/api/auth/login', { email: ADA.email, password: ADA.password })).status, 200);
    }
  }));

test('sign-up attempts per address are limited', () =>
  withServer(async (server, client) => {
    let lastStatus = 0;
    for (let i = 0; i < 12; i++) {
      lastStatus = (await client.post('/api/auth/register', { ...ADA, email: `user${i}@example.com` })).status;
    }
    assert.equal(lastStatus, 429);
    assert.equal(server.db.prepare('SELECT COUNT(*) AS n FROM users').get().n, 10);
  }));

test('state-changing requests must be JSON', () =>
  withServer(async (server, client) => {
    const form = await client.postRaw('/api/auth/login', 'email=a%40b.co&password=x', {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    });
    assert.equal(form.status, 415);
    const noType = await client.postRaw('/api/auth/login', '{}', { headers: { 'Content-Type': 'text/plain' } });
    assert.equal(noType.status, 415);
  }));

test('cross-site requests are blocked, same-site ones are not', () =>
  withServer(async (server, client) => {
    const evilOrigin = await client.post('/api/auth/login', { email: 'a@b.co', password: 'x' }, {
      headers: { Origin: 'http://evil.example' }
    });
    assert.equal(evilOrigin.status, 403);

    const crossSite = await client.post('/api/auth/login', { email: 'a@b.co', password: 'x' }, {
      headers: { 'Sec-Fetch-Site': 'cross-site' }
    });
    assert.equal(crossSite.status, 403);

    const sameOrigin = await client.post('/api/auth/login', { email: 'a@b.co', password: 'x' }, {
      headers: { Origin: `http://127.0.0.1:${server.port}`, 'Sec-Fetch-Site': 'same-origin' }
    });
    assert.equal(sameOrigin.status, 401, 'reaches the login logic and fails only on credentials');
  }));

test('a cross-site logout cannot sign a user out', () =>
  withServer(async (server, client) => {
    await registerAndLogin(client);
    const attack = await client.post('/api/auth/logout', {}, { headers: { Origin: 'http://evil.example' } });
    assert.equal(attack.status, 403);
    assert.equal((await client.get('/api/auth/me')).status, 200);
  }));

test('malformed and oversized bodies get clear, safe errors', () =>
  withServer(async (server, client) => {
    const broken = await client.postRaw('/api/auth/login', '{"email": ');
    assert.equal(broken.status, 400);
    assert.match(broken.json.message, /not valid JSON/i);

    const huge = await client.postRaw('/api/auth/register', JSON.stringify({ fullName: 'x'.repeat(50_000) }));
    assert.equal(huge.status, 413);
  }));

test('responses carry security headers and the API is never cached', () =>
  withServer(async (server, client) => {
    const page = await client.get('/login.html');
    assert.match(page.headers['content-security-policy'], /default-src 'self'/);
    assert.match(page.headers['content-security-policy'], /frame-ancestors 'none'/);
    assert.equal(page.headers['x-content-type-options'], 'nosniff');
    assert.equal(page.headers['x-frame-options'], 'DENY');
    assert.equal(page.headers['referrer-policy'], 'no-referrer');
    assert.equal(page.headers['x-powered-by'], undefined);

    const api = await client.get('/api/auth/me');
    assert.equal(api.headers['cache-control'], 'no-store');
    assert.equal(api.headers['x-content-type-options'], 'nosniff');
  }));

test('unknown API routes answer JSON 404; unknown pages answer 404', () =>
  withServer(async (server, client) => {
    const api = await client.get('/api/nope');
    assert.equal(api.status, 404);
    assert.ok(api.json.message);
    assert.equal((await client.get('/nope')).status, 404);
  }));

test('server failures return a generic message and leak nothing', async (t) => {
  const logged = [];
  t.mock.method(console, 'error', (...args) => logged.push(args));
  await withServer(async (server, client) => {
    await client.post('/api/auth/register', ADA);
    // simulate the database going away
    server.db.close();
    const response = await client.post('/api/auth/login', { email: ADA.email, password: ADA.password });
    assert.equal(response.status, 500);
    assert.match(response.json.message, /something went wrong/i);
    assert.deepEqual(Object.keys(response.json), ['message']);
    for (const secret of [SECRET, 'sqlite', 'node_modules', 'at ', '.js', ADA.password]) {
      assert.equal(response.text.toLowerCase().includes(secret.toLowerCase()), false, `leaked: ${secret}`);
    }
    assert.ok(logged.length > 0, 'the real error was logged on the server');
  });
});
