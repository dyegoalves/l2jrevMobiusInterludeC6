'use strict';

import { confirmDialog, promptDialog, formDialog } from './dialog.js';

const $ = (selector, root = document) => root.querySelector(selector);

const els = {
  login: $('#login'),
  loginForm: $('#loginForm'),
  loginUser: $('#loginUser'),
  loginPassword: $('#loginPassword'),
  app: $('#app'),
  logout: $('#logout'),
  conn: $('#conn'),
  services: $('#services'),
  logService: $('#logService'),
  logAuto: $('#logAuto'),
  logRefresh: $('#logRefresh'),
  logs: $('#logs'),
  search: $('#search'),
  searchBtn: $('#searchBtn'),
  newAccountBtn: $('#newAccountBtn'),
  accounts: $('#accounts'),
  toast: $('#toast'),
  pageTitle: $('#pageTitle'),
  globalSearch: $('#globalSearch'),
  userName: $('#userName'),
  avatar: $('#avatar'),
  actionNote: $('#actionNote'),
};

els.nav = document.querySelectorAll('.nav');
els.views = {
  server: $('#view-server'),
  accounts: $('#view-accounts'),
};
const VIEW_KEY = 'l2manager-web.view';
const LOG_KEY = 'l2manager-web.log';
const VIEW_NAMES = ['server', 'accounts'];
let activeView = 'server';

let statusTimer = null;
let logTimer = null;
let toastTimer = null;
let noteTimer = null;
let currentUser = 'admin';

const ACCESS_LEVELS = [
  { value: '-1', label: '-1 · Banned — sem acesso ao servidor', group: 'Bloqueio' },
  { value: '0', label: '0 · User — jogador comum', group: 'Jogador' },
  { value: '10', label: '10 · Chat Moderator — modera o chat', group: 'Moderacao' },
  { value: '20', label: '20 · Test GM — GM de testes', group: 'GM' },
  { value: '30', label: '30 · General GM — GM geral', group: 'GM' },
  { value: '40', label: '40 · Support GM — suporte ao jogador', group: 'GM' },
  { value: '50', label: '50 · Event GM — eventos', group: 'GM' },
  { value: '60', label: '60 · Head GM — responsavel pelos GMs', group: 'GM' },
  { value: '70', label: '70 · Admin — administrador (GM)', group: 'Administracao' },
  { value: '100', label: '100 · Master — acesso total (GM)', group: 'Administracao' },
];

function showActionNote(message, isError = false) {
  els.actionNote.textContent = message;
  els.actionNote.classList.toggle('error', isError);
  els.actionNote.hidden = false;
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => { els.actionNote.hidden = true; }, 10000);
}

function toast(message, isError = false) {
  els.toast.textContent = message;
  els.toast.classList.toggle('error', isError);
  els.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { els.toast.hidden = true; }, 5000);
}

async function api(path, options = {}) {
  const res = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({ error: 'resposta invalida' }));
  if (res.status === 401) {
    showLogin();
    throw new Error('sessao expirada');
  }
  if (!res.ok) throw new Error(data.error || 'erro');
  return data;
}

function showLogin() {
  els.login.hidden = false;
  els.app.hidden = true;
  els.logout.hidden = true;
  els.conn.textContent = 'offline';
  els.conn.className = 'status';
  clearInterval(statusTimer);
  clearInterval(logTimer);
}

async function logout() {
  try {
    await fetch('/api/logout', { method: 'POST' });
  } catch {
    /* ignora */
  }
  showLogin();
}

async function start() {
  let session;
  try {
    session = await api('/api/session');
  } catch {
    return;
  }
  try {
    await refreshStatus();
  } catch {
    return;
  }
  els.login.hidden = true;
  els.app.hidden = false;
  els.logout.hidden = false;
  els.conn.textContent = 'online';
  els.conn.className = 'status ok';
  els.userName.textContent = session.user;
  els.avatar.textContent = session.user.slice(0, 2).toUpperCase();
  currentUser = session.user;
  clearInterval(statusTimer);
  statusTimer = setInterval(() => refreshStatus().catch(() => {}), 5000);
  const saved = localStorage.getItem(VIEW_KEY);
  showView(VIEW_NAMES.includes(saved) ? saved : 'server');
}

function showView(name) {
  if (!VIEW_NAMES.includes(name)) name = 'server';
  activeView = name;
  localStorage.setItem(VIEW_KEY, name);
  for (const [key, view] of Object.entries(els.views)) {
    view.hidden = key !== name;
  }
  for (const btn of els.nav) {
    btn.classList.toggle('active', btn.dataset.view === name);
  }
  els.pageTitle.textContent = name === 'accounts' ? 'Contas' : 'Servidor';
  if (name === 'server') refreshLogs().catch((e) => toast(e.message, true));
  if (name === 'accounts') refreshAccounts().catch((e) => toast(e.message, true));
}

function statusBadge(service) {
  if (!service.running) return ['parado', 'bad'];
  if (service.health === 'unhealthy') return ['unhealthy', 'warn'];
  if (service.health) return [service.health, 'ok'];
  return ['rodando', 'ok'];
}

const SERVICE_ICONS = {
  servidorl2:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/></svg>',
  db:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/></svg>',
};

function renderServices(services) {
  els.services.replaceChildren();
  els.logService.replaceChildren();

  for (const service of services) {
    const card = document.createElement('article');
    card.className = 'card';

    const head = document.createElement('div');
    head.className = 'service-head';
    const titleWrap = document.createElement('div');
    titleWrap.className = 'service-title';
    const icon = document.createElement('span');
    icon.className = 'svc-icon';
    icon.innerHTML = SERVICE_ICONS[service.name] || '';
    const title = document.createElement('h2');
    title.textContent = service.label;
    titleWrap.append(icon, title);
    const badge = document.createElement('span');
    const [text, tone] = statusBadge(service);
    badge.className = `badge ${tone}`;
    badge.textContent = text;
    head.append(titleWrap, badge);

    const meta = document.createElement('p');
    meta.className = 'service-meta';
    const since = service.startedAt ? new Date(service.startedAt).toLocaleString() : '-';
    meta.textContent = `${service.name} · ${service.status} · desde ${since}`;

    const ports = document.createElement('div');
    ports.className = 'ports';
    for (const port of service.ports) {
      const el = document.createElement('span');
      el.className = `port${port.up ? ' up' : ''}`;
      const dot = document.createElement('span');
      dot.className = 'dot';
      el.append(dot, document.createTextNode(`:${port.port}`));
      ports.append(el);
    }

    const actions = document.createElement('div');
    actions.className = 'row wrap';
    const buttons = [
      ['start', 'Iniciar', ''],
      ['stop', 'Parar', 'danger'],
      ['restart', 'Reiniciar', 'ghost'],
    ];
    for (const [action, label, style] of buttons) {
      const btn = document.createElement('button');
      if (style) btn.className = style;
      btn.textContent = label;
      btn.disabled = action === 'start' ? service.running : !service.running;
      btn.addEventListener('click', () => containerAction(service.name, action, btn));
      actions.append(btn);
    }

    const logsBtn = document.createElement('button');
    logsBtn.className = 'ghost';
    logsBtn.textContent = 'Logs';
    logsBtn.addEventListener('click', () => openLogs(service.name));
    actions.append(logsBtn);

    card.append(head, meta, ports, actions);
    els.services.append(card);

    const option = document.createElement('option');
    option.value = service.name;
    option.textContent = service.label;
    els.logService.append(option);
  }

  if (!els.logService.value) els.logService.value = 'servidorl2';
  const savedLog = localStorage.getItem(LOG_KEY);
  if (savedLog && [...els.logService.options].some((option) => option.value === savedLog)) {
    els.logService.value = savedLog;
  }
}

async function containerAction(name, action, button) {
  if (action !== 'start') {
    const ok = await confirmDialog({
      title: action === 'stop' ? 'Parar servidor' : 'Reiniciar servidor',
      message: `Confirma ${action === 'stop' ? 'parar' : 'reiniciar'} ${name}? Jogadores online serao desconectados.`,
      confirmText: action === 'stop' ? 'Parar' : 'Reiniciar',
      danger: action === 'stop',
    });
    if (!ok) return;
  }

  const card = button.closest('.card');
  if (card && (action === 'restart' || action === 'stop')) {
    for (const port of card.querySelectorAll('.port')) port.classList.remove('up');
    const badge = card.querySelector('.badge');
    if (badge) {
      badge.className = 'badge warn';
      badge.textContent = action === 'stop' ? 'parando' : 'reiniciando';
    }
    for (const btn of card.querySelectorAll('button')) btn.disabled = true;
  }
  try {
    await api(`/api/containers/${name}/${action}`, { method: 'POST' });
    showActionNote(`${currentUser}: ${action} ${name} ok · ${new Date().toLocaleTimeString()}`);
    await refreshStatus();
    if (activeView === 'server') await refreshLogs();
  } catch (err) {
    showActionNote(`${currentUser}: ${action} ${name} falhou: ${err.message}`, true);
    await refreshStatus().catch(() => {});
  }
}

function openLogs(name) {
  els.logService.value = name;
  localStorage.setItem(LOG_KEY, name);
  refreshLogs().catch((e) => toast(e.message, true));
  $('#view-server .logs-block').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function refreshStatus() {
  const data = await api('/api/status');
  renderServices(data.services);
}

async function refreshLogs() {
  const name = els.logService.value;
  if (!name) return;
  const data = await api(`/api/logs/${name}?lines=200`);
  const atBottom = els.logs.scrollTop + els.logs.clientHeight >= els.logs.scrollHeight - 20;
  els.logs.textContent = data.logs;
  if (atBottom) els.logs.scrollTop = els.logs.scrollHeight;
}

function renderAccounts(accounts) {
  els.accounts.replaceChildren();
  if (!accounts.length) {
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.colSpan = 6;
    cell.textContent = 'nenhuma conta';
    row.append(cell);
    els.accounts.append(row);
    return;
  }

  for (const account of accounts) {
    const row = document.createElement('tr');
    const cells = [
      account.login,
      String(account.accessLevel),
      account.lastIP || '-',
      account.lastactive ? new Date(account.lastactive).toLocaleString() : '-',
      account.created || '-',
    ];
    for (const value of cells) {
      const cell = document.createElement('td');
      cell.textContent = value;
      row.append(cell);
    }

    const actions = document.createElement('td');
    actions.className = 'actions';
    const pass = document.createElement('button');
    pass.className = 'ghost';
    pass.textContent = 'Senha';
    pass.addEventListener('click', () => resetPassword(account.login));
    const access = document.createElement('button');
    access.className = 'ghost';
    access.textContent = 'Access';
    access.addEventListener('click', () => setAccess(account));
    actions.append(pass, access);

    if (account.login.toLowerCase() !== currentUser.toLowerCase()) {
      const remove = document.createElement('button');
      remove.className = 'danger';
      remove.textContent = 'Remover';
      remove.addEventListener('click', () => removeAccount(account.login));
      actions.append(remove);
    }
    row.append(actions);
    els.accounts.append(row);
  }
}

async function refreshAccounts() {
  const query = els.search.value.trim();
  const data = await api(`/api/accounts${query ? `?q=${encodeURIComponent(query)}` : ''}`);
  renderAccounts(data.accounts);
}

async function resetPassword(login) {
  const password = await promptDialog({
    title: `Nova senha de ${login}`,
    message: 'Entre 4 e 32 caracteres.',
    confirmText: 'Salvar',
    field: { label: 'Senha', type: 'password', placeholder: 'nova senha', required: true },
  });
  if (password === null) return;
  try {
    await api(`/api/accounts/${encodeURIComponent(login)}`, {
      method: 'PATCH',
      body: JSON.stringify({ password }),
    });
    toast(`senha de ${login} atualizada`);
  } catch (err) {
    toast(err.message, true);
  }
}

async function removeAccount(login) {
  const ok = await confirmDialog({
    title: 'Remover conta',
    message: `Remover a conta "${login}"? Essa acao nao pode ser desfeita.`,
    confirmText: 'Remover',
    danger: true,
  });
  if (!ok) return;
  try {
    await api(`/api/accounts/${encodeURIComponent(login)}`, { method: 'DELETE' });
    toast(`conta ${login} removida`);
    await refreshAccounts();
  } catch (err) {
    toast(err.message, true);
  }
}

async function setAccess(account) {
  const value = await promptDialog({
    title: `Access level de ${account.login}`,
    message: 'Valor entre -1 e 100.',
    confirmText: 'Salvar',
    closeOnBackdrop: false,
    field: {
      label: 'Access level',
      type: 'select',
      value: String(account.accessLevel),
      options: ACCESS_LEVELS,
    },
  });
  if (value === null) return;
  try {
    await api(`/api/accounts/${encodeURIComponent(account.login)}`, {
      method: 'PATCH',
      body: JSON.stringify({ accessLevel: Number(value) }),
    });
    toast(`access de ${account.login} atualizado`);
    await refreshAccounts();
  } catch (err) {
    toast(err.message, true);
  }
}

els.loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  try {
    await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user: els.loginUser.value.trim(),
        password: els.loginPassword.value,
      }),
    }).then(async (res) => {
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'falha no login');
      }
    });
    els.loginPassword.value = '';
    await start();
    toast('conectado');
  } catch (err) {
    toast(err.message, true);
  }
});

els.logout.addEventListener('click', logout);
els.logService.addEventListener('change', () => {
  localStorage.setItem(LOG_KEY, els.logService.value);
  refreshLogs().catch((e) => toast(e.message, true));
});
els.logRefresh.addEventListener('click', () => refreshLogs().catch((e) => toast(e.message, true)));
els.logAuto.addEventListener('change', () => {
  clearInterval(logTimer);
  if (els.logAuto.checked) {
    logTimer = setInterval(() => {
      if (!els.views.server.hidden) refreshLogs().catch(() => {});
    }, 3000);
  }
});

for (const btn of els.nav) {
  btn.addEventListener('click', () => showView(btn.dataset.view));
}

els.globalSearch.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter') return;
  els.search.value = els.globalSearch.value.trim();
  showView('accounts');
});

els.searchBtn.addEventListener('click', () => refreshAccounts().catch((e) => toast(e.message, true)));
els.search.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') refreshAccounts().catch((e) => toast(e.message, true));
});

els.newAccountBtn.addEventListener('click', async () => {
  const data = await formDialog({
    title: 'Nova conta',
    message: 'Crie uma conta de jogo.',
    confirmText: 'Criar',
    fields: [
      { name: 'login', label: 'Login', placeholder: '4 a 16 caracteres', maxLength: 16 },
      { name: 'password', label: 'Senha', type: 'password', placeholder: '4 a 32 caracteres', maxLength: 32 },
      { name: 'accessLevel', label: 'Access level', type: 'select', value: '0', options: ACCESS_LEVELS },
    ],
  });
  if (!data) return;
  try {
    await api('/api/accounts', {
      method: 'POST',
      body: JSON.stringify({
        login: data.login,
        password: data.password,
        accessLevel: Number(data.accessLevel || 0),
      }),
    });
    toast(`conta ${data.login} criada`);
    await refreshAccounts();
  } catch (err) {
    toast(err.message, true);
  }
});

start();
