'use strict';

// Proxy HTTP minimo para o socket do Docker, com allowlist exata de rotas.
// Usado apenas pelo docker-actions (rede interna dockersock). Nao expoe a API
// completa: qualquer metodo/rota/container fora da lista recebe 403.
// Aceita o container pelo nome fixo ou pelo ID real (o Docker CLI resolve o
// nome para ID antes de logs/acoes); IDs sao validados contra o daemon.

const http = require('http');

const PORT = Number(process.env.DOCKER_GUARD_PORT) || 2375;
const SOCKET = process.env.DOCKER_SOCKET || '/var/run/docker.sock';
const PERMITIDOS = new Set(['l2docker-server', 'l2docker-db']);
const VERSION = '(?:\\/v[0-9]+\\.[0-9]+)?';
const PING_RE = new RegExp(`^${VERSION}\\/_ping$`);
const CONTAINER_RE = new RegExp(`^${VERSION}\\/containers\\/([A-Za-z0-9_.-]+)\\/(json|logs|start|stop|restart)$`);
const QUERY_RE = /^[A-Za-z0-9_=&.%+-]*$/;
const ID_RE = /^[0-9a-f]{12,64}$/;

function interpretar(method, url) {
  if (typeof url !== 'string' || url.includes('..') || /%2f|%5c/i.test(url)) return null;
  const idx = url.indexOf('?');
  const caminho = idx >= 0 ? url.slice(0, idx) : url;
  const query = idx >= 0 ? url.slice(idx + 1) : '';
  if (query && !QUERY_RE.test(query)) return null;
  if (PING_RE.test(caminho) && (method === 'HEAD' || method === 'GET')) return { tipo: 'ping' };
  const m = caminho.match(CONTAINER_RE);
  if (!m) return null;
  const [, ref, op] = m;
  if (op === 'json' || op === 'logs') {
    if (method !== 'GET' || (op === 'json' && query)) return null;
  } else if (method !== 'POST') {
    return null;
  }
  return { tipo: 'container', ref, op };
}

function consultarId(nome) {
  return new Promise((resolve) => {
    const req = http.get(
      {
        socketPath: SOCKET,
        path: `/containers/${encodeURIComponent(nome)}/json`,
        headers: { host: 'localhost' },
      },
      (res) => {
        if (res.statusCode !== 200) {
          res.resume();
          return resolve(null);
        }
        let dados = '';
        res.setEncoding('utf8');
        res.on('data', (parte) => (dados += parte));
        res.on('end', () => {
          try {
            const info = JSON.parse(dados);
            resolve(typeof info.Id === 'string' ? info.Id : null);
          } catch {
            resolve(null);
          }
        });
      }
    );
    req.setTimeout(5000, () => req.destroy());
    req.on('error', () => resolve(null));
  });
}

let cache = { ids: new Set(), expira: 0 };

async function idsPermitidos(forcar) {
  if (!forcar && Date.now() < cache.expira) return cache.ids;
  const ids = new Set();
  for (const nome of PERMITIDOS) {
    const id = await consultarId(nome);
    if (id) ids.add(id);
  }
  cache = { ids, expira: Date.now() + 30000 };
  return ids;
}

async function refPermitida(ref) {
  if (PERMITIDOS.has(ref)) return true;
  if (!ID_RE.test(ref)) return false;
  const confere = (ids) => [...ids].some((id) => id === ref || id.startsWith(ref));
  if (confere(await idsPermitidos(false))) return true;
  return confere(await idsPermitidos(true));
}

function negar(res) {
  const corpo = JSON.stringify({ erro: 'operacao nao permitida pelo docker-guard' });
  res.writeHead(403, {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(corpo),
  });
  res.end(corpo);
}

function registrarNegado(req) {
  console.log(new Date().toISOString(), 'negado', req.method, req.url);
}

const server = http.createServer(async (req, res) => {
  try {
    const rota = interpretar(req.method, req.url);
    if (!rota || (rota.tipo === 'container' && !(await refPermitida(rota.ref)))) {
      registrarNegado(req);
      return negar(res);
    }

    const headers = { ...req.headers, host: 'localhost' };
    const upstream = http.request(
      { socketPath: SOCKET, method: req.method, path: req.url, headers },
      (resp) => {
        res.writeHead(resp.statusCode || 502, resp.headers);
        resp.pipe(res);
      }
    );
    upstream.setTimeout(120000, () => upstream.destroy(new Error('timeout no docker')));
    upstream.on('error', (err) => {
      if (res.headersSent) return res.destroy();
      const corpo = JSON.stringify({ erro: String((err && err.message) || err) });
      res.writeHead(502, {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(corpo),
      });
      res.end(corpo);
    });
    req.pipe(upstream);
  } catch (err) {
    if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ erro: String((err && err.message) || err) }));
  }
});

server.listen(PORT, '0.0.0.0', () => console.log('docker-guard ouvindo na porta', PORT));
