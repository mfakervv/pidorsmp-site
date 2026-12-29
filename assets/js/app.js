/* ===== PidorSMP — общие скрипты (простой дизайн) ===== */
'use strict';
const $  = (s, el=document) => el.querySelector(s);
const $$ = (s, el=document) => [...el.querySelectorAll(s)];
const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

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

/* ---------- бейджи (из achievements.sk) ---------- */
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
let vis = { nick:'', badge:'opening', color:'accent' };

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
  return `<div style="padding:10px 12px;border:1px solid var(--border);border-radius:10px;background:var(--surface-2);font-weight:700">
    <span style="color:var(--accent-text)">${esc(badgeTxt.trim())}</span> ${esc(nick)}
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
  vis = saved || { nick:'', badge:'opening', color:'accent' };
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
  $('#profTeam').textContent = stats.team;
  $('#profBalance').textContent = stats.balance + ' Минитов';
  $('#profPoints').textContent = stats.points + ' П-Монет';
  $('#profKills').textContent = stats.kills;
  $('#profDeaths').textContent = stats.deaths;
  $('#visNick').value = vis.nick;
  renderBadges();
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
    if (m) { m.textContent = 'Визуал сохранён локально (демо). При наличии бэкенда уйдёт POST /api/profile/'+currentNick; m.className='msg msg-ok'; }
    try { fetch('/api/profile/'+encodeURIComponent(currentNick), {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(vis)}).catch(()=>{}); } catch(e){}
  });
  fillBadgesInfo();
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
document.addEventListener('DOMContentLoaded', () => {
  bindDonkFallbacks(document);
  loadOnline();
  renderTops();
  initCommands();
  initProfile();
  initGuideTabs();
  initReveal();
});
