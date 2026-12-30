/* ===== PidorSMP — общие скрипты (простой дизайн) ===== */
'use strict';
const $  = (s, el=document) => el.querySelector(s);
const $$ = (s, el=document) => [...el.querySelectorAll(s)];
const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- бекенд ----------
   Пусто = работаем только на локальных данных (GitHub Pages).
   Укажи URL, где запущен backend/server.js, например 'https://pidorsmp-api.onrender.com'. */
const BACKEND_URL = '';
async function apiGet(path) {
  if (!BACKEND_URL) return null;
  try {
    const r = await fetch(BACKEND_URL.replace(/\/$/, '') + path, { cache: 'no-store' });
    if (!r.ok) return null;
    return await r.json();
  } catch (e) { return null; }
}
async function apiSend(method, path, body) {
  if (!BACKEND_URL) return null;
  try {
    const r = await fetch(BACKEND_URL.replace(/\/$/, '') + path, {
      method, headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    return r.ok ? await r.json() : null;
  } catch (e) { return null; }
}
// подтягиваем новости и аирдропы с бекенда, если он задан
async function syncFromBackend() {
  if (!BACKEND_URL) return;
  const news = await apiGet('/api/news');
  if (Array.isArray(news) && news.length) LS.set('news', news);
  const drops = await apiGet('/api/drops');
  if (drops && Array.isArray(drops.drops) && drops.drops.length) {
    const el = document.getElementById('dropList');
    if (el) { window.DROP_ANNOUNCE_SERVER = drops.drops; }
  }
}

/* ---------- тема (светлая/тёмная) ---------- */
(function applyThemeOnLoad() {
  const saved = localStorage.getItem('psmp_theme');
  const preferred = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  const theme = saved === 'light' || saved === 'dark' ? saved : preferred;
  document.documentElement.dataset.theme = theme;
})();
function toggleTheme() {
  const cur = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = cur;
  localStorage.setItem('psmp_theme', cur);
  updateThemeBtn(cur);
}
function updateThemeBtn(theme) {
  const btn = $('#themeBtn'); if (!btn) return;
  btn.textContent = theme === 'dark' ? '☀️' : '🌙';
  btn.title = theme === 'dark' ? 'Включить светлую тему' : 'Включить тёмную тему';
}

/* ---------- активный пункт меню ---------- */
(() => {
  const page = document.body.dataset.page;
  if (page) $$('.nav a').forEach(a => a.classList.toggle('active', a.dataset.nav === page));
})();

/* ---------- toast / copy IP ---------- */
let toastT;
function showToast(msg) {
  const t = $('#toast'); if (!t) return;
  t.textContent = msg || 'IP скопирован!';
  t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 1800);
}
function copyText(t) {
  const ta = document.createElement('textarea');
  ta.value = t; document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); } catch(e) {}
  ta.remove();
}
async function copyIp() {
  try { await navigator.clipboard.writeText('pidorSMP.aternos.me:44087'); }
  catch { copyText('pidorSMP.aternos.me:44087'); }
  showToast('IP скопирован!');
}
document.addEventListener('click', e => {
  if (e.target.closest('[data-copy-ip]')) { e.preventDefault(); copyIp(); }
});
const themeBtn = $('#themeBtn');
if (themeBtn) themeBtn.addEventListener('click', toggleTheme);
updateThemeBtn(document.documentElement.dataset.theme);

/* ---------- donk: фото + SVG-фоллбэк ---------- */
// Простой аккуратный донк-фоллбэк (если фото не загрузится)
function donkFallbackSvg(size) {
  return `<svg class="donk-fallback" viewBox="0 0 200 200" role="img" aria-label="donk" width="${size||'100%'}" height="${size||'100%'}">
    <rect width="200" height="200" rx="20" fill="var(--surface-2)"/>
    <circle cx="100" cy="78" r="34" fill="none" stroke="var(--accent)" stroke-width="4"/>
    <path d="M100 112 L100 150" stroke="var(--accent)" stroke-width="4" stroke-linecap="round"/>
    <circle cx="100" cy="166" r="12" fill="none" stroke="var(--accent)" stroke-width="4"/>
    <text x="100" y="190" text-anchor="middle" font-size="11" fill="var(--muted)" font-family="inherit">donk</text>
  </svg>`;
}
// Заменить <img data-donk-img> на фоллбэк при ошибке загрузки
function bindDonkFallbacks(root) {
  $$('[data-donk-img]', root).forEach(img => {
    img.addEventListener('error', function handler() {
      this.removeEventListener('error', handler);
      const s = this.dataset.donkImgSize;
      const holder = document.createElement('span');
      holder.className = 'donk-fallback-wrap';
      holder.innerHTML = donkFallbackSvg(s);
      this.replaceWith(holder);
    });
  });
}

/* ---------- реальный онлайн (mcsrvstat.us) ---------- */
const SERVER_STATUS_URL = 'https://api.mcsrvstat.us/3/pidorSMP.aternos.me:44087';
const DEMO_PLAYERS = [
  {name:'M0nesyXDonk', status:'в игре'},
  {name:'Nirf676767',  status:'в игре'},
  {name:'mfaker_',     status:'в игре'},
  {name:'kosctya67',   status:'афк'},
];
async function loadOnline() {
  let players = null, demo = false, serverOnline = null, offlineMsg = '';
  try {
    const r = await fetch(SERVER_STATUS_URL);
    if (r.ok) {
      const data = await r.json();
      serverOnline = !!data.online;
      if (serverOnline && Array.isArray(data.players?.list) && data.players.list.length) {
        players = data.players.list.map(p => ({ name: p.name, status: 'в игре' }));
      } else if (serverOnline) {
        players = [];
      } else {
        offlineMsg = 'Сервер сейчас оффлайн (Aternos) — показаны демо-данные';
      }
    }
  } catch (e) { offlineMsg = 'Не удалось получить статус — показаны демо-данные'; }
  if (!players) { players = DEMO_PLAYERS; demo = true; }
  if (serverOnline !== null) recordStatusPoint(serverOnline);

  const count = players.length;
  const hero = $('#onlineCountHero');
  if (hero) hero.textContent = count;
  const badge = $('#onlineBadge');
  if (badge) badge.textContent = 'Сейчас онлайн: ' + count;
  const note = $('#demoNote');
  if (note) {
    note.textContent = (demo || offlineMsg) ? (offlineMsg || 'Демо-данные') : 'Живые данные со статус-API Пидора Сервера ✓';
    note.classList.toggle('demo-note', !!(demo || offlineMsg));
  }

  const grid = $('#onlineGrid');
  if (!grid) return;
  if (!players.length) {
    grid.innerHTML = `<div class="card" style="text-align:center;color:var(--muted)">Сейчас никого нет на сервере, заходи первым!</div>`;
    return;
  }
  grid.innerHTML = players.map(p => `
    <div class="player">
      <div class="player-avatar">
        <img src="https://mc-heads.net/avatar/${encodeURIComponent(p.name)}/64" alt="${esc(p.name)}" loading="lazy"
             onerror="this.replaceWith(avatarFallback())">
      </div>
      <div style="min-width:0">
        <div class="player-name">${esc(p.name)}</div>
        <div class="player-status"><span class="dot dot-online"></span>${esc(p.status||'в игре')}</div>
      </div>
    </div>`).join('');
}
function avatarFallback() {
  const d = document.createElement('span');
  d.style.cssText = 'width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:var(--surface-2);color:var(--muted);font-weight:800;';
  d.textContent = '?';
  return d;
}

/* ---------- топы ---------- */
const TOPS = [
  { title:'Богатейшие', icon:'💰', cls:'badge-y', data:[
      {name:'M0nesyXDonk', val:'12 340 Минитов'},
      {name:'Nirf676767',  val:'8 950 Минитов'},
      {name:'mfaker_',     val:'7 620 Минитов'},
      {name:'kosctya67',   val:'4 100 Минитов'}]},
  { title:'По убийствам', icon:'⚔️', cls:'badge-r', data:[
      {name:'mfaker_',     val:'47 убийств'},
      {name:'M0nesyXDonk', val:'39 убийств'},
      {name:'kosctya67',   val:'25 убийств'},
      {name:'Nirf676767',  val:'18 убийств'}]},
  { title:'По миссиям', icon:'🎯', cls:'badge-b', data:[
      {name:'Nirf676767',  val:'7/8 миссий'},
      {name:'M0nesyXDonk', val:'5/8 миссий'},
      {name:'mfaker_',     val:'4/8 миссий'},
      {name:'kosctya67',   val:'2/8 миссий'}]},
];
function renderTops() {
  const g = $('#topsGrid'); if (!g) return;
  g.innerHTML = TOPS.map(t => `
    <div class="card">
      <h2>${t.icon} ${esc(t.title)}</h2>
      <div style="display:grid;gap:4px">
        ${t.data.map((p,i) => `
          <div class="top-row">
            <div class="top-rank">${i+1}</div>
            <div class="top-avatar"><img src="https://mc-heads.net/avatar/${encodeURIComponent(p.name)}/32" alt="" loading="lazy" onerror="this.replaceWith(avatarFallback())"></div>
            <div class="top-name">${esc(p.name)}</div>
            <div class="top-val">${esc(p.val)}</div>
          </div>`).join('')}
      </div>
    </div>`).join('');
}

/* ---------- команды ---------- */
const COMMANDS = [
  {c:'/ah', cat:'Торговля', desc:'Аукционный дом — покупка/продажа с игроками'},
  {c:'/shop', cat:'Магазины', desc:'Обычный магазин (Миниты, есть продажа)'},
  {c:'/dshop', cat:'Магазины', desc:'Донатный магазин (П-Монеты, без продажи)'},
  {c:'/balance', cat:'Экономика', desc:'Баланс Минитов'},
  {c:'/pay <ник> <сумма>', cat:'Экономика', desc:'Перевести Миниты игроку'},
  {c:'/missions', cat:'Задания', desc:'Список миссий'},
  {c:'/rewards', cat:'Задания', desc:'Получить награды за миссии'},
  {c:'/badges', cat:'Косметика', desc:'Меню значков (префикс в LuckPerms)'},
  {c:'/badge give <ник> <id>', cat:'Админ', desc:'Выдать значок (только для операторов)'},
  {c:'/sethome', cat:'Дом', desc:'Установить точку дома'},
  {c:'/home', cat:'Дом', desc:'Телепорт домой'},
  {c:'/delhome', cat:'Дом', desc:'Удалить точку дома'},
  {c:'/tpa <ник>', cat:'Телепорт', desc:'Отправить запрос на телепорт к игроку'},
  {c:'/tpahere <ник>', cat:'Телепорт', desc:'Попросить игрока телепортироваться к тебе'},
  {c:'/adrop', cat:'Ивенты', desc:'Запустить аирдроп'},
];
const CATS = ['Все', ...new Set(COMMANDS.map(x=>x.cat))];
function renderCmd() {
  const grid = $('#cmdGrid'); if (!grid) return;
  const q = (($('#cmdSearch')?.value) || '').trim().toLowerCase();
  const sel = $('[data-fil].filter.active')?.dataset.fil || 'Все';
  const list = COMMANDS.filter(x => (sel==='Все'||x.cat===sel) && (!q || (x.c+' '+x.desc).toLowerCase().includes(q)));
  grid.innerHTML = list.length ? list.map(x => `
    <div class="card cmd-card">
      <div class="cmd-name">${esc(x.c)}</div>
      <div class="cmd-desc">${esc(x.desc)}</div>
      <span class="chip" style="margin-top:8px">${esc(x.cat)}</span>
    </div>`).join('')
    : '<div class="card" style="color:var(--muted);grid-column:1/-1">Ничего не найдено.</div>';
}
function initCommands() {
  if (!$('#cmdGrid')) return;
  $('#cmdSearch').addEventListener('input', renderCmd);
  if ($('#cmdFilters')) {
    $('#cmdFilters').innerHTML = CATS.map(c => `<button data-fil="${esc(c)}" class="filter ${c==='Все'?'active':''}">${esc(c)}</button>`).join('');
    $('#cmdFilters').addEventListener('click', e => {
      const b = e.target.closest('[data-fil]'); if (!b) return;
      $$('#cmdFilters .filter').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      renderCmd();
    });
  }
  renderCmd();
}

/* ---------- табы гайдов (Команды/Правила/Новичку/FAQ) ---------- */
function initGuideTabs() {
  const tabs = $('#guideTabs'); if (!tabs) return;
  const btns = $$('[data-tab-btn]', tabs);
  const panes = $$('[data-tab-pane]');
  btns.forEach(b => b.addEventListener('click', () => {
    btns.forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    const name = b.dataset.tabBtn;
    panes.forEach(p => p.classList.toggle('hidden', p.dataset.tabPane !== name));
    // панель стала видимой — раскрываем элементы reveal внутри неё
    panes.forEach(p => {
      if (p.dataset.tabPane === name && !p.classList.contains('hidden')) {
        $$('.reveal', p).forEach(el => el.classList.add('is-in'));
      }
    });
    if (name === 'commands') renderCmd();
  }));
}

/* ---------- новости (сохраняются локально, правятся через админку) ---------- */
const DEFAULT_NEWS = [
  { id:1, date:'2026-12-29', tag:'обновление', title:'Вайп и новый сезон', text:'Готовимся к вайпу — следи за анонсами в игре и в MAX-группе. Не храни всё в одном месте.' },
  { id:2, date:'2026-12-25', tag:'ивент', title:'Аирдропы снова в деле', text:'Запущены аирдропы тиров Rampage, Pidoras и Gerkules. Лови боссбар — и беги за сундуком!' },
  { id:3, date:'2026-12-20', tag:'новое', title:'Значки /badges', text:'Добавили систему значков: символ встаёт перед ником, клан остаётся в суффиксе. Смотри в /badges.' },
  { id:4, date:'2026-12-18', tag:'новое', title:'Голосовой чат', text:'На сервере работает Simple Voice Chat — нажми V и говори. Моды ставь с Modrinth/CurseForge.' },
];
function getNews() {
  const saved = LS.get('news', null);
  const list = Array.isArray(saved) && saved.length ? saved : DEFAULT_NEWS;
  return list.slice().sort((a,b) => (b.id||0) - (a.id||0));
}
function renderNews() {
  const wrap = $('#newsList'); if (!wrap) return;
  getNews().forEach(n => {
    const el = document.createElement('div');
    el.className = 'card news-card';
    el.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <span class="chip">${esc(n.date)}</span>
        <span class="badge-pill badge-b">${esc(n.tag||'новое')}</span>
      </div>
      <h2 style="margin-top:10px">${esc(n.title)}</h2>
      <p style="margin:0;color:var(--muted)">${esc(n.text)}</p>`;
    wrap.appendChild(el);
  });
}
function renderNewsTeaser() {
  const wrap = $('#newsTeaser'); if (!wrap) return;
  const list = getNews().slice(0, 2);
  wrap.innerHTML = list.map(n => `
    <div class="card">
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
        <span class="chip">${esc(n.date)}</span>
        <span class="badge-pill badge-b">${esc(n.tag||'новое')}</span>
      </div>
      <h2 style="margin-top:10px">${esc(n.title)}</h2>
      <p style="margin:0;color:var(--muted)">${esc(n.text)}</p>
    </div>`).join('');
}

/* ---------- кланы (UltimateTeams — демо, правятся/показ в профиле) ---------- */
const CLAN_PRESETS = ['🗡 Донкары', '👑 Легион', '⚔ Nevermore', '🛡 Бастион', '🐺 Хорда', '— без клана'];
const CLANS = [
  { name:'🗡 Донкары', tag:'DK', money:48200, kills:214, missions:42, members:9, color:'#58a6ff' },
  { name:'👑 Легион',  tag:'LG', money:35900, kills:187, missions:36, members:12, color:'#f778ba' },
  { name:'⚔ Nevermore', tag:'NV', money:21400, kills:163, missions:28, members:7, color:'#7ee787' },
  { name:'🛡 Бастион', tag:'BS', money:12800, kills:91,  missions:19, members:5, color:'#d2a8ff' },
  { name:'🐺 Хорда',   tag:'HR', money:7400,  kills:64,  missions:12, members:6, color:'#ffa657' },
];
function renderClanTops() {
  const wrap = $('#clanTops'); if (!wrap) return;
  const by = (key) => [...CLANS].sort((a,b) => b[key]-a[key]);
  const card = (title, list, fmt) => `
    <div class="card">
      <h2>${title}</h2>
      <div style="display:grid;gap:4px">
        ${list.map((c,i) => `
          <div class="top-row">
            <div class="top-rank">${i+1}</div>
            <div style="width:12px;height:12px;background:${c.color};border:2px solid var(--border-dark);flex-shrink:0"></div>
            <div class="top-name">${esc(c.name)} <span style="color:var(--muted)">[${esc(c.tag)}]</span></div>
            <div class="top-val">${fmt(c)}</div>
          </div>`).join('')}
      </div>
    </div>`;
  wrap.innerHTML = card('💰 Кланы по деньгам', by('money'), c => c.money.toLocaleString('ru-RU')+' Минитов')
    + card('⚔️ Кланы по убийствам', by('kills'), c => c.kills+' убийств')
    + card('🎯 Кланы по миссиям', by('missions'), c => c.missions+' миссий');
}

/* ---------- галерея скинов (полные скины mc-heads) ---------- */
const SKIN_PLAYERS = ['mfaker_','Nirf676767','M0nesyXDonk','kosctya67','Notch','donk','Gerkules','Rampage'];
function renderSkins() {
  const wrap = $('#skinsList'); if (!wrap) return;
  const players = SKIN_PLAYERS.slice();
  // тасуем
  for (let i = players.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [players[i], players[j]] = [players[j], players[i]];
  }
  wrap.innerHTML = players.map(p => `
    <div class="player" style="flex-direction:column;text-align:center;padding:12px">
      <div style="height:120px;overflow:hidden;display:flex;align-items:flex-end">
        <img src="https://mc-heads.net/body/${encodeURIComponent(p)}/right" alt="скин ${esc(p)}"
             loading="lazy" style="height:120px;margin:0 auto" onerror="this.parentElement.innerHTML='&lt;div class=&quot;hint&quot;&gt;?&lt;/div&gt;'">
      </div>
      <div class="player-name" style="margin-top:8px">${esc(p)}</div>
    </div>`).join('');
}

/* ---------- статус сервера: часы онлайн + график активности ---------- */
function seedStatusHistory() {
  const days = ['2026-12-23','2026-12-24','2026-12-25','2026-12-26','2026-12-27','2026-12-28','2026-12-29'];
  const mins = [320, 245, 410, 155, 490, 380, 265];
  const hist = {};
  days.forEach((d,i) => { hist[d] = mins[i]; });
  LS.set('statusHist', hist);
  return hist;
}
function recordStatusPoint(online) {
  const now = new Date();
  const key = now.toISOString().slice(0,10);
  let hist = LS.get('statusHist', null) || seedStatusHistory();
  if (!hist[key]) hist[key] = 0;
  if (online) hist[key] = Math.min(24*60, (hist[key]||0) + 30);
  LS.set('statusHist', hist);
}
function renderServerStatus() {
  const wrap = $('#statusChart'); if (!wrap) return;
  const hist = LS.get('statusHist', null) || seedStatusHistory();
  const days = Object.keys(hist).sort().slice(-7);
  const todayKey = new Date().toISOString().slice(0,10);
  const hoursToday = hist[todayKey] || 0;
  const tEl = $('#uptimeToday');
  if (tEl) tEl.textContent = Math.floor(hoursToday/60) + ' ч ' + (hoursToday%60) + ' мин';
  const max = Math.max(60, ...days.map(d => hist[d] || 0));
  wrap.innerHTML = '<div class="chart">' + days.map(d => {
    const mins = hist[d] || 0;
    const h = Math.max(4, (mins / max) * 100);
    return `<div style="display:flex;flex-direction:column;align-items:center;gap:6px;flex:1">
      <div class="chart-bar" style="height:${h}%"><span class="chart-val">${mins ? Math.round(mins/60)+'ч' : ''}</span></div>
      <span class="chart-day">${esc(d.slice(5).replace('-','.'))}</span>
    </div>`;
  }).join('') + '</div>';
  const n = $('#statusNote');
  if (n) n.textContent = 'Первые данные — демо. После публикации статистика начнёт накапливаться от реальных проверок сервера (примерно каждые 30 минут).';
}

/* ---------- анонсы аирдропов ---------- */
const DROP_ANNOUNCE = [
  { time:'12:00', type:'Rampage',  status:'прошёл', note:'лут забрал mfaker_' },
  { time:'15:30', type:'Pidoras',  status:'идёт',   note:'до приземления 4:12' },
  { time:'18:00', type:'Gerkules', status:'план',   note:'alert в боссбаре' },
  { time:'20:15', type:'Rampage',  status:'план',   note:'следи за чатом' },
];
function renderDropAnnonces() {
  const wrap = $('#dropList'); if (!wrap) return;
  const list = window.DROP_ANNOUNCE_SERVER || DROP_ANNOUNCE;
  wrap.innerHTML = list.map(d => `
    <div class="player" style="justify-content:space-between">
      <div style="display:flex;align-items:center;gap:12px">
        <span class="chip" style="min-width:52px">${esc(d.time)}</span>
        <div>
          <div class="player-name">${esc(d.type)}</div>
          <div class="player-status">🪂 ${esc(d.note)}</div>
        </div>
      </div>
      <span class="badge-pill ${d.status==='прошёл'?'badge-g':d.status==='идёт'?'badge-r':'badge-b'}">${esc(d.status)}</span>
    </div>`).join('');
}

/* ---------- магазин (бета, курсы как на FunPay) ---------- */
const PACKS = [
  { p:100,   r:1 },
  { p:500,   r:5 },
  { p:1000,  r:10 },
  { p:5000,  r:50 },
  { p:10000, r:100 },
];
const FUNPAY_URL = 'https://funpay.com/lots/offer?id=87056898';
let selectedPack = null;
function renderPacks() {
  const wrap = $('#packList'); if (!wrap) return;
  wrap.innerHTML = PACKS.map(pk => `
    <button data-pack="${pk.p}" class="filter" style="text-align:center;padding:12px;border-radius:6px;width:100%">
      <div style="font-size:15px;font-weight:800;color:var(--accent-text)">${pk.p}&nbsp;П</div>
      <div style="font-size:11px;color:var(--muted);margin-top:2px">${pk.r} ₽</div>
    </button>`).join('');
  wrap.addEventListener('click', e => {
    const b = e.target.closest('[data-pack]'); if (!b) return;
    selectedPack = Number(b.dataset.pack);
    $$('#packList [data-pack]').forEach(x => x.classList.toggle('active', x === b));
    const pk = PACKS.find(x => x.p === selectedPack);
    const pEl = $('#donatePack'); if (pEl) pEl.value = pk.p + ' П-Монет';
    const aEl = $('#donateAmount'); if (aEl) aEl.value = pk.r + ' ₽';
    const m = $('#donateMsg'); if (m) { m.className=''; m.textContent=''; }
  });
}
function initDonate() {
  if (!$('#donatePayBtn')) return;
  renderPacks();
  const nick = $('#donateNick');
  if (nick) nick.addEventListener('input', () => { const m=$('#donateMsg'); if(m){m.className='';m.textContent='';} });
  $('#donatePayBtn').addEventListener('click', () => {
    const m = $('#donateMsg');
    const n = (nick && nick.value.trim()) || '';
    if (!n) { m.className='msg msg-err'; m.textContent='Укажи ник Minecraft'; return; }
    if (!selectedPack) { m.className='msg msg-err'; m.textContent='Выбери тариф'; return; }
    m.className='msg msg-ok';
    m.textContent = 'Заявка: ' + n + ' · ' + selectedPack + ' П. Открываем FunPay…';
    window.open(FUNPAY_URL, '_blank', 'noopener');
  });
}

const BADGES = [
  { id:'opening',   name:'Открытие сервера', sym:'❄', desc:'Ты был при открытии сервера в 2026', item:'снежок' },
  { id:'y2026',     name:'Играл в 2026',     sym:'✦', desc:'Зашёл на сервер в 2026 году',       item:'фейерверк' },
  { id:'y2027',     name:'Играл в 2027',     sym:'✧', desc:'Зашёл на сервер в 2027 году',       item:'звезда Незера' },
  { id:'donor',     name:'Донатёр',          sym:'⚜', desc:'Сделал покупку в /donate',           item:'золотой слиток' },
  { id:'beta',      name:'Бета-тестер',      sym:'⚙', desc:'Помогал тестировать сервер',         item:'око Края' },
  { id:'kills10',   name:'Убийца I',         sym:'☠', desc:'10 убийств игроков',                 item:'железный меч' },
  { id:'kills50',   name:'Убийца II',        sym:'☠', desc:'50 убийств игроков',                 item:'алмазный меч' },
  { id:'kills100',  name:'Убийца III',       sym:'☠', desc:'100 убийств игроков',                item:'незеритовый меч' },
];
const PLAYED = new Set(['M0nesyXDonk','Nirf676767','mfaker_','kosctya67','Notch','Steve','Alex','Gerkules','Pidoras','Rampage','donk']);
const LS = {
  get:(k,d)=>{ try { const v = localStorage.getItem('psmp_'+k); return v==null?d:JSON.parse(v); } catch(e){ return d; } },
  set:(k,v)=>{ try { localStorage.setItem('psmp_'+k, JSON.stringify(v)); } catch(e){} }
};
const NICK_RE = /^[A-Za-z0-9_]{3,16}$/;
let currentNick = null;
let vis = { nick:'', badge:'opening', color:'accent', clan:'' };

/* ---------- профиль ---------- */
function setLoginMsg(txt, ok) {
  const m = $('#loginMsg'); if (!m) return;
  m.textContent = txt || '';
  m.className = 'msg ' + (ok ? 'msg-ok' : txt ? 'msg-err' : '');
}
function visPreviewHtml() {
  const nick = vis.nick || currentNick || 'Игрок';
  const badge = BADGES.find(b => b.id === vis.badge);
  const badgeTxt = badge ? ` ${badge.sym} ${badge.name}` : '';
  const clanTxt = vis.clan && vis.clan !== '— без клана' ? ` · ${vis.clan}` : '';
  return `<div style="padding:10px 12px;border:1px solid var(--border);border-radius:10px;background:var(--surface-2);font-weight:700">
    <span style="color:var(--accent-text)">${esc(badgeTxt.trim())}</span> ${esc(nick)}<span style="color:var(--muted)">${esc(clanTxt)}</span>
  </div>`;
}
function renderPreview() { const p = $('#visPreview'); if (p) p.innerHTML = visPreviewHtml(); }
function renderBadges() {
  const wrap = $('#visBadges'); if (!wrap) return;
  wrap.innerHTML = BADGES.map(b => `
    <button data-badge="${b.id}" class="btn btn-sm ${vis.badge===b.id?'btn-primary':''}" style="border-radius:999px">
      ${b.sym} ${esc(b.name)}
    </button>`).join('');
  wrap.addEventListener('click', e => {
    const b = e.target.closest('[data-badge]'); if (!b) return;
    vis.badge = b.dataset.badge;
    renderBadges();
    renderPreview();
  });
}
function fillBadgesInfo() {
  const list = $('#badgesList'); if (!list) return;
  list.innerHTML = BADGES.map(b => `
    <div class="card" style="padding:14px">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <b>${b.sym} ${esc(b.name)}</b>
        <span class="badge-pill badge-y">${esc(b.item)}</span>
      </div>
      <div style="font-size:13px;color:var(--muted);margin-top:4px">${esc(b.desc)}</div>
    </div>`).join('');
}

async function login() {
  if (!$('#nickInput')) return;
  const nick = $('#nickInput').value.trim();
  if (!NICK_RE.test(nick)) { setLoginMsg('Ник должен быть 3–16 символов: латиница, цифры или _', false); return; }
  setLoginMsg('Проверяем ник на Mojang…', true);
  try {
    const r = await fetch(`https://api.mojang.com/users/profiles/minecraft/${encodeURIComponent(nick)}`);
    if (r.status === 204 || !r.ok) { setLoginMsg('Такой ник не найден (нет аккаунта в Mojang).', false); return; }
    const data = await r.json();
    if (!data || !data.name) { setLoginMsg('Такой ник не найден.', false); return; }
  } catch (e) { /* сеть недоступна — пропускаем Mojang-проверку в демо */ }
  const played = PLAYED.has(nick) || LS.get('played', []).includes(nick);
  if (!played) { setLoginMsg('Этот игрок ещё не заходил на PidorSMP.', false); return; }
  openProfile(nick);
}
function openProfile(nick) {
  if (!$('#profileCard') || !$('#loginWrap')) return;
  currentNick = nick;
  const saved = LS.get('vis_'+nick, null);
  vis = saved || { nick:'', badge:'opening', color:'accent', clan:'' };
  const onlineNicks = ['M0nesyXDonk','Nirf676767','mfaker_','kosctya67'];
  const isOnline = onlineNicks.includes(nick);
  const stats = { job:'Шахтёр', team:'—', balance: Math.floor(Math.random()*5000)+500, points: Math.floor(Math.random()*150), kills: Math.floor(Math.random()*80), deaths: Math.floor(Math.random()*60) };
  $('#loginWrap').classList.add('hidden');
  $('#profileCard').classList.remove('hidden');
  $('#profNick').textContent = nick;
  $('#profStatus').innerHTML = `<span class="dot ${isOnline?'dot-online':'dot-off'}"></span> ${isOnline?'Онлайн':'Офлайн'}`;
  $('#profStatus').className = isOnline ? 'msg msg-ok' : 'msg';
  $('#profAvatar').src = `https://mc-heads.net/avatar/${nick}/128`;
  $('#profBody').src = `https://mc-heads.net/body/${nick}/right`;
  $('#profJob').textContent = stats.job;
  $('#profTeam').textContent = (vis.clan && vis.clan !== '— без клана') ? vis.clan : stats.team;
  $('#profBalance').textContent = stats.balance + ' Минитов';
  $('#profPoints').textContent = stats.points + ' П-Монет';
  $('#profKills').textContent = stats.kills;
  $('#profDeaths').textContent = stats.deaths;
  $('#visNick').value = vis.nick || '';
  renderBadges();
  renderClanSelect();
  const preview = $('#visPreview');
  const editor = preview && preview.closest('.card');
  if (editor) editor.classList.remove('hidden');
  renderPreview();
  // avatar/body fallbacks
  bindDonkFallbacks(document);
}
function logoutProfile() {
  currentNick = null;
  $('#profileCard')?.classList.add('hidden');
  $('#loginWrap')?.classList.remove('hidden');
  const ni = $('#nickInput'); if (ni) ni.value = '';
}
function initProfile() {
  if (!$('#loginWrap')) return;
  $('#loginBtn').addEventListener('click', login);
  $('#nickInput').addEventListener('keydown', e => { if (e.key==='Enter') login(); });
  $('#logoutBtn').addEventListener('click', logoutProfile);
  if ($('#visNick')) $('#visNick').addEventListener('input', e => { vis.nick = e.target.value.trim(); renderPreview(); });
  if ($('#saveVisualBtn')) $('#saveVisualBtn').addEventListener('click', () => {
    if (!currentNick) return;
    LS.set('vis_'+currentNick, vis);
    const m = $('#visMsg');
    if (m) { m.textContent = 'Визуал и клан сохранены. При наличии бэкенда уйдёт POST /api/profile/'+currentNick; m.className='msg msg-ok'; }
    syncProfileClan();
    apiSend('PUT', '/api/profile/' + encodeURIComponent(currentNick), { vis });
  });
  if ($('#resetVisualBtn')) $('#resetVisualBtn').addEventListener('click', () => {
    vis = { nick:'', badge:'opening', color:'accent', clan:'' };
    const ni = $('#visNick'); if (ni) ni.value = '';
    renderBadges();
    renderClanSelect();
    renderPreview();
    syncProfileClan();
    showToast('Визуал сброшен');
  });
  fillBadgesInfo();
}

/* ---------- кланы в профиле ---------- */
function renderClanSelect() {
  const wrap = $('#visClans'); if (!wrap) return;
  wrap.innerHTML = CLAN_PRESETS.map(c => `
    <button data-clan="${esc(c)}" class="btn btn-sm ${vis.clan===c?'btn-primary':''}" style="border-radius:999px">${esc(c)}</button>`).join('');
  wrap.addEventListener('click', e => {
    const b = e.target.closest('[data-clan]'); if (!b) return;
    vis.clan = b.dataset.clan;
    renderClanSelect();
    renderPreview();
  });
}
function syncProfileClan() {
  const el = $('#profTeam'); if (!el) return;
  el.textContent = vis.clan && vis.clan !== '— без клана' ? vis.clan : '—';
}

/* ---------- анимация входа (donk подпрыгивает + частицы) ---------- */
function donkBurst() {
  const donk = $('.hero-img .donk, .hero-img');
  if (donk) {
    donk.classList.remove('donk-jump');
    void donk.offsetWidth;
    donk.classList.add('donk-jump');
  }
  // частицы
  const hero = $('.hero-img');
  if (!hero) return;
  for (let i = 0; i < 12; i++) {
    const p = document.createElement('span');
    p.className = 'particle';
    p.style.left = (30 + Math.random() * 40) + '%';
    p.style.setProperty('--dx', (Math.random() * 160 - 80) + 'px');
    p.style.setProperty('--dy', (-(40 + Math.random() * 140)) + 'px');
    p.style.background = ['#55ff55','#ffffff','#7ee787','#ffd879'][i % 4];
    hero.appendChild(p);
    setTimeout(() => p.remove(), 1200);
  }
}
// привязываем burst к копированию IP
(function() {
  const orig = window.copyIp;
  window.copyIp = async function() {
    if (typeof orig === 'function' && orig !== donkBurst) await orig();
    donkBurst();
  };
})();

/* ---------- админ-панель (демо, без реального доступа к серверу) ---------- */
const ADMIN_PASS = 'pidor2026';
function adminAuthed() { try { return sessionStorage.getItem('psmp_admin') === '1'; } catch(e){ return false; } }
function adminLogin() {
  const el = $('#adminPass');
  if (!el) return;
  if (el.value.trim() === ADMIN_PASS) {
    try { sessionStorage.setItem('psmp_admin','1'); } catch(e){}
    $('#adminLoginBox')?.classList.add('hidden');
    $('#adminPanel')?.classList.remove('hidden');
    showToast('Вход выполнен');
  } else {
    const m = $('#adminMsg'); if (m) { m.className = 'msg msg-err'; m.textContent = 'Неверный пароль'; }
  }
}
function adminLogout() {
  try { sessionStorage.removeItem('psmp_admin'); } catch(e){}
  location.reload();
}
function renderAdminNews() {
  const tbody = $('#adminNewsRows'); if (!tbody) return;
  tbody.innerHTML = getNews().map(n => `
    <tr>
      <td>${esc(n.date)}</td>
      <td>${esc(n.title)}</td>
      <td style="color:var(--muted)">${esc(n.text)}</td>
      <td><button data-del-news="${n.id}" class="btn btn-sm" onclick="">✕</button></td>
    </tr>`).join('');
  tbody.querySelectorAll('[data-del-news]').forEach(b => b.addEventListener('click', () => {
    const list = getNews().filter(x => x.id !== Number(b.dataset.delNews));
    LS.set('news', list);
    renderAdminNews();
    showToast('Новость удалена');
  }));
}
function adminAddNews() {
  const t = $('#adminNewsTitle'); const x = $('#adminNewsText'); const d = $('#adminNewsDate'); const tag = $('#adminNewsTag');
  if (!t || !x) return;
  const date = d && d.value ? d.value : new Date().toISOString().slice(0,10);
  const list = getNews();
  const id = Math.max(0, ...list.map(n => n.id || 0)) + 1;
  list.unshift({ id, date, title:t.value.trim()||'Без заголовка', text:x.value.trim()||'', tag:(tag&&tag.value)||'новое' });
  LS.set('news', list);
  t.value=''; x.value=''; if (tag) tag.value='новое';
  renderAdminNews();
  showToast('Новость добавлена');
}
function initAdmin() {
  if (!$('#adminLoginBox') && !$('#adminPanel')) return;
  const authed = adminAuthed();
  $('#adminLoginBox')?.classList.toggle('hidden', authed);
  $('#adminPanel')?.classList.toggle('hidden', !authed);
  if (authed) renderAdminNews();
  $('#adminLoginBtn')?.addEventListener('click', adminLogin);
  $('#adminPass')?.addEventListener('keydown', e => { if (e.key==='Enter') adminLogin(); });
  $('#adminLogoutBtn')?.addEventListener('click', adminLogout);
  $('#adminAddNewsBtn')?.addEventListener('click', adminAddNews);
}

/* ---------- плавное появление (снизу-вверх) ---------- */
function initReveal() {
  const pick = 'main .card, main .tile, main .player, main .stat-card, main .cmd-card, ' +
               'main .top-row, main .filters, main .chip, main .hero h1, main .hero .sub, ' +
               'main .hero-actions, main .hero-img, main .page-title, main .lead, main .input';
  const els = [...document.querySelectorAll(pick)];
  els.forEach((el, i) => {
    el.classList.add('reveal');
    const d = Math.min(i * 70, 900);
    el.style.setProperty('--d', d + 'ms');
  });
  const io = new IntersectionObserver((entries) => {
    entries.forEach(en => {
      if (en.isIntersecting) {
        en.target.classList.add('is-in');
        io.unobserve(en.target);
      }
    });
  }, { threshold: 0.06, rootMargin: '0px 0px -30px 0px' });
  els.forEach(el => io.observe(el));
}

/* ---------- init ---------- */
document.addEventListener('DOMContentLoaded', async () => {
  bindDonkFallbacks(document);
  await syncFromBackend();
  loadOnline();
  renderTops();
  renderClanTops();
  renderNews();
  renderNewsTeaser();
  renderSkins();
  renderServerStatus();
  renderDropAnnonces();
  initCommands();
  initProfile();
  renderClanSelect();
  initGuideTabs();
  initAdmin();
  initDonate();
  initReveal();
});

// хук для автокопирования после DOM
document.addEventListener('DOMContentLoaded', () => {
  if (typeof donkBurst === 'function') {
    document.addEventListener('click', e => {
      if (e.target.closest('[data-copy-ip]')) donkBurst();
    });
  }
});
