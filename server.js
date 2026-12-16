const fs = require('fs');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.static('public'));

const MAX = 24, MIN = 5;
const MODES = ['FORSAKEN', '환장의 콤비', '3대장', '산나비', '둠스 데이', '레이드', '덤 앤 더머', '개판5분전', '라그나로크'];
const MDESC = {
  'FORSAKEN': '킬러 1명이 생존자를 쫓습니다. 킬러는 킬러끼리만, 생존자는 생존자끼리만 대화할 수 있습니다.',
  '환장의 콤비': '킬러 2명이 한 팀이 되어 생존자를 쫓습니다.',
  '3대장': '킬러 3명이 한 팀이 되어 생존자를 쫓습니다.',
  '산나비': '서로의 능력을 모르는 마피아 게임. 투표 없이 직접 추리하고 제거하며, 모두 대화할 수 있습니다.',
  '둠스 데이': '단 한 명의 생존자를 제외한 모두가 킬러입니다. 혼자 남아 버티세요.',
  '레이드': '보스 나기 한 명을 상대합니다. 나기는 3번 터치당하면 죽습니다.',
  '덤 앤 더머': '둘씩 짝지은 팀 중 한 팀이 킬러가 됩니다. (인원이 홀수면 킬러는 1명)',
  '개판5분전': '셋씩 짝지은 팀 중 한 팀이 킬러가 됩니다. (인원이 홀수면 킬러는 1명)',
  '라그나로크': '인원을 반으로 나눠 한 팀 전원이 킬러가 됩니다.',
};
const SURV = { // p: 모두에게 직업 공개
  '도박중독자': { d: '[투 타임] 한번 숨으면 움직일 수 없습니다. 사망하면 부활하고, 부활하면 뛸 수 있습니다.' },
  '관상주의자': { p: 1, d: '[잭팟] 직업을 모두에게 공개해야 합니다. 제비뽑기 전에 누가 킬러를 뽑을지 맞추면 뛸 수 있고, 틀리면 일반인이 됩니다.' },
  '아웃사이더': { d: '[얼음] 자신을 얼려 무적이 되지만 움직일 수 없고, 인사이더만 녹일 수 있습니다. (인사이더가 없으면 일반인)' },
  '관심종자': { p: 1, d: '[머핀타임] 직업을 모두에게 공개해야 합니다. 뛸 수 있지만 킬러처럼 스피커로 노래를 틀고 다녀야 합니다.' },
  '추종자': { d: '[광역 어그로] 관심종자가 살아 있으면 뛸 수 있고, 관심종자가 사망하면 같이 죽습니다. (관심종자가 없으면 일반인)' },
  '이타주의자': { d: '[죽은 자의 소생] 자신이 죽으면 한 명을 지목해 부활시킵니다.' },
  '인사이더': { d: '[땡] 아웃사이더를 녹일 수 있고, 아웃사이더가 사망하면 같이 죽습니다. (아웃사이더가 없으면 일반인)' },
  '맑눈광': { p: 1, d: '[Hide and run] 직업을 모두에게 공개해야 합니다. 모든 생존자의 능력을 없애지만 모두가 뛸 수 있습니다.' },
  '김솔음': { d: '[소원권] 라운드 끝까지 살아남아 최후의 생존자가 된다면, 소원권을 사용하여 게임에서 즉시 승리할 수 있습니다.' },
  '생존주의자': { d: '[해치웠나?] 최후의 생존자가 되면 생존자의 패배로 즉시 끝납니다.' },
  '연금술사': { d: '[등가교환] 가장 먼저 사망하면 킬러의 목숨과 자신의 목숨을 맞바꿉니다.' },
  '간신배': { d: '[배신 또는 죽음뿐] 사망하면 뛰지 못하는 킬러가 되거나 그냥 죽는 것 중 선택할 수 있습니다.' },
  '군기반장': { d: '[아가리 봉쇄] 시작할 때부터 마이크가 꺼져 있어 말을 할 수 없습니다.' },
  '정신병자': { d: '[무지성 댄스 증후군] 숨지 못하고 시작할 때 킬러의 눈앞에서 시작합니다. 하지만 뛸 수 있습니다.' },
  '일반인': { d: '[갓반인] 무능력이며 걸어 다녀야 합니다.' },
  '호구': { d: '[종오의 AI] 사망하면 생존자들의 직업을 모두 킬러에게 말해야 합니다.' },
};
const KD = {
  '체육괴물': '[마이볼] 마이볼을 던져 생존자를 아웃시킬 수 있습니다. 공을 쓰지 않아도 됩니다.',
  '제이슨': '[13일의 금요일] 무능력입니다.',
  '파스티스': '[승부사의 장난] 생존자를 어떤 방법으로든 패배시키고 자신이 이기면 모든 생존자의 능력이 없어집니다.',
  '심판관': '생존자와 파스티스의 대결을 심판하고 판정합니다. 파스티스의 승리가 인정되면 생존자들에게 능력 무효를 알립니다.',
  '셰들': '[증오의 창조자] 검을 사용할 수 있고, 원하면 1X4에게 검을 줄 수 있습니다.',
  '1X4': '[증오의 창조물] 검을 사용할 수 없지만, 원하면 셰들에게서 검을 받을 수 있습니다.',
  '김태원': '파스티스와 셰들의 능력을 복사해 심판관과 1X4를 부릴 수 있습니다. 단, 검은 반드시 1X4에게 넘겨야 합니다.',
  '임채완': '[가열검] 모든 생존자의 능력을 없애고, 자신은 검을 사용할 수 있습니다.',
  '통깡이': '[신세 한탄] 무능력입니다.', '이지현': '[신세 한탄] 무능력입니다.',
  '나기': '[절대영역, 개열검] 모든 생존자의 능력을 없애고 검을 쓸 수 있지만 뛸 수 없습니다. 필드가 절대영역이 되어 생존자도 나기를 죽일 수 있고, 생존자는 뛸 수 있습니다. 총 3번 터치당하면 죽으며 제한 시간 안에 버텨야 합니다.',
  '재판관': '[3심 제도] 모든 생존자의 능력을 없애고, 생존자를 2번 잡으면 3번째로 발각된 생존자는 죽일 수 없게 됩니다.',
  '아서': '마이볼, 1X4, 검, 심판관, 레이드, 무능력 등을 마음대로 사용할 수 있습니다.',
};
const KILL = { // 모드별 킬러 세트(하나가 무작위로 나옴)
  'FORSAKEN': [['체육괴물'], ['제이슨'], ['재판관'], ['아서'], ['임채완']],
  '환장의 콤비': [['파스티스', '심판관'], ['셰들', '1X4'], ['임채완', '통깡이']],
  '3대장': [['김태원', '심판관', '1X4'], ['임채완', '통깡이', '이지현']],
  '레이드': [['나기']],
};

const INFO = Object.assign({}, KD, Object.fromEntries(Object.entries(SURV).map(([k, v]) => [k, v.d])), {
  '산나비': '마피아입니다. 정체를 숨기고 생존자를 직접 제거하세요. 산나비가 죽으면 생존자의 승리입니다.',
  '금준장': '평범한 생존자지만 뛸 수 있습니다.',
  '금마리': '생존자지만 킬러의 위치를 볼 수 있습니다. (미니맵)',
  '송소령': '산나비를 죽일 수 있습니다. 하지만 틀리면 자신이 죽습니다. (능력 사용 버튼)',
  '백대령': '모두를 단 한 번만 죽일 수 있습니다. 틀려도 멀쩡하지만 같은 팀을 죽이면 손해입니다. (능력 사용 버튼)',
});
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
// 킬러:생존자 = 1:5 기준 (생존자 수 S에 대해 k는 floor(S/5) 이상 ceil(S/5) 이하)
const okRatio = (N, k) => { const S = N - k; return S >= 1 && Math.floor(S / 5) <= k && k <= Math.ceil(S / 5); };

function deal(mode, ids, wts = {}) {
  const N = ids.length;
  const a = ids.map((id) => [-Math.log(Math.random() || 1e-9) / (wts[id] || 1), id]).sort((x, y) => x[0] - y[0]).map((x) => x[1]); // 악의가 높을수록 앞쪽(킬러)
  const role = {};
  const set = (n, kt) => a.forEach((id, i) => { role[id] = i < n ? { k: 1, t: kt } : { k: 0, t: '생존자' }; });
  const K = { 'FORSAKEN': 1, '환장의 콤비': 2, '3대장': 3 }[mode];
  if (K) { if (!okRatio(N, K)) return null; set(K, '제이슨'); }
  else if (mode === '산나비') {
    if (N < 5) return null; set(1, '산나비');
    ['금준장', '금마리', '송소령', '백대령'].forEach((t, i) => { role[a[i + 1]].t = t; });
    a.slice(5).forEach((id) => { role[id].t = '일반인'; });
    return role;
  }
  else if (mode === '둠스 데이') { if (N < 3) return null; set(N - 1, '제이슨'); }
  else if (mode === '레이드') { if (N < 2) return null; set(1, '나기'); }
  else if (mode === '라그나로크') { if (N < 4) return null; set(Math.floor(N / 2), '제이슨'); }
  else { const t = mode === '덤 앤 더머' ? 2 : 3; if (N < 2 * t - 1) return null; set(N % 2 ? 1 : t, '제이슨'); }
  const ch = KILL[mode];
  if (ch) { // 임채완 계열(히든)은 5% 낮은 확률
    const w = ch.map((c) => (c[0] === '임채완' ? 0.95 : 1)); let x = Math.random() * w.reduce((p, q) => p + q, 0), i = 0;
    while (i < ch.length - 1 && (x -= w[i]) > 0) i++;
    ch[i].forEach((t, j) => { role[a[j]].t = t; });
  }
  if (mode !== '레이드' && Math.random() < 0.08) role[a[0]].t = '아서'; // 아서는 모든 모드 가능
  const pool = shuffle(Object.keys(SURV)), sv = a.filter((id) => !role[id].k);
  sv.forEach((id, i) => { role[id].t = pool[i] || '일반인'; });
  const ts = new Set(sv.map((id) => role[id].t));
  sv.forEach((id) => { const r = role[id]; if ((r.t === '아웃사이더' && !ts.has('인사이더')) || (r.t === '인사이더' && !ts.has('아웃사이더')) || (r.t === '추종자' && !ts.has('관심종자'))) r.t = '일반인'; });
  return role;
}

/* ---------------- 기록 (악의, 승리, 킬) : 실명+닉네임으로 불러옴 ---------------- */
const FILE = (process.env.DATA_DIR || '.') + '/stats.json';
let stats = {}, dirty = false;
try { stats = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch {}
setInterval(() => { if (dirty) { dirty = false; try { fs.writeFileSync(FILE, JSON.stringify(stats)); } catch {} } }, 5000);
const st = (p) => { dirty = true; return stats[p.key] || (stats[p.key] = { name: p.name, real: p.real, evil: 0, sw: 0, kw: 0, kills: 0 }); };
const rank = () => Object.values(stats).sort((a, b) => b.evil - a.evil || (b.sw + b.kw) - (a.sw + a.kw)).slice(0, 10);

/* ---------------- 방 관리 (권한 검사와 역할 배정은 모두 서버에서) ---------------- */
const rooms = new Map();
const newCode = () => { let c; do { c = String(Math.floor(Math.random() * 10000)).padStart(4, '0'); } while (rooms.has(c)); return c; };
const clean = (s, n) => String(s || '').trim().slice(0, n);
const killersOf = (r) => Object.keys(r.roles).filter((id) => r.roles[id].k && r.players.has(id));
const note = (r, t) => io.to(r.code).emit('notice', t);

function view(r) {
  const open = r.started && r.mode !== '산나비'; // 산나비만 킬러 비공개
  const seen = new Set(), kinfo = [];
  if (open) killersOf(r).forEach((id) => { const t = r.roles[id].t; if (!seen.has(t)) { seen.add(t); kinfo.push({ t, d: INFO[t] || '' }); } });
  return {
    code: r.code, host: r.host, max: MAX, started: r.started, mode: r.mode, md: MDESC[r.mode] || '', modes: MODES, go: r.go, S: r.S, now: Date.now(),
    ks: open ? killersOf(r) : [], kinfo,
    players: [...r.players].map(([id, p]) => ({ id, name: p.name, real: p.real, dead: p.dead, pub: p.pub, hm: p.hm, bot: p.bot, e: p.key && stats[p.key] ? stats[p.key].evil : 0 })),
  };
}
const push = (r) => io.to(r.code).emit('room', view(r));

function sendRole(r, id) {
  const ro = r.roles[id], open = r.mode !== '산나비', ks = Object.keys(r.roles).filter((i) => r.roles[i].k);
  const m = { t: ro.t, k: ro.k, d: INFO[ro.t] || '', ks: !open && !ro.k ? [] : ks };
  if (open && !ro.k) m.sj = Object.fromEntries(Object.entries(r.roles).filter(([, x]) => !x.k).map(([i, x]) => [i, x.t])); // 생존자끼리는 직업을 앎
  if (open && ro.k) m.jobs = shuffle(Object.values(r.roles).filter((x) => !x.k).map((x) => x.t)); // 킬러는 존재하는 직업 이름만 앎
  io.to(id).emit('role', m);
}

function end(r, side, only) { // only: 지정하면 그 사람들만 승리 (빈 배열이면 승자 없음)
  if (!r.started) return;
  const winners = [...r.players].filter(([id, p]) => { const ro = r.roles[id]; if (!ro) return false; if (only) return only.includes(id); return side === 'k' ? !!ro.k : !ro.k && !p.dead; }).map(([id]) => id);
  winners.forEach((id) => { const p = r.players.get(id); if (!p.key) return; const x = st(p); x.evil += 0.5; if (r.roles[id].k) x.kw++; else x.sw++; }); // 승리 시 악의 +0.5
  const names = winners.map((id) => r.players.get(id).name);
  Object.assign(r, { started: false, mode: null, roles: {}, go: 0, S: 0 });
  r.players.forEach((p) => { p.dead = false; p.pub = null; p.used = false; });
  io.to(r.code).emit('ended', { side, names });
  push(r);
}
function check(r) {
  const alive = [...r.players].filter(([id, p]) => r.roles[id] && !r.roles[id].k && !p.dead).map(([id]) => id);
  if (!alive.length) return end(r, 'k');
  if (alive.length === 1 && r.roles[alive[0]].t === '김솔음') { note(r, '김솔음이 소원권을 사용했습니다!'); return end(r, 's', alive); }
}
function kill(r, id, why) {
  const p = r.players.get(id), ro = r.roles[id]; if (!r.started || !p || !ro || p.dead) return;
  p.dead = true; note(r, p.name + ' 사망' + (why ? ' (' + why + ')' : ''));
  if (!ro.k) killersOf(r).forEach((kid) => { const q = r.players.get(kid); if (q.key) st(q).kills++; if (r.mode !== '산나비') io.to(kid).emit('card', { from: id, t: ro.t }); });
  else if (r.mode === '레이드' || r.mode === '산나비') return end(r, 's'); // 나기/산나비가 죽으면 생존자 승리
  if (ro.t === '관심종자') r.players.forEach((q, i) => { if (r.roles[i] && r.roles[i].t === '추종자' && !q.dead) kill(r, i, '관심종자와 함께'); });
  if (r.mode === '산나비' && (ro.t === '송소령' || ro.t === '백대령')) { // 일반인 중 한 명이 능력을 이어받음
    const c = [...r.players].filter(([i, q]) => !q.dead && r.roles[i].t === '일반인');
    if (c.length) { const ni = c[Math.random() * c.length | 0][0]; r.roles[ni].t = ro.t; sendRole(r, ni); note(r, '누군가가 ' + ro.t + '의 능력을 이어받았습니다.'); }
  }
  if (r.started) check(r);
  push(r);
}
function leave(s) {
  const code = s.data.room; if (!code) return;
  s.leave(code); s.data.room = null;
  const r = rooms.get(code); if (!r) return;
  r.players.delete(s.id);
  const humans = [...r.players].filter(([, p]) => !p.bot);
  if (!humans.length) return void rooms.delete(code);
  if (r.host === s.id) r.host = humans[0][0]; // 방장 자동 위임
  push(r);
}
setInterval(() => rooms.forEach((r) => { // 시간 종료: 살아남은 생존자 승리 (사망자 1명당 +30초)
  if (!r.started) return;
  const dead = [...r.players.values()].filter((p) => p.dead).length;
  if ((Date.now() - r.go) / 1000 >= 30 + r.S * 30 + 30 + 30 * dead) end(r, 's');
}), 1000);

io.on('connection', (s) => {
  const mine = () => rooms.get(s.data.room);
  const asHost = () => { const r = mine(); return r && r.host === s.id ? r : null; };
  const enter = (r, d) => {
    const name = clean(d.name, 12) || '플레이어', real = clean(d.real, 10);
    r.players.set(s.id, { name, real, key: (real + '|' + name).toLowerCase(), dead: false, pub: null, hm: false, used: false });
    s.join(r.code); s.data.room = s.data.room = r.code; st(r.players.get(s.id)); // 같은 실명+닉네임이면 이전 기록 불러옴
  };
  s.on('rank', (ack) => ack(rank()));
  s.on('list', (ack) => ack([...rooms.values()].map((r) => ({ host: r.players.get(r.host).name, n: r.players.size, started: r.started }))));
  s.on('create', (d, ack) => {
    leave(s);
    const r = { code: newCode(), host: s.id, players: new Map(), started: false, mode: null, roles: {}, go: 0, S: 0 };
    rooms.set(r.code, r); enter(r, d || {}); ack({ ok: true, you: s.id, peers: [] }); push(r);
  });
  s.on('join', (d, ack) => {
    d = d || {};
    const r = rooms.get(String(d.code || ''));
    if (!r) return ack({ ok: false, error: '존재하지 않는 방 코드입니다.' });
    if (r.started) return ack({ ok: false, error: '게임이 진행 중인 방에는 들어갈 수 없습니다.' });
    if (r.players.size >= MAX) return ack({ ok: false, error: '방이 가득 찼습니다. (최대 24명)' });
    leave(s);
    const peers = [...r.players].filter(([, p]) => !p.bot).map(([id]) => id);
    enter(r, d); ack({ ok: true, you: s.id, peers }); push(r);
  });

  // 방장(개발자 권한) 전용
  s.on('kick', (id) => {
    const r = asHost(); if (!r || id === s.id || !r.players.has(id)) return;
    if (r.players.get(id).bot) { r.players.delete(id); return push(r); }
    const t = io.sockets.sockets.get(id); if (t) { t.emit('kicked'); leave(t); }
  });
  s.on('transfer', (id) => { const r = asHost(); if (r && r.players.has(id) && !r.players.get(id).bot) { r.host = id; push(r); } });
  s.on('hmute', (id) => { const r = asHost(); if (r && r.players.has(id)) { r.players.get(id).hm = !r.players.get(id).hm; push(r); } });
  s.on('addbot', () => { const r = asHost(); if (!r || r.started || r.players.size >= MAX) return; const n = ++r.bots || (r.bots = 1); r.players.set('bot' + n, { name: 'AI봇' + n, real: '(봇)', bot: true, dead: false, pub: null, hm: false }); push(r); });
  s.on('rmbot', () => { const r = asHost(); if (!r || r.started) return; [...r.players].forEach(([id, p]) => p.bot && r.players.delete(id)); push(r); });
  s.on('devkill', (id) => { const r = asHost(); if (r) kill(r, id, '개발자'); });
  s.on('start', (pick) => {
    const r = asHost(); if (!r) return;
    if (r.started) return end(r, null, []); // 중지: 승자 기록 없음
    const ids = [...r.players.keys()];
    if (ids.length < MIN) return s.emit('toast', '최소 ' + MIN + '명이 필요합니다. (현재 ' + ids.length + '명, 개발자는 AI봇을 추가할 수 있어요)');
    const ok = MODES.filter((m) => deal(m, ids));
    const mode = MODES.includes(pick) ? pick : ok[Math.random() * ok.length | 0];
    if (!ok.includes(mode)) return s.emit('toast', mode + ' 모드는 현재 인원(' + ids.length + '명)으로 시작할 수 없습니다.');
    const wts = {}; r.players.forEach((p, id) => { wts[id] = 1 + (p.key ? st(p).evil : 0); }); // 악의가 높을수록 킬러 확률 증가
    const roles = deal(mode, ids, wts);
    Object.assign(r, { started: true, mode, roles, go: Date.now(), S: ids.filter((id) => !roles[id].k).length });
    r.players.forEach((p, id) => {
      const t = roles[id].t; p.dead = false; p.used = false; p.pub = SURV[t] && SURV[t].p ? t : null; // 공개 직업
      if (roles[id].k && p.key) st(p).evil = 0; // 킬러가 되면 악의 초기화
    });
    ids.forEach((id) => sendRole(r, id));
    push(r);
  });
  s.on('die', () => { const r = mine(), ro = r && r.roles[s.id]; if (r && r.started && ro && !ro.k) kill(r, s.id); });
  s.on('power', (to) => { // 산나비 모드: 송소령 / 백대령
    const r = mine(), ro = r && r.roles[s.id], p = r && r.players.get(s.id), t = r && r.players.get(to);
    if (!r || r.mode !== '산나비' || !r.started || !ro || !p || p.dead || !t || t.dead || to === s.id) return;
    if (ro.t === '송소령') { if (r.roles[to].t === '산나비') kill(r, to, '송소령'); else kill(r, s.id, '송소령이 틀렸습니다'); }
    else if (ro.t === '백대령' && !p.used) { p.used = true; kill(r, to, '백대령'); }
  });
  s.on('signal', ({ to, data }) => { const t = io.sockets.sockets.get(to); if (t && t.data.room && t.data.room === s.data.room) t.emit('signal', { from: s.id, data }); });
  s.on('leave', () => leave(s));
  s.on('disconnect', () => leave(s));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log('http://localhost:' + PORT));
