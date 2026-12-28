/* ===== PidorSMP — общие скрипты ===== */
'use strict';
/* ---------- utils ---------- */
const $  = (s, el=document) => el.querySelector(s);
const $$ = (s, el=document) => [...el.querySelectorAll(s)];
const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- donk (CS2 style) ---------- */
// Стилизованный "донк из КС 2": киберспортсмен в балаклаве с гарнитурой и прицелом.
function donkSvg(opts={}) {
  const size = opts.size;
  const wh = size ? `width="${size}" height="${size}"` : 'width="100%" height="100%"';
  return `<svg viewBox="0 0 200 200" ${wh} role="img" aria-label="donk из CS2">
  <defs>
    <linearGradient id="donkNeon" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#00BFFF"/><stop offset=".5" stop-color="#8A2BE2"/><stop offset="1" stop-color="#FF69B4"/>
    </linearGradient>
    <filter id="donkGlow" x="-60%" y="-60%" width="220%" height="220%">
      <feGaussianBlur stdDeviation="5" result="b"/>
      <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <!-- прицел CS2 (crosshair) -->
  <g stroke="#FFD700" stroke-width="3" opacity=".9" filter="url(#donkGlow)">
    <circle cx="164" cy="34" r="7" fill="none"/>
    <path d="M164 16 v12 M164 40 v12 M146 34 h12 M170 34 h12"/>
  </g>
  <!-- аура -->
  <circle cx="100" cy="100" r="92" fill="none" stroke="url(#donkNeon)" stroke-width="2.5" opacity=".6" stroke-dasharray="7 9"/>
  <!-- голова (балаклава) -->
  <ellipse cx="100" cy="114" rx="50" ry="57" fill="#16102b" stroke="#00BFFF" stroke-width="3"/>
  <!-- оголовье гарнитуры -->
  <path d="M46 92 q54 -54 108 0" fill="none" stroke="#8A2BE2" stroke-width="13" stroke-linecap="round" filter="url(#donkGlow)"/>
  <!-- чашки наушников -->
  <rect x="43" y="86" width="18" height="48" rx="9" fill="url(#donkNeon)" stroke="#FF69B4" stroke-width="1.5" filter="url(#donkGlow)"/>
  <rect x="139" y="86" width="18" height="48" rx="9" fill="url(#donkNeon)" stroke="#FF69B4" stroke-width="1.5" filter="url(#donkGlow)"/>
  <!-- микрофон-петля -->
  <path d="M61 120 q-13 6 -9 19 q3 10 21 7" fill="none" stroke="#FFD700" stroke-width="3.5" stroke-linecap="round"/>
  <!-- визор глаз -->
  <path d="M58 102 q42 -16 84 0 l-2 16 q-40 -11 -80 0 z" fill="#0a0612" stroke="#00BFFF" stroke-width="2.5"/>
  <circle cx="82" cy="108" r="3.6" fill="#00BFFF" filter="url(#donkGlow)"/>
  <circle cx="118" cy="108" r="3.6" fill="#00BFFF" filter="url(#donkGlow)"/>
  <!-- маска-рот -->
  <path d="M74 150 q26 10 52 0" fill="none" stroke="#8A2BE2" stroke-width="2.5" stroke-linecap="round"/>
</svg>`;
}
function donkAvatarEl(size=64) {
  const w = document.createElement('span');
  w.className = 'inline-block align-middle';
  w.innerHTML = donkSvg({size});
  return w;
}
// вставить donk во все контейнеры [data-donk]
function placeDonks() {
  $$('[data-donk]').forEach(el => {
    if (el.dataset.donk === 'big') el.innerHTML = donkSvg({});
    else el.innerHTML = donkSvg({size: el.dataset.donk || '64'});
  });
}

/* ---------- toast / copy IP ---------- */
let toastT;
function showToast(msg='IP скопирован!') {
  const t = $('#toast'); if (!t) return;
  t.textContent = msg;
  t.classList.remove('opacity-0');
  clearTimeout(toastT); toastT = setTimeout(()=>t.classList.add('opacity-0'), 1800);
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

/* ---------- активный пункт меню ---------- */
(() => {
  const page = document.body.dataset.page;
  if (page) $$('.nav-link').forEach(a => a.classList.toggle('active', a.dataset.nav === page));
})();

/* ---------- реальный онлайн (mcsrvstat.us) ---------- */
const SERVER_STATUS_URL = 'https://api.mcsrvstat.us/3/pidorSMP.aternos.me:44087';
async function loadOnline() {
  let players = null, demo = false, serverOnline = null, offlineMsg = '', serverMax = null;
  try {
    const r = await fetch(SERVER_STATUS_URL);
    if (r.ok) {
      const data = await r.json();
      serverOnline = !!data.online;
      serverMax = data.players?.max || null;
      if (serverOnline && Array.isArray(data.players?.list) && data.players.list.length) {
        players = data.players.list.map(p => ({ name: p.name, status: 'в игре' }));
      } else if (serverOnline) {
        players = [];
      } else {
        offlineMsg = 'Сервер сейчас оффлайн (Aternos), показаны демо-данные';
      }
    }
  } catch (e) { offlineMsg = 'Не удалось получить статус, показаны демо-данные'; }
  if (!players) { players = DEMO_PLAYERS; demo = true; }

  const grid = $('#onlineGrid');
  const count = players.length;
  if ($('#onlineBadge')) $('#onlineBadge').textContent = `Сейчас онлайн: ${count}`;
  if ($('#onlineCountHero')) $('#onlineCountHero').textContent = count;
  const note = $('#demoNote');
  if (note) {
    note.textContent = (demo || offlineMsg)
      ? ('⚠ ' + (offlineMsg || 'Демо-режим: показаны мок-данные.'))
      : `✓ Сервер онлайн${serverMax ? ' · макс. ' + serverMax : ''} · данные реальные`;
    note.classList.toggle('hidden', !(demo || offlineMsg));
  }
  if (grid && !count) {
    grid.innerHTML = `<div class="col-span-full p-6 rounded-2xl bg-bg-800 border border-neon-blue/40 text-center text-gray-300">
      🫤 Сейчас никого нет на сервере, заходи первым! <br><span class="text-xs text-gray-500">${demo?'(демо-данные)':''}</span></div>`;
  } else if (grid) {
    grid.innerHTML = players.map(p => `
      <div class="p-4 rounded-2xl bg-bg-800 border border-neon-purple/30 hover:border-neon-blue/60 transition group">
        <div class="flex items-center gap-3">
          <img src="https://mc-heads.net/avatar/${encodeURIComponent(p.name)}/64" alt="${esc(p.name)}"
               class="w-12 h-12 rounded-lg bg-bg-700" loading="lazy"
               onerror="this.replaceWith(donkAvatarEl())">
          <div class="min-w-0">
            <div class="font-bold truncate text-neon-blue">${esc(p.name)}</div>
            <div class="text-xs text-gray-400"><span class="inline-block w-2 h-2 rounded-full bg-green-400 animate-pulse mr-1"></span>${esc(p.status||'в игре')}</div>
          </div>
        </div>
      </div>`).join('');
  }
}
const DEMO_PLAYERS = [
  {name:'M0nesyXDonk', status:'подключён'},
  {name:'Nirf676767',  status:'в игре'},
  {name:'mfaker_',     status:'в игре'},
  {name:'kosctya67',   status:'афк'},
];

/* ---------- топы ---------- */
const TOPS = [
  { title:'Богатейшие', icon:'💰', color:'gold', data:[
      {name:'M0nesyXDonk', val:'12 340 Минитов'},
      {name:'Nirf676767',  val:'8 950 Минитов'},
      {name:'mfaker_',     val:'7 620 Минитов'},
      {name:'kosctya67',   val:'4 100 Минитов'}]},
  { title:'По убийствам', icon:'⚔️', color:'pink', data:[
      {name:'mfaker_',     val:'47 убийств'},
      {name:'M0nesyXDonk', val:'39 убийств'},
      {name:'kosctya67',   val:'25 убийств'},
      {name:'Nirf676767',  val:'18 убийств'}]},
  { title:'По миссиям', icon:'🎯', color:'blue', data:[
      {name:'Nirf676767',  val:'7/8 миссий'},
      {name:'M0nesyXDonk', val:'5/8 миссий'},
      {name:'mfaker_',     val:'4/8 миссий'},
      {name:'kosctya67',   val:'2/8 миссий'}]},
];
function renderTops() {
  const g = $('#topsGrid'); if (!g) return;
  g.innerHTML = TOPS.map(t => {
    const c = t.color==='gold' ? 'text-neon-gold' : t.color==='pink' ? 'text-neon-pink' : 'text-neon-blue';
    const rows = t.data.map((p,i) => `
      <div class="flex items-center gap-3 py-1.5 px-2 rounded-lg ${i===0?'bg-neon-purple/15 border border-neon-purple/40':''}">
        <span class="w-6 text-center font-black ${i===0?'text-neon-purple':i<3?'text-neon-gold':'text-gray-500'}">${i+1}</span>
        <img src="https://mc-heads.net/avatar/${encodeURIComponent(p.name)}/32" alt="" class="w-7 h-7 rounded bg-bg-700" loading="lazy" onerror="this.replaceWith(donkAvatarEl(32))">
        <span class="flex-1 truncate font-semibold">${esc(p.name)}</span>
        <span class="text-xs ${c} whitespace-nowrap">${esc(p.val)}</span>
      </div>`).join('');
    return `<div class="p-4 rounded-2xl bg-bg-800 border border-neon-purple/30">
      <h3 class="font-black mb-2 ${c}">${t.icon} ${esc(t.title)}</h3>
      <div class="space-y-1">${rows}</div>
    </div>`;
  }).join('');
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
  const q = (($('#cmdSearch')) && $('#cmdSearch').value || '').trim().toLowerCase();
  const sel = $('[data-fil].active')?.dataset.fil || 'Все';
  const list = COMMANDS.filter(x => (sel==='Все'||x.cat===sel) && (!q || (x.c+' '+x.desc).toLowerCase().includes(q)));
  grid.innerHTML = list.length ? list.map(x => `
    <div class="p-3 rounded-xl bg-bg-800 border border-neon-blue/30 text-sm">
      <code class="text-neon-gold font-bold">${esc(x.c)}</code>
      <div class="text-gray-400 mt-1">${esc(x.desc)}</div>
      <span class="mt-1 inline-block text-[10px] px-2 py-0.5 rounded-full bg-neon-purple/15 border border-neon-purple/40 text-neon-purple">${esc(x.cat)}</span>
    </div>`).join('')
    : '<div class="col-span-full text-gray-500 text-sm">Ничего не найдено.</div>';
}
function initCommands() {
  if (!$('#cmdGrid')) return;
  $('#cmdSearch').addEventListener('input', renderCmd);
  if ($('#cmdFilters')) {
    $('#cmdFilters').innerHTML = CATS.map(c => `<button data-fil="${esc(c)}" class="px-3 py-1 rounded-full bg-bg-800 border border-neon-purple/40 text-sm transition ${c==='Все'?'active bg-neon-purple/25 border-neon-purple':''}">${esc(c)}</button>`).join('');
    $('#cmdFilters').addEventListener('click', e => {
      const b = e.target.closest('[data-fil]'); if (!b) return;
      $$('#cmdFilters [data-fil]').forEach(x=>x.classList.remove('active','bg-neon-purple/25','border-neon-purple'));
      b.classList.add('active','bg-neon-purple/25','border-neon-purple');
      renderCmd();
    });
  }
  renderCmd();
}

/* ---------- профиль / вход ---------- */
const NICK_RE = /^[A-Za-z0-9_]{3,16}$/;
const PLAYED = new Set(['M0nesyXDonk','Nirf676767','mfaker_','kosctya67','Notch','Steve','Alex','Gerkules','Pidoras','Rampage','donk']);
const LS = {
  get:(k,d)=>{ try { const v = localStorage.getItem('psmp_'+k); return v==null?d:JSON.parse(v); } catch(e){ return d; } },
  set:(k,v)=>{ try { localStorage.setItem('psmp_'+k, JSON.stringify(v)); } catch(e){} }
};
const BADGES = ['Rampage','Pidoras','Gerkules','Mission','Opening','Beta','Donor'];
let currentNick = null;
let vis = { nick:'', badge:'', color:'#8A2BE2' };

function setLoginMsg(txt, ok) {
  const m = $('#loginMsg'); if (!m) return;
  m.textContent = txt;
  m.className = 'text-sm mt-2 ' + (ok ? 'text-green-400' : 'text-red-400');
}
function visPreviewHtml() {
  const nick = vis.nick || currentNick || 'Игрок';
  const badge = vis.badge ? `[${vis.badge}] ` : '';
  return `<span class="inline-block px-3 py-2 rounded-lg bg-bg-700 border" style="color:${esc(vis.color)};border-color:${esc(vis.color)}33;box-shadow:0 0 12px ${esc(vis.color)}44">${esc(badge+nick)}</span>`;
}
function renderPreview() { const p=$('#visPreview'); if(p) p.innerHTML = visPreviewHtml(); }
function pickColor(hex) {
  vis.color = hex;
  $$('#visColors [data-color]').forEach(x => x.classList.toggle('ring-2', x.dataset.color===hex));
  const hexIn = $('#visColorHex'); if (hexIn) hexIn.value = hex;
  renderPreview();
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
  vis = saved || { nick:'', badge:'', color:'#8A2BE2' };
  const onlineNicks = ['M0nesyXDonk','Nirf676767','mfaker_','kosctya67'];
  const isOnline = onlineNicks.includes(nick);
  const stats = { job:'Шахтёр', team:'—', balance: Math.floor(Math.random()*5000)+500, points: Math.floor(Math.random()*150), kills: Math.floor(Math.random()*80), deaths: Math.floor(Math.random()*60) };
  $('#loginWrap').classList.add('hidden');
  $('#profileCard').classList.remove('hidden');
  $('#profNick').textContent = nick;
  $('#profStatus').textContent = isOnline ? '🟢 Онлайн' : '⚫ Офлайн';
  $('#profStatus').classList.toggle('text-green-400', isOnline);
  $('#profStatus').classList.toggle('text-gray-400', !isOnline);
  $('#profAvatar').src = `https://mc-heads.net/avatar/${nick}/128`;
  $('#profBody').src = `https://mc-heads.net/body/${nick}/right`;
  $('#profJob').textContent = stats.job;
  $('#profTeam').textContent = stats.team;
  $('#profBalance').textContent = stats.balance + ' Минитов';
  $('#profPoints').textContent = stats.points + ' П-Монет';
  $('#profKills').textContent = stats.kills;
  $('#profDeaths').textContent = stats.deaths;
  $('#visNick').value = vis.nick;
  $('#visColorHex').value = vis.color;
  $$('#visBadges [data-badge]').forEach(x=>x.classList.toggle('bg-neon-pink/30', x.dataset.badge===vis.badge));
  $$('#visColors [data-color]').forEach(x=>x.classList.toggle('ring-2', x.dataset.color===vis.color));
  renderPreview();
}
function logoutProfile() {
  currentNick=null;
  $('#profileCard')?.classList.add('hidden');
  $('#loginWrap')?.classList.remove('hidden');
  const ni=$('#nickInput'); if (ni) ni.value='';
}
function initProfile() {
  if (!$('#loginWrap')) return;
  $('#loginBtn').addEventListener('click', login);
  $('#nickInput').addEventListener('keydown', e => { if (e.key==='Enter') login(); });
  $('#logoutBtn').addEventListener('click', logoutProfile);
  if ($('#visBadges')) {
    $('#visBadges').innerHTML = BADGES.map(b => `<button data-badge="${esc(b)}" class="px-2.5 py-1 rounded-full bg-bg-700 border border-neon-pink/40 text-sm transition">${esc(b)}</button>`).join('');
    $('#visBadges').addEventListener('click', e => {
      const b = e.target.closest('[data-badge]'); if (!b) return;
      vis.badge = vis.badge === b.dataset.badge ? '' : b.dataset.badge;
      $$('#visBadges [data-badge]').forEach(x=>x.classList.toggle('bg-neon-pink/30', x.dataset.badge===vis.badge));
      renderPreview();
    });
  }
  $$('#visColors [data-color]').forEach(b => b.addEventListener('click', ()=>pickColor(b.dataset.color)));
  const hexIn = $('#visColorHex');
  if (hexIn) hexIn.addEventListener('input', e => { if (/^#[0-9a-fA-F]{6}$/.test(e.target.value)) pickColor(e.target.value.toUpperCase()); });
  if ($('#visNick')) $('#visNick').addEventListener('input', e => { vis.nick = e.target.value.trim(); renderPreview(); });
  if ($('#saveVisualBtn')) $('#saveVisualBtn').addEventListener('click', () => {
    if (!currentNick) return;
    LS.set('vis_'+currentNick, vis);
    const msg = $('#visMsg');
    if (msg) { msg.textContent = 'Визуал сохранён локально (демо). При наличии бэкенда уйдёт POST /api/profile/'+currentNick; msg.classList.remove('hidden'); }
    try { fetch('/api/profile/'+encodeURIComponent(currentNick), {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(vis)}).catch(()=>{}); } catch(e){}
  });
  if ($('#resetVisualBtn')) $('#resetVisualBtn').addEventListener('click', () => {
    vis = { nick:'', badge:'', color:'#8A2BE2' };
    const ni=$('#visNick'); if (ni) ni.value='';
    const hi=$('#visColorHex'); if (hi) hi.value='#8A2BE2';
    $$('#visBadges [data-badge]').forEach(x=>x.classList.remove('bg-neon-pink/30'));
    $$('#visColors [data-color]').forEach(x=>x.classList.toggle('ring-2', x.dataset.color==='#8A2BE2'));
    renderPreview();
  });
}

/* ---------- init ---------- */
document.addEventListener('DOMContentLoaded', () => {
  placeDonks();
  loadOnline();
  renderTops();
  initCommands();
  initProfile();
});
