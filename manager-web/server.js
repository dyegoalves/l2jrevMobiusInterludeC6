'use strict';

const http = require('http');
const net = require('net');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

const PORT = Number(process.env.MANAGER_WEB_PORT) || 8090;
const USER = process.env.MANAGER_WEB_USER || 'admin';
const PASSWORD = process.env.MANAGER_WEB_PASSWORD || '';
const DB = process.env.MYSQL_DATABASE || 'l2servidor';
const GAME_API_URL = (process.env.MANAGER_API_URL || 'http://l2docker-server:8091').replace(/\/+$/, '');
const GAME_API_TOKEN = process.env.MANAGER_API_TOKEN || '';
const PUBLIC = path.join(__dirname, 'public');
const DB_HOST = process.env.MYSQL_HOST || 'l2docker-db';
const DB_USER = process.env.MYSQL_USER || 'lineage';
const DB_PASSWORD = process.env.MYSQL_PASSWORD || '';
const ACTIONS_URL = (process.env.DOCKER_ACTIONS_URL || 'http://docker-actions:8092').replace(/\/+$/, '');
const ACTIONS_TOKEN = process.env.DOCKER_ACTIONS_TOKEN || '';

if (!/^[A-Za-z0-9_]+$/.test(DB)) {
  console.error('MYSQL_DATABASE invalido');
  process.exit(1);
}
if (!PASSWORD) {
  console.error('MANAGER_WEB_PASSWORD nao definido');
  process.exit(1);
}
if (!DB_PASSWORD || !ACTIONS_TOKEN) {
  console.error('MYSQL_PASSWORD e DOCKER_ACTIONS_TOKEN precisam estar definidos');
  process.exit(1);
}

const dbPool = mysql.createPool({
  host: DB_HOST,
  user: DB_USER,
  password: DB_PASSWORD,
  database: DB,
  waitForConnections: true,
  connectionLimit: 5,
  queueLimit: 0,
  dateStrings: true,
  multipleStatements: true,
});

const SESSIONS = new Map();
const SESSION_TTL = 12 * 60 * 60 * 1000;
const ATTEMPTS = new Map();
const MAX_ATTEMPTS = 5;
const ATTEMPT_WINDOW = 5 * 60 * 1000;
const ACTION_HISTORY = [];

function rememberAction(name, action, user, ok, error) {
  ACTION_HISTORY.push({
    at: Date.now(),
    name,
    action,
    user,
    ok,
    error: error || null,
  });
  if (ACTION_HISTORY.length > 200) ACTION_HISTORY.shift();
}

const CONTAINERS = {
  'l2docker-server': { label: 'Servidor L2', ports: [2106, 7777] },
  'l2docker-db': { label: 'MySQL', ports: [3306] },
};
const ACTIONS = new Set(['start', 'stop', 'restart']);
const LOGIN_RE = /^[A-Za-z0-9]{4,16}$/;
const CHAR_NAME_RE = /^[A-Za-z0-9]{1,16}$/;

async function actionsFetch(method, path) {
  const res = await fetch(ACTIONS_URL + path, {
    method,
    headers: { 'x-actions-token': ACTIONS_TOKEN },
    signal: AbortSignal.timeout(30000),
  });
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    data = null;
  }
  return { httpStatus: res.status, data, text };
}

async function inspect(name) {
  try {
    const r = await actionsFetch('GET', `/inspect/${encodeURIComponent(name)}`);
    return r.httpStatus === 200 ? r.data : null;
  } catch {
    return null;
  }
}

function tcpCheck(host, port, timeout = 1500) {
  return new Promise((resolve) => {
    const socket = net.connect({ host, port });
    const done = (ok) => { socket.destroy(); resolve(ok); };
    socket.setTimeout(timeout);
    socket.once('connect', () => done(true));
    socket.once('timeout', () => done(false));
    socket.once('error', () => done(false));
  });
}

async function serviceStatus() {
  const out = [];
  for (const [name, cfg] of Object.entries(CONTAINERS)) {
    const info = await inspect(name);
    const svc = {
      name,
      label: cfg.label,
      running: false,
      status: 'ausente',
      health: null,
      startedAt: null,
      host: name,
      ports: [],
    };
    if (info) {
      svc.running = info.State.Running;
      svc.status = info.State.Status;
      svc.health = info.State.Health ? info.State.Health.Status : null;
      svc.startedAt = info.State.StartedAt;
      const nets = info.NetworkSettings ? info.NetworkSettings.Networks : {};
      const ntw = nets.ntw || Object.values(nets)[0];
      if (ntw && ntw.IPAddress) svc.host = ntw.IPAddress;
    }
    svc.ports = await Promise.all(
      cfg.ports.map(async (p) => ({ port: p, up: svc.running && await tcpCheck(svc.host, p) }))
    );
    out.push(svc);
  }
  return out;
}

function digest(value) {
  return crypto.createHash('sha256').update(String(value)).digest();
}

function sameSecret(a, b) {
  return crypto.timingSafeEqual(digest(a), digest(b));
}

function parseCookies(req) {
  const out = {};
  for (const part of String(req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function sessionOf(req) {
  const sid = parseCookies(req).mw_session;
  if (!sid) return null;
  const session = SESSIONS.get(sid);
  if (!session) return null;
  if (session.expires < Date.now()) {
    SESSIONS.delete(sid);
    return null;
  }
  return session;
}

function clientIp(req) {
  return req.socket.remoteAddress || '?';
}

function loginAllowed(ip) {
  const record = ATTEMPTS.get(ip);
  if (!record) return true;
  if (Date.now() > record.reset) {
    ATTEMPTS.delete(ip);
    return true;
  }
  return record.count < MAX_ATTEMPTS;
}

function loginFailed(ip) {
  const record = ATTEMPTS.get(ip);
  if (!record || Date.now() > record.reset) {
    ATTEMPTS.set(ip, { count: 1, reset: Date.now() + ATTEMPT_WINDOW });
  } else {
    record.count += 1;
  }
}

setInterval(() => {
  const now = Date.now();
  for (const [sid, session] of SESSIONS) {
    if (session.expires < now) SESSIONS.delete(sid);
  }
}, 60 * 1000).unref();

function json(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 10000) {
        req.destroy();
        reject(new Error('payload grande'));
      }
    });
    req.on('end', () => {
      if (!data) return resolve({});
      try {
        resolve(JSON.parse(data));
      } catch {
        reject(new Error('JSON invalido'));
      }
    });
    req.on('error', reject);
  });
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
};

function serveStatic(res, pathname) {
  const file = pathname === '/' ? 'index.html' : pathname.slice(1);
  const full = path.join(PUBLIC, file);
  if (!full.startsWith(PUBLIC + path.sep) || !fs.existsSync(full) || !fs.statSync(full).isFile()) {
    res.writeHead(404).end('not found');
    return;
  }
  res.writeHead(200, {
    'Content-Type': MIME[path.extname(full)] || 'application/octet-stream',
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
  });
  fs.createReadStream(full).pipe(res);
}

async function sql(query) {
  try {
    const [rows] = await dbPool.query({ sql: query, rowsAsArray: true });
    if (!Array.isArray(rows) || rows.length === 0 || !Array.isArray(rows[0])) return '';
    return rows
      .map((row) => row.map((v) => (v === null ? 'NULL' : String(v))).join('\t'))
      .join('\n') + '\n';
  } catch (err) {
    throw new Error(String((err && err.message) || err));
  }
}

const sqlQuote = (value) => String(value).replace(/[\\']/g, (m) => '\\' + m);

async function listAccounts(search) {
  let where = '';
  if (search) {
    const safe = sqlQuote(String(search).slice(0, 32));
    where = ` WHERE login LIKE '%${safe}%'`;
  }
  const out = await sql(
    'SELECT login, accessLevel, COALESCE(lastIP, \'\'), lastactive, created_time FROM accounts' +
    where + ' ORDER BY created_time DESC LIMIT 200'
  );
  return out.split('\n').filter(Boolean).map((line) => {
    const [login, accessLevel, lastIP, lastactive, created] = line.split('\t');
    return {
      login,
      accessLevel: Number(accessLevel),
      lastIP: lastIP || null,
      lastactive: Number(lastactive) || 0,
      created: created || null,
    };
  });
}

async function accountExists(login) {
  const out = await sql(`SELECT login FROM accounts WHERE login='${sqlQuote(login)}'`);
  return out.trim() !== '';
}

async function createAccount(body) {
  const login = String(body.login || '');
  const password = String(body.password || '');
  const accessLevel = Number(body.accessLevel || 0);
  if (!LOGIN_RE.test(login)) throw new Error('login: 4 a 16 caracteres alfanumericos');
  if (password.length < 4 || password.length > 32) throw new Error('senha: 4 a 32 caracteres');
  if (!Number.isInteger(accessLevel) || accessLevel < -1 || accessLevel > 100) {
    throw new Error('accessLevel: -1 a 100');
  }
  if (await accountExists(login)) {
    const e = new Error('conta ja existe');
    e.status = 409;
    throw e;
  }
  const hash = crypto.createHash('sha1').update(password).digest('base64');
  await sql(
    `INSERT INTO accounts (login, password, accessLevel) ` +
    `VALUES ('${sqlQuote(login)}', '${hash}', ${accessLevel})`
  );
  return { login, accessLevel };
}

async function updateAccount(login, body) {
  if (!LOGIN_RE.test(login)) throw new Error('login invalido');
  if (!(await accountExists(login))) {
    const e = new Error('conta nao encontrada');
    e.status = 404;
    throw e;
  }
  const sets = [];
  let level;
  let newLogin;
  if (body.login !== undefined) {
    newLogin = String(body.login);
    if (!LOGIN_RE.test(newLogin)) throw new Error('novo login: 4 a 16 caracteres alfanumericos');
    if (newLogin.toLowerCase() !== login.toLowerCase() && (await accountExists(newLogin))) {
      const e = new Error('login ja existe');
      e.status = 409;
      throw e;
    }
  }
  if (body.accessLevel !== undefined) {
    level = Number(body.accessLevel);
    if (!Number.isInteger(level) || level < -1 || level > 100) {
      throw new Error('accessLevel: -1 a 100');
    }
    sets.push(`accessLevel=${level}`);
  }
  if (body.password !== undefined) {
    const password = String(body.password);
    if (password.length < 4 || password.length > 32) throw new Error('senha: 4 a 32 caracteres');
    const hash = crypto.createHash('sha1').update(password).digest('base64');
    sets.push(`password='${hash}'`);
  }
  if (newLogin !== undefined && newLogin.toLowerCase() !== login.toLowerCase()) {
    // characters.account_name referencia o login: renomear as duas tabelas juntas.
    await sql(
      `UPDATE accounts SET login='${sqlQuote(newLogin)}' WHERE login='${sqlQuote(login)}';` +
      `UPDATE characters SET account_name='${sqlQuote(newLogin)}' WHERE account_name='${sqlQuote(login)}'`
    );
  }
  const target = newLogin !== undefined ? newLogin : login;
  if (sets.length) {
    await sql(`UPDATE accounts SET ${sets.join(', ')} WHERE login='${sqlQuote(target)}'`);
  }
  if (level !== undefined) {
    // O GameServer le o nivel do personagem (characters.accesslevel), nao da conta.
    await sql(`UPDATE characters SET accesslevel=${level} WHERE account_name='${sqlQuote(target)}'`);
  }
  return { login: target };
}

async function listChars(login) {
  if (!LOGIN_RE.test(login)) throw new Error('login invalido');
  const out = await sql(
    'SELECT charId, char_name, level, accesslevel, online FROM characters ' +
    `WHERE account_name='${sqlQuote(login)}' ORDER BY createDate`
  );
  return out.split('\n').filter(Boolean).map((line) => {
    const [charId, name, level, accessLevel, online] = line.split('\t');
    return {
      charId: Number(charId),
      name,
      level: Number(level),
      accessLevel: Number(accessLevel),
      online: online === '1',
    };
  });
}

// Valores de `tolevel` extraidos de servidorl2/game/data/stats/experience.xml (maxLevel=80).
const LEVEL_EXP = [
  0,
  0, 68, 363, 1168, 2884, 6038, 11287, 19423, 31378, 48229,
  71201, 101676, 141192, 191452, 254327, 331864, 426284, 539995, 675590, 835854,
  1023775, 1242536, 1495531, 1786365, 2118860, 2497059, 2925229, 3407873, 3949727, 4555766,
  5231213, 5981539, 6812472, 7729999, 8740372, 9850111, 11066012, 12395149, 13844879, 15422851,
  17137002, 18995573, 21007103, 23180442, 25524751, 28049509, 30764519, 33679907, 36806133, 40153995,
  45524865, 51262204, 57383682, 63907585, 70852742, 80700339, 91162131, 102265326, 114038008, 126509030,
  146307211, 167243291, 189363788, 212716741, 237351413, 271973532, 308441375, 346825235, 387197529, 429632402,
  474205751, 532692055, 606319094, 696376867, 804219972, 931275828, 1151275834, 1511275834, 2099275834, 4200000000,
];

async function updateChar(charId, body) {
  const id = Number(charId);
  if (!Number.isInteger(id) || id <= 0) throw new Error('charId invalido');

  const hasName = body.name !== undefined;
  const hasLevel = body.level !== undefined;
  if (!hasName && !hasLevel) throw new Error('nada para alterar');

  let name;
  if (hasName) {
    name = String(body.name || '');
    if (!CHAR_NAME_RE.test(name)) throw new Error('nome: 1 a 16 caracteres, apenas letras e numeros');
  }

  let level;
  if (hasLevel) {
    level = Number(body.level);
    if (!Number.isInteger(level) || level < 1 || level >= LEVEL_EXP.length) {
      throw new Error(`nivel: inteiro de 1 a ${LEVEL_EXP.length - 1}`);
    }
  }

  const current = (await sql(`SELECT char_name, level, online FROM characters WHERE charId=${id}`)).trim();
  if (!current) {
    const e = new Error('personagem nao encontrado');
    e.status = 404;
    throw e;
  }

  const [currentName, currentLevel, online] = current.split('\t');

  const sets = [];
  if (hasName) {
    const dup = Number(
      (await sql(`SELECT COUNT(*) FROM characters WHERE char_name='${sqlQuote(name)}' AND charId<>${id}`)).trim()
    );
    if (dup > 0) {
      const e = new Error('nome ja existe');
      e.status = 409;
      throw e;
    }
    sets.push(`char_name='${sqlQuote(name)}'`);
  }

  if (hasLevel) {
    sets.push(`level=${level}`, `exp=${LEVEL_EXP[level]}`);
  }

  let kicked = false;
  if (online === '1') {
    await kickChar(id);
    kicked = true;
    // Aguarda o GameServer concluir o salvamento e marcar online=0 antes do UPDATE.
    let offline = false;
    for (let i = 0; i < 20; i++) {
      const status = (await sql(`SELECT online FROM characters WHERE charId=${id}`)).trim();
      if (status === '0') {
        offline = true;
        break;
      }
      await new Promise((r) => setTimeout(r, 150));
    }
    if (!offline) {
      const e = new Error('personagem desconectado, mas ainda salvando; tente novamente');
      e.status = 409;
      throw e;
    }
  }

  await sql(`UPDATE characters SET ${sets.join(', ')} WHERE charId=${id}`);
  return {
    charId: id,
    name: hasName ? name : currentName,
    level: hasLevel ? level : Number(currentLevel),
    kicked,
  };
}

async function kickChar(charId) {
  const id = Number(charId);
  if (!Number.isInteger(id) || id <= 0) throw new Error('charId invalido');
  if (!GAME_API_TOKEN) {
    const e = new Error('MANAGER_API_TOKEN nao configurado');
    e.status = 503;
    throw e;
  }

  let res;
  try {
    res = await fetch(`${GAME_API_URL}/api/chars/kick`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Api-Token': GAME_API_TOKEN,
      },
      body: JSON.stringify({ charId: id }),
      signal: AbortSignal.timeout(6000),
    });
  } catch {
    const e = new Error('GameServer indisponivel para desconectar personagem');
    e.status = 502;
    throw e;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const e = new Error(data.error || `falha no GameServer (${res.status})`);
    e.status = res.status;
    throw e;
  }
  return { charId: id, name: data.name || '' };
}

async function deleteAccount(login, currentUser) {
  if (!LOGIN_RE.test(login)) throw new Error('login invalido');
  if (login.toLowerCase() === currentUser.toLowerCase()) {
    const e = new Error('nao pode remover a propria conta');
    e.status = 403;
    throw e;
  }
  if (!(await accountExists(login))) {
    const e = new Error('conta nao encontrada');
    e.status = 404;
    throw e;
  }
  const chars = Number(
    (await sql(`SELECT COUNT(*) FROM characters WHERE account_name='${sqlQuote(login)}'`)).trim()
  );
  if (chars > 0) {
    const e = new Error(`conta possui ${chars} personagem(ns); remova-os antes`);
    e.status = 409;
    throw e;
  }
  await sql(`DELETE FROM accounts WHERE login='${sqlQuote(login)}'`);
  return { login };
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    const { pathname } = url;

    if (!pathname.startsWith('/api/')) {
      serveStatic(res, pathname);
      return;
    }

    if (req.method === 'POST' && pathname === '/api/login') {
      const ip = clientIp(req);
      if (!loginAllowed(ip)) {
        return json(res, 429, { error: 'muitas tentativas; aguarde 5 minutos' });
      }
      const body = await readBody(req);
      if (!sameSecret(body.user || '', USER) || !sameSecret(body.password || '', PASSWORD)) {
        loginFailed(ip);
        console.log(new Date().toISOString(), 'login falhou', ip);
        return json(res, 401, { error: 'usuario ou senha invalidos' });
      }
      ATTEMPTS.delete(ip);
      const sid = crypto.randomBytes(32).toString('hex');
      SESSIONS.set(sid, { user: USER, expires: Date.now() + SESSION_TTL });
      res.setHeader(
        'Set-Cookie',
        `mw_session=${sid}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_TTL / 1000}`
      );
      console.log(new Date().toISOString(), 'login ok', USER, ip);
      return json(res, 200, { user: USER });
    }

    if (req.method === 'POST' && pathname === '/api/logout') {
      const sid = parseCookies(req).mw_session;
      if (sid) SESSIONS.delete(sid);
      res.setHeader('Set-Cookie', 'mw_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');
      return json(res, 200, { ok: true });
    }

    const session = sessionOf(req);
    if (!session) {
      json(res, 401, { error: 'nao autorizado' });
      return;
    }

    if (req.method === 'GET' && pathname === '/api/session') {
      json(res, 200, { user: session.user, expires: session.expires });
      return;
    }

    if (req.method === 'GET' && pathname === '/api/status') {
      json(res, 200, { services: await serviceStatus(), now: Date.now() });
      return;
    }

    if (req.method === 'GET' && pathname.startsWith('/api/logs/')) {
      const name = pathname.split('/')[3];
      if (!CONTAINERS[name]) return json(res, 404, { error: 'container invalido' });
      const lines = Math.min(2000, Math.max(50, Number(url.searchParams.get('lines')) || 200));
      let logs = '';
      try {
        const r = await actionsFetch('GET', `/logs/${encodeURIComponent(name)}?lines=${lines}`);
        if (r.httpStatus === 200 && r.data) logs = String(r.data.logs || '');
      } catch {
        logs = '';
      }
      const actions = ACTION_HISTORY.filter((entry) => entry.name === name).slice(-50);
      json(res, 200, { name, logs, actions });
      return;
    }

    if (req.method === 'POST' && pathname.startsWith('/api/containers/')) {
      const [, , , name, action] = pathname.split('/');
      if (!CONTAINERS[name]) return json(res, 404, { error: 'container invalido' });
      if (!ACTIONS.has(action)) return json(res, 400, { error: 'acao invalida' });
      let r;
      try {
        r = await actionsFetch('POST', `/containers/${encodeURIComponent(name)}/${action}`);
      } catch (err) {
        const error = String((err && err.message) || err);
        rememberAction(name, action, session.user, false, error);
        return json(res, 500, { error });
      }
      const ok = r.httpStatus === 200 && r.data && r.data.code === 0;
      if (!ok) {
        const error = (r.data && (r.data.stderr || r.data.error)) || r.text || 'falhou';
        rememberAction(name, action, session.user, false, error);
        return json(res, 500, { error });
      }
      rememberAction(name, action, session.user, true);
      console.log(new Date().toISOString(), 'container', name, action, session.user);
      json(res, 200, { ok: true });
      return;
    }

    if (req.method === 'GET' && pathname === '/api/accounts') {
      const accounts = await listAccounts((url.searchParams.get('q') || '').trim());
      json(res, 200, { accounts });
      return;
    }

    if (req.method === 'GET' && /^\/api\/accounts\/[^/]+\/chars$/.test(pathname)) {
      const login = decodeURIComponent(pathname.split('/')[3] || '');
      const chars = await listChars(login);
      json(res, 200, { chars });
      return;
    }

    if (req.method === 'POST' && /^\/api\/chars\/[^/]+\/kick$/.test(pathname)) {
      const charId = decodeURIComponent(pathname.split('/')[3] || '');
      const char = await kickChar(charId);
      console.log(new Date().toISOString(), 'char kick', char.charId, char.name, session.user);
      json(res, 200, { char });
      return;
    }

    if (req.method === 'PATCH' && pathname.startsWith('/api/chars/')) {
      const charId = decodeURIComponent(pathname.split('/')[3] || '');
      const char = await updateChar(charId, await readBody(req));
      console.log(new Date().toISOString(), 'char update', char.charId, char.name, `lvl=${char.level}`, session.user);
      json(res, 200, { char });
      return;
    }

    if (req.method === 'POST' && pathname === '/api/accounts') {
      const account = await createAccount(await readBody(req));
      console.log(new Date().toISOString(), 'account create', account.login);
      json(res, 201, { account });
      return;
    }

    if (req.method === 'PATCH' && pathname.startsWith('/api/accounts/')) {
      const login = decodeURIComponent(pathname.split('/')[3] || '');
      const account = await updateAccount(login, await readBody(req));
      console.log(new Date().toISOString(), 'account update', login);
      json(res, 200, { account });
      return;
    }

    if (req.method === 'DELETE' && pathname.startsWith('/api/accounts/')) {
      const login = decodeURIComponent(pathname.split('/')[3] || '');
      const account = await deleteAccount(login, session.user);
      console.log(new Date().toISOString(), 'account delete', login, session.user);
      json(res, 200, { account });
      return;
    }

    json(res, 404, { error: 'rota nao encontrada' });
  } catch (err) {
    json(res, err.status || 400, { error: err.message || 'erro' });
  }
});

server.listen(PORT, () => {
  console.log('manager-web ouvindo em :' + PORT);
});
