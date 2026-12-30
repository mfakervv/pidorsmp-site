/* ============================================================
   PidorSMP — backend (Express + JSON store)
   Раздаёт статику сайта и REST API:
     GET  /api/status            — статус сервера + история
     GET  /api/online            — онлайн через mcsrvstat.us
     GET  /api/news              — список новостей
     POST /api/news              — добавить новость (admin)
     DELETE /api/news/:id        — удалить новость (admin)
     GET  /api/tops              — топы игроков
     GET  /api/clans             — топы кланов
     GET  /api/profile/:nick     — профиль игрока (визуал, клан)
     PUT  /api/profile/:nick     — сохранить профиль
     GET  /api/drops             — анонсы аирдропов
     POST /api/purchase          — заявка в магазине (FunPay-бета)
   ============================================================ */
'use strict';
const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');

const PORT = process.env.PORT || 3777;
const APP_ROOT = path.join(__dirname, '..');          // корень repo (там лежит сайт)
const WEB_ROOT = APP_ROOT;                            // index.html лежит в корне repo
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'db.json');
const SERVER_ADDR = 'pidorSMP.aternos.me:44087';
const STATUS_URL = `https://api.mcsrvstat.us/3/${SERVER_ADDR}`;

/* ---------- хранилище ---------- */
const DEFAULT_DB = {
  news: [
    { id: 1, date: '2026-12-29', tag: 'обновление', title: 'Вайп и новый сезон', text: 'Готовимся к вайпу — следи за анонсами в игре и в MAX-группе.' },
    { id: 2, date: '2026-12-25', tag: 'ивент', title: 'Аирдропы снова в деле', text: 'Тиры Rampage, Pidoras и Gerkules. Лови боссбар — и беги за сундуком!' },
    { id: 3, date: '2026-12-20', tag: 'новое', title: 'Значки /badges', text: 'Символ встаёт перед ником, клан остаётся в суффиксе.' },
    { id: 4, date: '2026-12-18', tag: 'новое', title: 'Голосовой чат', text: 'Simple Voice Chat — нажми V и говори.' },
  ],
  profiles: {},           // nick -> { vis:{nick,badge,color,clan} }
  drops: [
    { time: '12:00', type: 'Rampage',  status: 'прошёл', note: 'лут забрал mfaker_' },
    { time: '15:30', type: 'Pidoras',  status: 'идёт',   note: 'до приземления 4:12' },
    { time: '18:00', type: 'Gerkules', status: 'план',   note: 'alert в боссбаре' },
    { time: '20:15', type: 'Rampage',  status: 'план',   note: 'следи за чатом' },
  ],
  purchases: [],        // заявки магазина
  statusHist: { '2026-12-23': 320, '2026-12-24': 245, '2026-12-25': 410, '2026-12-26': 155, '2026-12-27': 490, '2026-12-28': 380 },
};
let db = null;
function loadDb() {
  try {
    if (fs.existsSync(DATA_FILE)) db = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    else db = JSON.parse(JSON.stringify(DEFAULT_DB));
  } catch (e) { db = JSON.parse(JSON.stringify(DEFAULT_DB)); }
}
function saveDb() {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2));
  } catch (e) { console.error('saveDb error', e.message); }
}

/* ---------- статус-кэш + история ---------- */
const statusCache = { at: 0, data: null };
let lastStatusOnline = null;
async function fetchStatus() {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    const r = await fetch(STATUS_URL, { signal: ctrl.signal });
    clearTimeout(t);
    if (!r.ok) throw new Error('http ' + r.status);
    const data = await r.json();
    statusCache.data = data;
    statusCache.at = Date.now();
    // история
    const key = new Date().toISOString().slice(0, 10);
    if (!db.statusHist) db.statusHist = {};
    if (!db.statusHist[key]) db.statusHist[key] = 0;
    if (data.online && lastStatusOnline !== true) {
      db.statusHist[key] = Math.min(24 * 60, (db.statusHist[key] || 0) + 30);
      saveDb();
    }
    lastStatusOnline = !!data.online;
    return data;
  } catch (e) {
    console.warn('status fetch failed:', e.message);
    return statusCache.data || { online: false };
  }
}

/* ---------- app ---------- */
const app = express();
app.use(cors());
app.use(express.json({ limit: '256kb' }));

/* ---------- API ---------- */
app.get('/api/status', async (req, res) => {
  const data = (Date.now() - statusCache.at < 30000) ? statusCache.data : await fetchStatus();
  const days = Object.keys(db.statusHist || {}).sort().slice(-7);
  const todayKey = new Date().toISOString().slice(0, 10);
  const todayMin = (db.statusHist && db.statusHist[todayKey]) || 0;
  res.json({
    online: !!data.online,
    players: data.players || null,
    motd: data.motd || null,
    statusHist: db.statusHist || {},
    days,
    todayMinutes: todayMin,
    today: `${Math.floor(todayMin / 60)} ч ${todayMin % 60} мин`,
    updatedAt: new Date(statusCache.at).toISOString(),
  });
});

app.get('/api/online', async (req, res) => {
  const data = (Date.now() - statusCache.at < 30000) ? statusCache.data : await fetchStatus();
  const list = (data.online && Array.isArray(data.players?.list)) ? data.players.list : [];
  res.json({ online: !!data.online, players: list.map(p => p.name || p), count: list.length, updatedAt: statusCache.at });
});

app.get('/api/news', (req, res) => {
  res.json((db.news || []).slice().sort((a, b) => b.id - a.id));
});
app.post('/api/news', (req, res) => {
  const { title, text, tag, date } = req.body || {};
  if (!title || !text) return res.status(400).json({ error: 'title и text обязательны' });
  const id = Math.max(0, ...(db.news || []).map(n => n.id || 0)) + 1;
  db.news = db.news || [];
  db.news.unshift({ id, title: String(title).slice(0, 80), text: String(text).slice(0, 400), tag: String(tag || 'новое').slice(0, 20), date: String(date || new Date().toISOString().slice(0, 10)) });
  saveDb();
  res.status(201).json(db.news[0]);
});
app.delete('/api/news/:id', (req, res) => {
  const id = Number(req.params.id);
  db.news = (db.news || []).filter(n => n.id !== id);
  saveDb();
  res.json({ ok: true });
});

app.get('/api/tops', (req, res) => {
  res.json({
    players: [
      { title: 'Богатейшие', data: [{ name: 'M0nesyXDonk', val: '12 340 Минитов' }, { name: 'Nirf676767', val: '8 950 Минитов' }, { name: 'mfaker_', val: '7 620 Минитов' }, { name: 'kosctya67', val: '4 100 Минитов' }] },
      { title: 'По убийствам', data: [{ name: 'mfaker_', val: '47 убийств' }, { name: 'M0nesyXDonk', val: '39 убийств' }, { name: 'kosctya67', val: '25 убийств' }, { name: 'Nirf676767', val: '18 убийств' }] },
    ],
    clans: [
      { title: '💰 По деньгам', data: [{ name: '🗡 Донкары', tag: 'DK', val: '48 200 Минитов' }, { name: '👑 Легион', tag: 'LG', val: '35 900 Минитов' }, { name: '🛡 Бастион', tag: 'BS', val: '12 800 Минитов' }] },
      { title: '⚔️ По убийствам', data: [{ name: '🗡 Донкары', tag: 'DK', val: '214 убийств' }, { name: '👑 Легион', tag: 'LG', val: '187 убийств' }, { name: '⚔ Nevermore', tag: 'NV', val: '163 убийств' }] },
    ],
    updatedAt: new Date().toISOString(),
  });
});
app.get('/api/clans', (req, res) => {
  res.json(db.clansList || {
    clans: [
      { name: '🗡 Донкары', tag: 'DK', money: 48200, kills: 214, missions: 42, members: 9 },
      { name: '👑 Легион', tag: 'LG', money: 35900, kills: 187, missions: 36, members: 12 },
      { name: '⚔ Nevermore', tag: 'NV', money: 21400, kills: 163, missions: 28, members: 7 },
      { name: '🛡 Бастион', tag: 'BS', money: 12800, kills: 91, missions: 19, members: 5 },
      { name: '🐺 Хорда', tag: 'HR', money: 7400, kills: 64, missions: 12, members: 6 },
    ],
  });
});

app.get('/api/drops', (req, res) => {
  res.json({ drops: db.drops || [] });
});
app.post('/api/drops', (req, res) => {
  const { time, type, status, note } = req.body || {};
  if (!type) return res.status(400).json({ error: 'type обязателен' });
  db.drops = db.drops || [];
  db.drops.unshift({ time: String(time || ''), type: String(type).slice(0, 20), status: String(status || 'план').slice(0, 10), note: String(note || '').slice(0, 60) });
  db.drops = db.drops.slice(0, 12);
  saveDb();
  res.status(201).json(db.drops[0]);
});

/* профиль */
app.get('/api/profile/:nick', (req, res) => {
  const nick = String(req.params.nick).slice(0, 16);
  const p = db.profiles && db.profiles[nick];
  res.json({ nick, profile: p || null, exists: !!p });
});
app.put('/api/profile/:nick', (req, res) => {
  const nick = String(req.params.nick).slice(0, 16);
  const vis = (req.body && req.body.vis) || {};
  db.profiles = db.profiles || {};
  db.profiles[nick] = { vis, updatedAt: new Date().toISOString() };
  saveDb();
  res.json({ ok: true, nick });
});

/* магазин-бета */
const PACKS = [
  { p: 100, r: 1 }, { p: 500, r: 5 }, { p: 1000, r: 10 }, { p: 5000, r: 50 }, { p: 10000, r: 100 },
];
app.get('/api/store', (req, res) => {
  res.json({ packs: PACKS, funpayUrl: 'https://funpay.com/lots/offer?id=87056898' });
});
app.post('/api/purchase', (req, res) => {
  const { nick, pack, comment } = req.body || {};
  if (!nick) return res.status(400).json({ error: 'nick обязателен' });
  const pk = PACKS.find(x => x.p === Number(pack));
  if (!pk) return res.status(400).json({ error: 'неверный тариф' });
  db.purchases = db.purchases || [];
  db.purchases.push({ nick, pack: pk.p, rub: pk.r, comment: String(comment || '').slice(0, 120), date: new Date().toISOString() });
  saveDb();
  res.status(201).json({ ok: true, ...pk });
});

/* ---------- статика сайта ---------- */
app.use(express.static(WEB_ROOT));
app.get('/', (req, res) => res.sendFile(path.join(WEB_ROOT, 'index.html')));

/* health */
app.get('/health', (req, res) => res.json({ ok: true, uptime: process.uptime() }));

loadDb();
fetchStatus(); // прогреваем
app.listen(PORT, () => {
  console.log(`PidorSMP backend on http://localhost:${PORT}`);
  console.log(`Static root: ${WEB_ROOT}`);
});
