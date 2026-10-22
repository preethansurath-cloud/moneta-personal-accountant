const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const test = require('node:test');

const projectRoot = path.resolve(__dirname, '..');

async function waitForHealthy(url, child) {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    if (child.exitCode !== null) throw new Error(`Server stopped unexpectedly with ${child.exitCode}.`);
    try {
      const response = await fetch(`${url}/api/health`);
      if (response.ok) return;
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error('Server did not become healthy in time.');
}

test('account, session, and trusted catalogue flow', async () => {
  const port = 34000 + Math.floor(Math.random() * 1000);
  const baseUrl = `http://127.0.0.1:${port}`;
  const dataDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'moneta-smoke-'));
  const child = spawn(process.execPath, ['server.js'], {
    cwd: projectRoot,
    env: { ...process.env, NODE_ENV: 'test', PORT: String(port), MONETA_DATA_DIR: dataDirectory },
    stdio: 'ignore',
  });

  try {
    await waitForHealthy(baseUrl, child);
    const unauthorized = await fetch(`${baseUrl}/api/catalogue/all`);
    assert.equal(unauthorized.status, 401);

    const email = `test-${Date.now()}@moneta.example`;
    const signUp = await fetch(`${baseUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: baseUrl },
      body: JSON.stringify({ email, password: 'correct-horse-battery', name: 'Smoke Test' }),
    });
    assert.equal(signUp.status, 201);
    const cookie = signUp.headers.get('set-cookie')?.split(';')[0];
    assert.ok(cookie, 'signup should create an HttpOnly session cookie');

    const identity = await fetch(`${baseUrl}/api/auth/me`, { headers: { cookie } });
    assert.equal(identity.status, 200);
    assert.equal((await identity.json()).user.email, email);

    const catalogue = await fetch(`${baseUrl}/api/catalogue/all`, { headers: { cookie } });
    assert.equal(catalogue.status, 200);
    const catalogueBody = await catalogue.json();
    assert.ok(catalogueBody.sources.length >= 5);
    assert.ok(catalogueBody.schemes.length >= 4);
    assert.ok(catalogueBody.savings.length >= 3);
    assert.ok(catalogueBody.cards.length >= 1);

    const saved = await fetch(`${baseUrl}/api/catalogue/recommendations`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: baseUrl, cookie },
      body: JSON.stringify({ module: 'savings', input: { goal: 50000 }, result: { months: 12 } }),
    });
    assert.equal(saved.status, 201);
  } finally {
    if (child.exitCode === null) {
      await new Promise(resolve => {
        const timeout = setTimeout(resolve, 3000);
        child.once('exit', () => { clearTimeout(timeout); resolve(); });
        child.kill();
      });
    }
    fs.rmSync(dataDirectory, { recursive: true, force: true });
  }
});
