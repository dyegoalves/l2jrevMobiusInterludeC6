'use strict';

const http = require('http');
const crypto = require('crypto');
const { execFile } = require('child_process');

const PORT = Number(process.env.DOCKER_ACTIONS_PORT) || 8092;
const TOKEN = process.env.DOCKER_ACTIONS_TOKEN || '';

if (!TOKEN) {
  console.error('DOCKER_ACTIONS_TOKEN nao definido');
  process.exit(1);
}

const ALLOWED = new Set(['l2docker-server', 'l2docker-db']);
const ACTIONS = new Set(['start', 'stop', 'restart']);

function sameToken(a, b) {
  const da = crypto.createHash('sha256').update(String(a || '')).digest();
  const db = crypto.createHash('sha256').update(String(b || '')).digest();
  return crypto.timingSafeEqual(da, db);
}

function runDocker(args, timeout = 30000) {
  return new Promise((resolve) => {
    execFile('docker', args, { timeout, maxBuffer: 4 * 1024 * 1024 }, (err, stdout, stderr) => {
      resolve({ code: err ? 1 : 0, stdout: stdout || '', stderr: stderr || '' });
    });
  });
}

function send(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

const server = http.createServer(async (req, res) => {
  if (!sameToken(req.headers['x-actions-token'], TOKEN)) {
    return send(res, 401, { error: 'nao autorizado' });
  }

  let url;
  try {
    url = new URL(req.url, 'http://localhost');
  } catch {
    return send(res, 400, { error: 'url invalida' });
  }
  const p = url.pathname.split('/').filter(Boolean);

  try {
    if (req.method === 'GET' && p.length === 2 && p[0] === 'inspect') {
      const name = p[1];
      if (!ALLOWED.has(name)) return send(res, 404, { error: 'container invalido' });
      const r = await runDocker(['inspect', '--type=container', name]);
      if (r.code !== 0) return send(res, 404, { error: 'nao encontrado' });
      let info;
      try {
        info = JSON.parse(r.stdout)[0];
      } catch {
        return send(res, 500, { error: 'resposta invalida do docker' });
      }
      return send(res, 200, info);
    }

    if (req.method === 'GET' && p.length === 2 && p[0] === 'logs') {
      const name = p[1];
      if (!ALLOWED.has(name)) return send(res, 404, { error: 'container invalido' });
      const raw = Number(url.searchParams.get('lines'));
      const lines = Number.isFinite(raw) ? Math.min(2000, Math.max(50, raw)) : 200;
      const r = await runDocker(['logs', '--tail', String(lines), name]);
      return send(res, 200, { code: r.code, logs: (r.stdout + r.stderr).slice(-200000) });
    }

    if (req.method === 'POST' && p.length === 3 && p[0] === 'containers') {
      const [, name, action] = p;
      if (!ALLOWED.has(name)) return send(res, 404, { error: 'container invalido' });
      if (!ACTIONS.has(action)) return send(res, 400, { error: 'acao invalida' });
      const r = await runDocker([action, name]);
      return send(res, r.code === 0 ? 200 : 500, {
        code: r.code,
        stdout: r.stdout,
        stderr: r.stderr,
      });
    }

    return send(res, 404, { error: 'rota invalida' });
  } catch (err) {
    return send(res, 500, { error: String((err && err.message) || err) });
  }
});

server.listen(PORT, '0.0.0.0', () => console.log('docker-actions ouvindo na porta', PORT));
