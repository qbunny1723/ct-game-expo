/* 運算思維期末遊戲園遊會｜府城校區地圖版投票 */
(function () {
  'use strict';
  var CFG = window.VOTE_CONFIG || {};
  var BASE = '../';
  var TOKEN_KEY = 'vote_token';
  var CLASSES = ['MON12', 'MON34', 'TUE12', 'TUE34'];
  var ZINFO = {
    MON12: { place: '彩風廣場', theme: '晨光電路實驗室', label: '週一 1-2 節', c1: '#f08a24', c2: '#fff3df', tint: 'rgba(240,138,36,.13)' },
    MON34: { place: '活力轉角・學生活動中心', theme: '星際指揮站', label: '週一 3-4 節', c1: '#7b5cd6', c2: '#efe9ff', tint: 'rgba(123,92,214,.13)' },
    TUE12: { place: '運動場（左半）', theme: '像素電玩街', label: '週二 1-2 節', c1: '#e0457b', c2: '#ffe6ee', tint: 'rgba(224,69,123,.12)' },
    TUE34: { place: '運動場（右半）', theme: '深海探索基地', label: '週二 3-4 節', c1: '#1f9fc4', c2: '#ddf6fc', tint: 'rgba(31,159,196,.13)' }
  };

  /* ================= 地圖 ================= */
  var W = 3000, H = 2300;
  var CAMPUS = { x: 170, y: 250, w: 2760, h: 1960 };
  var GATE = { x: 0, y: 860, w: 200, h: 120 };          // 正門通道
  var SPAWN = { x: 215, y: 920 };
  var FIELD = { x: 1230, y: 740, w: 1160, h: 620 };
  var ZONES = {
    MON12: { x: 740, y: 466, w: 1560, h: 250 },
    TUE12: { x: 1230, y: 740, w: 580, h: 620 },
    TUE34: { x: 1810, y: 740, w: 580, h: 620 },
    MON34: { x: 1160, y: 1440, w: 680, h: 440 }
  };
  // [名稱, 代號, x, y, w, h, 種類]
  var BUILDINGS = [
    ['雅音樓', 'D', 210, 300, 230, 170, 'orange'],
    ['音樂廳', '', 460, 310, 250, 140, 'orange'],
    ['格致樓', 'C', 740, 320, 380, 120, 'orange'],
    ['原美術館', 'H', 1180, 290, 760, 150, 'orange'],
    ['網球場', '', 1990, 290, 300, 170, 'court'],
    ['警衛室', '', 222, 640, 150, 60, 'gray'],
    ['紅樓', 'A', 430, 770, 320, 430, 'red'],
    ['誠正大樓', 'B', 850, 770, 340, 430, 'red'],
    ['鐘樓', '', 230, 1010, 110, 120, 'tower'],
    ['啟明苑', 'E', 210, 1230, 240, 220, 'yellow'],
    ['思誠樓', 'F', 530, 1290, 100, 250, 'yellow'],
    ['文萃樓', 'G', 660, 1270, 150, 270, 'yellow'],
    ['中山館', 'K', 850, 1270, 280, 250, 'gym'],
    ['文薈樓', 'J', 210, 1520, 300, 280, 'yellow'],
    ['籃球場', '', 650, 1620, 240, 180, 'court'],
    ['排球場', '', 930, 1620, 200, 180, 'court'],
    ['南大柏楊文物館', 'S', 210, 1930, 170, 170, 'pink'],
    ['藝術特區', 'R', 420, 1960, 240, 140, 'pink'],
    ['學生活動中心', 'L', 1250, 1890, 480, 130, 'sky'],
    ['思源樓', 'M', 1880, 1390, 150, 300, 'blue'],
    ['原淑慎樓・靜敬齋', '', 1180, 2070, 620, 100, 'dorm'],
    ['懷遠齋', '', 2090, 1470, 380, 320, 'dorm'],
    ['寰宇齋', '', 2440, 760, 400, 120, 'dorm'],
    ['益友齋', '', 2440, 990, 170, 130, 'dorm'],
    ['輔仁齋', '', 2650, 950, 240, 160, 'dorm'],
    ['機車停車場', '', 2540, 1340, 360, 200, 'park'],
    ['汽車停車場', '', 2540, 1610, 360, 260, 'park'],
    ['司令台', '', 1722, 1352, 152, 72, 'stage']
  ];
  var PAL = {
    orange: ['#f6a14a', '#d9772c'], red: ['#ea5246', '#b9352c'], yellow: ['#f7d750', '#d6ae27'],
    gym: ['#4fb877', '#348f59'], sky: ['#74ccf2', '#3fa2cf'], blue: ['#4693e3', '#2c6fb7'],
    dorm: ['#b05aa8', '#86397f'], pink: ['#f5afc1', '#d7879d'], gray: ['#c3c8cd', '#959ba2'],
    tower: ['#efb944', '#c18e22'], stage: ['#d2cabb', '#a99f8e'], park: ['#b8c6d3', '#b8c6d3'], court: ['#5cbf7a', '#5cbf7a']
  };
  var PLACES = [  // 廣場名稱（只是標字）
    ['雅風庭園', 325, 560], ['阿勒勒廣場', 800, 985], ['南風廣場', 560, 1880], ['活力轉角', 1250, 1430]
  ];

  /* ================= 狀態 ================= */
  var data = {};               // 各班靜態資料
  var stalls = [];             // 攤位
  var obstacles = [];
  var trees = [];
  var me = null;               // 登入者（whoami）
  var st = null;               // 自己班的投票狀態
  var token = load(TOKEN_KEY) || '';
  var guest = false;
  var avatar = load('fair_avatar') || 'boy';
  var playedSet = {}, reviewedSet = {};
  var player = { x: SPAWN.x, y: SPAWN.y, dir: 'right', phase: 0, moving: false };
  var path = [];
  var pendingOpen = null;
  var nearStall = null;
  var curZone = null;
  var zoom = 1;
  var cam = { x: 0, y: 0 };
  var keys = {};
  var started = false;
  var busy = false;
  var leaving = false;
  var exitShownAt = 0;
  var openStall = null;
  var imgs = {};
  var LAYOUT = /layout=1/.test(location.search);   // 只畫地圖底圖（給美術參考用）
  var MAP = new Image();                             // Codex 畫的校園底圖（1500x1150＝地圖的一半大小）
  MAP.onload = function () { MAP.ready = true; };
  if (!LAYOUT) MAP.src = BASE + 'img/fair/map.jpg';
  var MAPHD = new Image();                           // 高解析度版（3000x2300，載完再換上）
  MAPHD.onload = function () { MAPHD.ready = true; };
  if (!LAYOUT) MAP.addEventListener('load', function () { MAPHD.src = BASE + 'img/fair/map_hd.jpg'; });

  var $ = function (s, el) { return (el || document).querySelector(s); };
  function load(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function store(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function inRect(x, y, r) { return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }
  function hit(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }

  /* ================= API ================= */
  function api(action, payload) {
    var body = Object.assign({ action: action }, payload || {});
    return fetch(CFG.apiUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow' })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (!j.ok) throw new Error(j.error || '發生錯誤'); return j; });
  }
  /* 同時很多人送出時後端要排隊：排不到（或連線斷掉）就自動再送，不用學生重按。
     safe＝重送也不會重複計算的動作（評語、試玩）；投票只有確定「還沒處理」才重送 */
  function apiRetry(action, payload, safe) {
    var n = 0;
    function go() {
      return api(action, payload).catch(function (e) {
        var queued = /人數較多/.test(e.message);
        var net = e instanceof TypeError || e instanceof SyntaxError;
        if (n >= 5 || !(queued || (safe && net))) throw (net ? new Error('網路或伺服器忙線，請再按一次') : e);
        n++;
        if (action !== 'played') toast('目前很多人同時送出，正在排隊自動重送（第 ' + n + ' 次），請不要關掉網頁');
        return new Promise(function (ok) { setTimeout(ok, 1000 + Math.random() * 3000); }).then(go);
      });
    }
    return go();
  }
  var stSeq = 0;           // 每次送出就加一；比較早發出的狀態回應不能蓋掉新結果
  var playedPending = {};  // 還在登記的試玩，評語要等它完成才送
  var drafts = {};         // 送出中或送出失敗的評語和星星，關掉攤位再打開還在
  function refresh() {
    if (!me || isStaff() || !me.cls) return Promise.resolve();
    var seq = stSeq, cls = me.cls;
    return api('state', { cls: cls, token: token }).then(function (s) {
      if (seq !== stSeq || busy || !me || me.cls !== cls) return;
      st = s;
      if (!s.me) { logoutLocal(); return; }
      absorbMe(s.me);
      renderHud();
      if (openStall) renderStall();
    }).catch(function () {});  // 定時更新失敗就等下一次，不打擾學生
  }
  function absorbMe(m) {
    if (!m) return;
    me = Object.assign(me || {}, { sid: m.sid, name: m.name, cls: m.role === 'review' ? (me && me.cls) || '' : m.cls, group: m.group, role: m.role || 'student' });
    // 後端存的是新角色（b01–g10）才用；舊的 boy／girl 不算，會請同學重選
    if (AV_ALL.indexOf(m.avatar) >= 0) { avatar = m.avatar; store('fair_avatar', avatar); }
    (m.played || []).forEach(function (k) { playedSet[k] = true; });
    if (m.reviewed) { reviewedSet = {}; m.reviewed.forEach(function (k) { reviewedSet[k] = true; }); }
  }
  /** 攤位狀態：done＝玩過（學生要寫完評語）、todo＝按過試玩但評語還沒寫 */
  function statusOf(s) {
    if (!me || isStaff()) return playedSet[s.key] ? 'done' : '';
    if (reviewedSet[s.key]) return 'done';
    return playedSet[s.key] && (isReviewer() || me.cls === s.cls) && !isOwnStall(s) ? 'todo' : '';
  }
  /** 課外審查員：四個班都能評；走到哪一區（或打開哪一攤），就換成那個班的票數 */
  function isReviewer() { return !!(me && me.role === 'review'); }
  var revStates = {};
  function setReviewCls(c) {
    if (!isReviewer() || !c || me.cls === c) return;
    if (st) revStates[st.cls] = st;
    me.cls = c; st = revStates[c] || null;
    refresh(); renderHud();
  }
  function reviewable(s) { return !!(me && !isStaff() && me.cls === s.cls && !isOwnStall(s)); }
  function logoutLocal() { token = ''; store(TOKEN_KEY, ''); store('fair_avatar', ''); me = null; st = null; revStates = {}; placedFor = null; }

  /* ================= 攤位配置 ================= */
  function layoutStalls() {
    var spots = {
      MON12: rowsOf([[770, 480, 14, 109]], 100),
      MON34: rowsOf([[1180, 1452, 5, 130], [1180, 1588, 5, 130], [1180, 1724, 6, 106]], 100),  // 第 16 攤 P（12/21 新增）
      TUE12: rowsOf([[1300, 815, 5, 96], [1318, 985, 4, 112], [1318, 1155, 4, 112]], 84),
      TUE34: rowsOf([[1836, 815, 5, 96], [1846, 985, 4, 112], [1846, 1155, 4, 112]], 84)
    };
    CLASSES.forEach(function (c) {
      var gs = (data[c] && data[c].groups) || [];
      gs.forEach(function (g, i) {
        var p = spots[c][i];
        if (!p) return;
        var s = { cls: c, g: g, id: g.id, key: c + '-' + g.id, x: p.x, y: p.y, w: p.w, h: 92 };
        s.front = { x: s.x + s.w / 2, y: s.y + s.h + 20 };
        s.counter = { x: s.x + 2, y: s.y + 50, w: s.w - 4, h: 40 };
        stalls.push(s);
        obstacles.push(s.counter);
      });
    });
  }
  function rowsOf(rows, w) {
    var out = [];
    rows.forEach(function (r) { for (var i = 0; i < r[2]; i++) out.push({ x: r[0] + i * r[3], y: r[1], w: w }); });
    return out;
  }
  function buildObstacles() {
    BUILDINGS.forEach(function (b) { obstacles.push({ x: b[2], y: b[3], w: b[4], h: b[5] }); });
  }
  function makeTrees() {
    var seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    var avoid = obstacles.slice().concat([FIELD, GATE,
      { x: 170, y: 870, w: 1080, h: 100 }, { x: 170, y: 700, w: 2760, h: 50 }, { x: 1135, y: 450, w: 100, h: 1760 },
      { x: 1130, y: 1370, w: 1800, h: 80 }, { x: 2390, y: 740, w: 60, h: 1470 }, { x: 750, y: 770, w: 100, h: 430 }]);
    Object.keys(ZONES).forEach(function (k) { avoid.push(ZONES[k]); });
    for (var n = 0; n < 900 && trees.length < 90; n++) {
      var x = CAMPUS.x + 20 + rnd() * (CAMPUS.w - 40), y = CAMPUS.y + 30 + rnd() * (CAMPUS.h - 50);
      var box = { x: x - 34, y: y - 34, w: 68, h: 52 };
      if (avoid.some(function (r) { return hit(box, r); })) continue;
      if (trees.some(function (t) { return Math.abs(t.x - x) < 60 && Math.abs(t.y - y) < 50; })) continue;
      trees.push({ x: x, y: y, r: 22 + rnd() * 10, tone: rnd() });
    }
    // 阿勒勒廣場的黃金雨（阿勃勒）
    for (var i = 0; i < 5; i++) trees.push({ x: 800, y: 810 + i * 88, r: 20, gold: true, tone: 0.5 });
  }

  /* ================= 碰撞與尋路 ================= */
  function walkableArea(x, y) {
    return inRect(x, y, { x: CAMPUS.x + 14, y: CAMPUS.y + 14, w: CAMPUS.w - 28, h: CAMPUS.h - 28 }) || inRect(x, y, GATE);
  }
  function blocked(x, y, pad) {
    pad = pad || 0;
    if (!walkableArea(x - 12 - pad, y) || !walkableArea(x + 12 + pad, y)) return true;
    var f = { x: x - 12 - pad, y: y - 8 - pad, w: 24 + pad * 2, h: 12 + pad * 2 };
    for (var i = 0; i < obstacles.length; i++) if (hit(f, obstacles[i])) return true;
    return false;
  }
  var GS = 20, COLS = Math.ceil(W / GS), ROWS = Math.ceil(H / GS), free = null;
  function buildGrid() {
    free = new Uint8Array(COLS * ROWS);
    for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) free[r * COLS + c] = blocked(c * GS + GS / 2, r * GS + GS / 2, 5) ? 0 : 1;
  }
  function cellOf(x, y) { return { c: Math.max(0, Math.min(COLS - 1, Math.floor(x / GS))), r: Math.max(0, Math.min(ROWS - 1, Math.floor(y / GS))) }; }
  function nearestFree(c, r) {
    if (free[r * COLS + c]) return { c: c, r: r };
    for (var d = 1; d < 40; d++) {
      for (var dr = -d; dr <= d; dr++) for (var dc = -d; dc <= d; dc++) {
        if (Math.abs(dr) !== d && Math.abs(dc) !== d) continue;
        var cc = c + dc, rr = r + dr;
        if (cc >= 0 && rr >= 0 && cc < COLS && rr < ROWS && free[rr * COLS + cc]) return { c: cc, r: rr };
      }
    }
    return null;
  }
  function findPath(tx, ty, who, maxIter) {
    who = who || player;
    var s = cellOf(who.x, who.y), t0 = cellOf(tx, ty);
    var t = nearestFree(t0.c, t0.r);
    var s2 = nearestFree(s.c, s.r);
    if (!t || !s2) return [];
    var start = s2.r * COLS + s2.c, goal = t.r * COLS + t.c;
    var g = new Float32Array(COLS * ROWS).fill(Infinity), from = new Int32Array(COLS * ROWS).fill(-1), closed = new Uint8Array(COLS * ROWS);
    var heap = [];
    function hval(i) { var dc = Math.abs(i % COLS - t.c), dr = Math.abs(Math.floor(i / COLS) - t.r); return Math.max(dc, dr) + 0.414 * Math.min(dc, dr); }
    function push(i, f) { heap.push([f, i]); var k = heap.length - 1; while (k > 0) { var p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; var tmp = heap[p]; heap[p] = heap[k]; heap[k] = tmp; k = p; } }
    function pop() { var top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; var k = 0; for (;;) { var l = 2 * k + 1, r = l + 1, m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; var tmp = heap[m]; heap[m] = heap[k]; heap[k] = tmp; k = m; } } return top; }
    g[start] = 0; push(start, hval(start));
    var found = false, guard = 0;
    while (heap.length && guard++ < (maxIter || 60000)) {
      var cur = pop()[1];
      if (closed[cur]) continue;
      if (cur === goal) { found = true; break; }
      closed[cur] = 1;
      var cc = cur % COLS, cr = Math.floor(cur / COLS);
      for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        var nc = cc + dc, nr = cr + dr;
        if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) continue;
        var ni = nr * COLS + nc;
        if (!free[ni] || closed[ni]) continue;
        if (dr && dc && (!free[cr * COLS + nc] || !free[nr * COLS + cc])) continue;
        var ng = g[cur] + (dr && dc ? 1.414 : 1);
        if (ng < g[ni]) { g[ni] = ng; from[ni] = cur; push(ni, ng + hval(ni)); }
      }
    }
    if (!found) return [];
    var pts = [];
    for (var i = goal; i !== -1 && i !== start; i = from[i]) pts.push({ x: (i % COLS) * GS + GS / 2, y: Math.floor(i / COLS) * GS + GS / 2 });
    pts.reverse();
    if (t0.c === t.c && t0.r === t.r && !blocked(tx, ty)) pts.push({ x: tx, y: ty });
    return smooth(pts, who);
  }
  function los(a, b) {
    var d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.ceil(d / 8);
    for (var i = 1; i <= n; i++) if (blocked(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n, 3)) return false;
    return true;
  }
  function smooth(pts, who) {
    who = who || player;
    var out = [], from = { x: who.x, y: who.y }, i = 0;
    while (i < pts.length) {
      var j = pts.length - 1;
      while (j > i && !los(from, pts[j])) j--;
      out.push(pts[j]); from = pts[j]; i = j + 1;
    }
    return out;
  }

  /* ================= 畫面 ================= */
  var cv = $('#world'), ctx = cv.getContext('2d'), dpr = 1, vw = 0, vh = 0;
  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    vw = window.innerWidth; vh = window.innerHeight;
    cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
    cv.style.width = vw + 'px'; cv.style.height = vh + 'px';
    if (!started) zoom = vw < 700 ? 0.62 : 1;
  }
  // 鏡頭：平常跟著角色；用滑鼠／手指拖曳地圖時改成自由看（camFree），角色一走動就滑回角色身上
  var camFree = null, camReturn = false;
  function clampCam(x, y) {
    var viewW = vw / zoom, viewH = vh / zoom;
    return {
      x: viewW >= W ? (W - viewW) / 2 : Math.max(0, Math.min(W - viewW, x)),
      y: viewH >= H ? (H - viewH) / 2 : Math.max(0, Math.min(H - viewH, y))
    };
  }
  function updateCam() {
    if (LAYOUT) { zoom = vw / W; cam.x = 0; cam.y = 0; return; }
    if (camFree) { camFree = clampCam(camFree.x, camFree.y); cam.x = camFree.x; cam.y = camFree.y; return; }
    var f = clampCam(player.x - vw / zoom / 2, player.y - 30 - vh / zoom / 2);
    if (camReturn) {
      cam.x += (f.x - cam.x) * 0.16; cam.y += (f.y - cam.y) * 0.16;
      if (Math.abs(f.x - cam.x) < 1 && Math.abs(f.y - cam.y) < 1) camReturn = false;
      return;
    }
    cam.x = f.x; cam.y = f.y;
  }
  function camToPlayer() { if (camFree) { camFree = null; camReturn = true; } }
  function rr(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function text(t, x, y, size, color, weight, align, stroke) {
    ctx.font = (weight || 800) + ' ' + size + 'px "Noto Sans TC", sans-serif';
    ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    if (stroke) { ctx.lineWidth = Math.max(3, size / 4); ctx.strokeStyle = stroke; ctx.lineJoin = 'round'; ctx.strokeText(t, x, y); }
    ctx.fillStyle = color; ctx.fillText(t, x, y);
  }
  function fit(t, max, size) {
    ctx.font = '800 ' + size + 'px "Noto Sans TC", sans-serif';
    if (ctx.measureText(t).width <= max) return t;
    while (t.length > 1 && ctx.measureText(t + '…').width > max) t = t.slice(0, -1);
    return t + '…';
  }

  function drawGround(t) {
    if (MAP.ready) {
      // 只畫畫面看得到的那一塊（手機上比較順）
      var im = MAPHD.ready ? MAPHD : MAP, k = im.width / W;
      var vx = Math.max(0, cam.x - 4), vy = Math.max(0, cam.y - 4);
      var vw2 = Math.min(W - vx, vw / zoom + 8), vh2 = Math.min(H - vy, vh / zoom + 8);
      ctx.drawImage(im, vx * k, vy * k, vw2 * k, vh2 * k, vx, vy, vw2, vh2);
      text('樹林街二段', 85, 620, 26, '#6f7780', 800, 'center', 'rgba(255,255,255,.7)');
      text('南門路', 1300, 2240, 24, '#6f7780', 800, 'center', 'rgba(255,255,255,.7)');
      CLASSES.forEach(function (c) { drawZoneGround(c, t); drawBunting(c, t); });
      PLACES.forEach(function (p) { text(p[0], p[1], p[2], 22, '#7a6a48', 800, 'center', 'rgba(255,255,255,.8)'); });
      drawGate(t);
      return;
    }
    // 校外：街道與街廓
    ctx.fillStyle = '#d9dde1'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#e8eaed';
    [[200, 30, 900, 170], [1180, 30, 1000, 170], [2260, 30, 700, 170], [2960, 250, 40, 1960], [200, 2240, 1200, 60], [1500, 2240, 1400, 60]].forEach(function (b) { rr(b[0], b[1], b[2], b[3], 18); ctx.fill(); });
    text('樹林街二段', 85, 620, 26, '#8a9099', 800, 'center');
    text('南門路', 1300, 2225, 24, '#8a9099');
    text('五妃街', 2945, 1150, 22, '#8a9099');
    // 校園地面
    ctx.fillStyle = '#efe7d3'; rr(CAMPUS.x, CAMPUS.y, CAMPUS.w, CAMPUS.h, 24); ctx.fill();
    ctx.fillStyle = '#efe7d3'; ctx.fillRect(GATE.x, GATE.y, GATE.w + 10, GATE.h);
    // 草地
    ctx.fillStyle = '#cfe3b0';
    [[190, 470, 270, 150], [190, 1140, 240, 80], [2050, 1820, 460, 370], [2460, 1890, 450, 300], [190, 2110, 230, 90], [880, 1840, 280, 220]].forEach(function (b) { rr(b[0], b[1], b[2], b[3], 30); ctx.fill(); });
    // 步道
    ctx.fillStyle = '#e4d9bf';
    [[0, 880, 1250, 80], [180, 704, 2740, 40], [1140, 450, 90, 1750], [1130, 1376, 1790, 70], [2392, 740, 50, 1460], [750, 770, 100, 430], [480, 1820, 400, 120]].forEach(function (b) { ctx.fillRect(b[0], b[1], b[2], b[3]); });
    // 圍牆
    ctx.strokeStyle = '#b9ad93'; ctx.lineWidth = 6; rr(CAMPUS.x, CAMPUS.y, CAMPUS.w, CAMPUS.h, 24); ctx.stroke();
    ctx.fillStyle = '#efe7d3'; ctx.fillRect(CAMPUS.x - 6, GATE.y, 14, GATE.h);
    // 運動場
    drawField();
    // 各區地面與彩旗
    CLASSES.forEach(function (c) { drawZoneGround(c, t); if (!LAYOUT) drawBunting(c, t); });
    if (!LAYOUT) PLACES.forEach(function (p) { text(p[0], p[1], p[2], 22, '#9b8b66', 800, 'center', 'rgba(255,255,255,.6)'); });
    if (!LAYOUT) drawGate(t);
  }
  function drawField() {
    var f = FIELD;
    ctx.fillStyle = '#c8553d'; rr(f.x, f.y, f.w, f.h, f.h / 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2;
    for (var i = 1; i <= 4; i++) { rr(f.x + i * 13, f.y + i * 13, f.w - i * 26, f.h - i * 26, f.h / 2 - i * 13); ctx.stroke(); }
    ctx.fillStyle = '#8fcf6e'; rr(f.x + 66, f.y + 66, f.w - 132, f.h - 132, f.h / 2 - 66); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.12)';
    for (var s = 0; s < 10; s++) if (s % 2) ctx.fillRect(f.x + 66 + s * (f.w - 132) / 10, f.y + 66, (f.w - 132) / 10, f.h - 132);
  }
  function drawZoneGround(c, t) {
    var z = ZONES[c], info = ZINFO[c];
    ctx.fillStyle = info.tint; rr(z.x, z.y, z.w, z.h, 22); ctx.fill();
    ctx.setLineDash([14, 10]); ctx.strokeStyle = info.c1; ctx.globalAlpha = 0.55; ctx.lineWidth = 4;
    rr(z.x + 3, z.y + 3, z.w - 6, z.h - 6, 20); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
  }
  function drawBunting(c, t) {
    var z = ZONES[c], info = ZINFO[c];
    var lines = c === 'MON12' ? [[z.x + 20, z.y + 132, z.x + z.w - 20, z.y + 132]]
      : c === 'MON34' ? [[z.x + 10, z.y + 116, z.x + z.w - 10, z.y + 116], [z.x + 10, z.y + 252, z.x + z.w - 10, z.y + 252], [z.x + 10, z.y + 388, z.x + z.w - 10, z.y + 388]]
      : [[z.x + 70, z.y + 172, z.x + z.w - 70, z.y + 172], [z.x + 70, z.y + 342, z.x + z.w - 70, z.y + 342], [z.x + 70, z.y + 512, z.x + z.w - 70, z.y + 512]];
    var cols = [info.c1, '#ffd23f', '#ffffff', '#4cc3ff', '#ff6b6b'];
    lines.forEach(function (l, li) {
      var n = Math.floor((l[2] - l[0]) / 28);
      ctx.strokeStyle = 'rgba(80,60,40,.5)'; ctx.lineWidth = 1.5; ctx.beginPath();
      for (var i = 0; i <= n; i++) { var x = l[0] + i * 28, sag = Math.sin(i / n * Math.PI) * 14; if (i) ctx.lineTo(x, l[1] + sag); else ctx.moveTo(x, l[1] + sag); }
      ctx.stroke();
      for (var j = 0; j < n; j++) {
        var x0 = l[0] + j * 28 + 4, y0 = l[1] + Math.sin((j + 0.3) / n * Math.PI) * 14, sw = Math.sin(t / 500 + j + li) * 2;
        ctx.fillStyle = cols[(j + li) % cols.length];
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + 18, y0); ctx.lineTo(x0 + 9 + sw, y0 + 18); ctx.closePath(); ctx.fill();
      }
    });
  }
  function drawZoneSign(c) {
    var z = ZONES[c], info = ZINFO[c];
    var pos = { MON12: [z.x + 40, z.y + z.h - 30], MON34: [z.x + z.w - 60, z.y + z.h - 30], TUE12: [z.x + 290, z.y + 16], TUE34: [z.x + 290, z.y + 16] }[c];
    var x = pos[0], y = pos[1];
    var label = c + '｜' + info.place, w = 0;
    ctx.font = '900 20px "Noto Sans TC", sans-serif'; w = ctx.measureText(label).width + 36;
    if (c === 'MON12') x += w / 2; if (c === 'MON34') x -= w / 2 - 40;
    ctx.fillStyle = 'rgba(0,0,0,.18)'; rr(x - w / 2 + 3, y - 18 + 4, w, 38, 10); ctx.fill();
    ctx.fillStyle = info.c1; rr(x - w / 2, y - 18, w, 38, 10); ctx.fill();
    text(label, x, y + 1, 20, '#fff', 900);
    if (me && !isReviewer() && me.cls === c) text('★ 你的班級', x, y - 34, 16, info.c1, 900, 'center', '#fff');
  }
  function drawGate(t) {
    var x = 130, y = GATE.y;
    ctx.fillStyle = '#7a5b3a'; ctx.fillRect(x, y - 30, 14, GATE.h + 40); ctx.fillRect(x + 6, y - 30, 14, 0);
    ctx.fillRect(x, y + GATE.h - 4, 14, 14);
    ctx.fillStyle = '#c0392b'; rr(x - 40, y - 74, 100, 44, 10); ctx.fill();
    text('正門', x + 10, y - 58, 18, '#fff', 900);
    text('出口', x + 10, y - 40, 12, '#ffe7a3', 800);
    // 進場拱門
    ctx.fillStyle = '#e74c3c'; ctx.fillRect(222, y - 60, 12, 120); ctx.fillRect(398, y - 60, 12, 120);
    ctx.fillStyle = '#ffcf3f'; rr(196, y - 130, 240, 80, 14); ctx.fill();
    ctx.strokeStyle = '#e74c3c'; ctx.lineWidth = 4; rr(196, y - 130, 240, 80, 14); ctx.stroke();
    ctx.fillStyle = '#c8102e'; rr(206, y - 124, 220, 28, 9); ctx.fill();
    text('臺南大學 128 週年校慶', 316, y - 109, 16, '#ffe9a8', 900);
    text('期末遊戲園遊會', 316, y - 75, 23, '#9b2c1f', 900);
    for (var i = 0; i < 6; i++) {
      var lx = 246 + i * 28, ly = y - 44 + Math.sin(t / 400 + i) * 2;
      ctx.fillStyle = '#e74c3c'; ctx.beginPath(); ctx.ellipse(lx, ly, 9, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffcf3f'; ctx.fillRect(lx - 5, ly - 13, 10, 3);
    }
  }

  /* ----- 128 週年校慶大看板（立在司令台上） ----- */
  var BOARD = { x: 1810, y: 728, w: 320, h: 82 };    // 運動場北邊、彩風廣場攤位下方的空地；x＝中心，y＝支架底
  function drawBoard(t) {
    var cx = BOARD.x, by = BOARD.y, w = BOARD.w, h = BOARD.h, top = by - 22 - h, L = cx - w / 2;
    ctx.fillStyle = 'rgba(40,30,20,.22)'; rr(L + 10, top + 12, w, h, 12); ctx.fill();          // 影子
    ctx.fillStyle = '#6b5a48'; ctx.fillRect(cx - w / 2 + 40, top + h - 6, 10, 28); ctx.fillRect(cx + w / 2 - 50, top + h - 6, 10, 28);  // 支架
    var g = ctx.createLinearGradient(0, top, 0, top + h);
    g.addColorStop(0, '#c8102e'); g.addColorStop(1, '#8e0c22');
    ctx.fillStyle = g; rr(L, top, w, h, 12); ctx.fill();
    ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 5; rr(L, top, w, h, 12); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,211,77,.55)'; ctx.lineWidth = 2; rr(L + 8, top + 8, w - 16, h - 16, 8); ctx.stroke();
    text('國立臺南大學', cx, top + 19, 16, '#ffe9a8', 900);
    // 128 會閃一下金光
    var glow = 0.5 + 0.5 * Math.sin(t / 500);
    ctx.save(); ctx.shadowColor = 'rgba(255,220,90,' + (0.4 + glow * 0.5) + ')'; ctx.shadowBlur = 10 + glow * 10;
    text('128', cx - 70, top + 52, 38, '#ffd34d', 900, 'center', '#7a0a1c');
    ctx.restore();
    text('週年校慶', cx + 42, top + 54, 27, '#fff', 900, 'center', '#7a0a1c');
    // 兩邊的彩球
    [L + 18, L + w - 18].forEach(function (bx, i) {
      var sy = top + 6 + Math.sin(t / 450 + i * 2) * 2;
      ctx.fillStyle = i ? '#ffcf3f' : '#ff7aa8'; ctx.beginPath(); ctx.arc(bx, sy, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(bx - 4, sy - 4, 4, 0, Math.PI * 2); ctx.fill();
    });
  }

  /* ----- 灑花和氣球（螢幕上一直飄） ----- */
  var FX = { on: true, conf: [], balloons: [], last: 0 };
  var CONF_COLORS = ['#ff4d6d', '#ffcf3f', '#3ec1d3', '#7b5cd6', '#f08a24', '#4cd07d', '#ff8fc7'];
  var BAL_COLORS = ['#ff4d6d', '#ffcf3f', '#3ec1d3', '#a77bff', '#ff9a3c', '#4cd07d'];
  try { if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) FX.on = false; } catch (e) {}
  if (load('fair_fx') === 'off') FX.on = false; else if (load('fair_fx') === 'on') FX.on = true;
  function setFx(on) {
    FX.on = on; store('fair_fx', on ? 'on' : 'off');
    if (!on) { FX.conf = []; FX.balloons = []; FX.last = 0; }
    var b = $('#fxBtn'); if (!b) return;
    b.classList.toggle('off', !on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.innerHTML = (on ? '🎉' : '🚫') + '<span>灑花：' + (on ? '開' : '關') + '</span>';
  }
  function fxConf(top) {
    return { x: Math.random() * vw, y: top ? -10 - Math.random() * vh : Math.random() * vh, vy: 40 + Math.random() * 50, vx: -15 + Math.random() * 30,
      r: Math.random() * 6.28, vr: -4 + Math.random() * 8, s: 9 + Math.random() * 6, c: CONF_COLORS[(Math.random() * CONF_COLORS.length) | 0], sw: Math.random() * 6.28 };
  }
  function fxBalloon(start) {
    return { x: 20 + Math.random() * (vw - 40), y: start ? vh * (0.3 + Math.random() * 0.9) : vh + 60, vy: 28 + Math.random() * 22,
      s: 16 + Math.random() * 8, c: BAL_COLORS[(Math.random() * BAL_COLORS.length) | 0], ph: Math.random() * 6.28 };
  }
  function drawFx(t, dt) {
    if (!FX.on || !vw) return;
    var nConf = vw < 700 ? 50 : 90, nBal = vw < 700 ? 5 : 8;
    while (FX.conf.length < nConf) FX.conf.push(fxConf(FX.conf.length > 0 && FX.last > 0));
    while (FX.balloons.length < nBal) FX.balloons.push(fxBalloon(FX.last === 0));
    FX.last = t;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    FX.balloons.forEach(function (b, i) {
      b.y -= b.vy * dt; var x = b.x + Math.sin(t / 900 + b.ph) * 14;
      if (b.y < -b.s * 4) FX.balloons[i] = fxBalloon(false);
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = 'rgba(80,70,60,.55)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, b.y + b.s * 1.2);
      ctx.quadraticCurveTo(x + Math.sin(t / 400 + b.ph) * 8, b.y + b.s * 2.2, x, b.y + b.s * 3.4); ctx.stroke();
      ctx.fillStyle = b.c; ctx.beginPath(); ctx.ellipse(x, b.y, b.s * 0.85, b.s * 1.1, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x - 3, b.y + b.s * 1.2); ctx.lineTo(x + 3, b.y + b.s * 1.2); ctx.lineTo(x, b.y + b.s * 1.05); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(x - b.s * 0.3, b.y - b.s * 0.4, b.s * 0.2, b.s * 0.32, -0.5, 0, Math.PI * 2); ctx.fill();
    });
    FX.conf.forEach(function (c, i) {
      c.y += c.vy * dt; c.x += (c.vx + Math.sin(t / 600 + c.sw) * 20) * dt; c.r += c.vr * dt;
      if (c.y > vh + 12) FX.conf[i] = fxConf(true), FX.conf[i].y = -10;
      ctx.globalAlpha = 0.9; ctx.fillStyle = c.c;
      ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.r); ctx.scale(1, Math.abs(Math.cos(c.r * 1.3)) + 0.15);
      ctx.fillRect(-c.s / 2, -c.s / 3, c.s, c.s * 0.66); ctx.restore();
    });
    ctx.globalAlpha = 1;
  }

  /* ----- 聖誕老公公坐麋鹿雪橇從天空飛過（只在播聖誕音樂時） ----- */
  // 開聖誕音樂 6 秒後第一次飛過，之後每 2 分鐘一次；每次約 14 秒，左右輪流
  var SANTA = { img: new Image(), active: false, next: 0, dir: -1, t0: 0, y0: 0, trail: [], EVERY: 120000, DUR: 14000 };
  SANTA.img.onload = function () { SANTA.img.ready = true; };
  function drawSanta(t, dt) {
    var xmas = window.FairMusic && FairMusic.on && FairMusic.song === 'xmas';
    if (!xmas) { SANTA.active = false; SANTA.next = 0; }
    else {
      if (!SANTA.img.src) SANTA.img.src = BASE + 'img/fair/santa_sleigh.png';
      if (!SANTA.next) SANTA.next = t + 6000;
      if (!SANTA.active && t >= SANTA.next && SANTA.img.ready && !anyDialog()) {
        SANTA.active = true; SANTA.t0 = t; SANTA.dir = -SANTA.dir; SANTA.y0 = Math.max(130 + Math.min(420, vw * 0.6) / 3 * 0.6, vh * (0.2 + Math.random() * 0.12));  // 對話框不要碰到上面的按鈕列
      }
    }
    if (!SANTA.active && !SANTA.trail.length) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var w = Math.min(420, vw * 0.6), h = w / 3, x = 0, y = 0, d = SANTA.dir;
    if (SANTA.active) {
      var p = (t - SANTA.t0) / SANTA.DUR;
      if (p >= 1) { SANTA.active = false; SANTA.next = t + SANTA.EVERY; }
      x = d > 0 ? -w * 0.6 + (vw + w * 1.2) * p : vw + w * 0.6 - (vw + w * 1.2) * p;
      y = SANTA.y0 + Math.sin(p * Math.PI * 2) * 22 - p * 30 + Math.sin(t / 170) * 3;
      // 雪橇後面撒金色星星
      for (var k = 0; k < 2; k++) SANTA.trail.push({ x: x - d * w * 0.42 + (Math.random() - 0.5) * 16, y: y + h * 0.15 + (Math.random() - 0.5) * 16,
        vx: -d * (10 + Math.random() * 20), vy: 15 + Math.random() * 25, life: 1, s: 3 + Math.random() * 4, c: Math.random() < 0.6 ? '#ffd84a' : '#ffffff' });
    }
    SANTA.trail = SANTA.trail.filter(function (s) {
      s.life -= dt / 1.4; if (s.life <= 0) return false;
      s.x += s.vx * dt; s.y += s.vy * dt;
      ctx.globalAlpha = Math.min(1, s.life * 1.5); ctx.fillStyle = s.c;
      var r = s.s * (0.6 + s.life * 0.4);
      ctx.beginPath(); ctx.moveTo(s.x, s.y - r); ctx.lineTo(s.x + r * 0.3, s.y - r * 0.3); ctx.lineTo(s.x + r, s.y); ctx.lineTo(s.x + r * 0.3, s.y + r * 0.3);
      ctx.lineTo(s.x, s.y + r); ctx.lineTo(s.x - r * 0.3, s.y + r * 0.3); ctx.lineTo(s.x - r, s.y); ctx.lineTo(s.x - r * 0.3, s.y - r * 0.3); ctx.closePath(); ctx.fill();
      return true;
    });
    ctx.globalAlpha = 1;
    if (!SANTA.active) return;
    ctx.save(); ctx.translate(x, y); ctx.rotate(-0.04 * d + Math.sin(t / 400) * 0.02); if (d < 0) ctx.scale(-1, 1);
    ctx.drawImage(SANTA.img, -w / 2, -h / 2, w, h);
    ctx.restore();
    var pp = (t - SANTA.t0) / SANTA.DUR;
    if (pp > 0.3 && pp < 0.7) {   // 「聖誕快樂！」對話框，跟著雪橇（聖誕老公公那一端）
      var bx = x - d * w * 0.28, by = y - h * 0.62, msg = '🎅 聖誕快樂！';
      ctx.font = '900 15px "Noto Sans TC", sans-serif';
      var tw = ctx.measureText(msg).width + 20;
      ctx.globalAlpha = Math.min(1, (0.7 - pp) * 12, (pp - 0.3) * 12);
      ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(180,30,40,.5)'; ctx.lineWidth = 2;
      rr(bx - tw / 2, by - 15, tw, 30, 15); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(bx - 6, by + 14); ctx.lineTo(bx, by + 23); ctx.lineTo(bx + 6, by + 14); ctx.fill();
      text(msg, bx, by, 15, '#c0262d', 900, 'center');
      ctx.globalAlpha = 1;
    }
  }
  window.fairSantaNow = function () { SANTA.next = 1; };   // 測試用：下一格就飛

  function drawBuilding(b) {
    var name = b[0], code = b[1], x = b[2], y = b[3], w = b[4], h = b[5], kind = b[6], p = PAL[kind];
    if (kind === 'court') {
      ctx.fillStyle = '#5cbf7a'; rr(x, y, w, h, 8); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.strokeRect(x + 16, y + 16, w - 32, h - 32);
      ctx.beginPath(); ctx.moveTo(x + w / 2, y + 16); ctx.lineTo(x + w / 2, y + h - 16); ctx.stroke();
      ctx.strokeStyle = '#8a9a8f'; ctx.lineWidth = 3; ctx.setLineDash([4, 5]); rr(x, y, w, h, 8); ctx.stroke(); ctx.setLineDash([]);
      text(name, x + w / 2, y + h / 2, 22, '#fff', 900, 'center', 'rgba(40,90,50,.55)');
      return;
    }
    if (kind === 'park') {
      ctx.fillStyle = '#c9d3dc'; rr(x, y, w, h, 10); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      for (var i = 1; i < 8; i++) { ctx.beginPath(); ctx.moveTo(x + i * w / 8, y + 10); ctx.lineTo(x + i * w / 8, y + h * 0.35); ctx.stroke(); }
      ctx.fillStyle = '#2f7fd1'; ctx.beginPath(); ctx.arc(x + 40, y + h - 40, 22, 0, Math.PI * 2); ctx.fill();
      text('P', x + 40, y + h - 39, 26, '#fff', 900);
      text(name, x + w / 2 + 20, y + h - 40, 20, '#5d6873', 800);
      return;
    }
    var d = kind === 'stage' ? 14 : 34;
    ctx.fillStyle = 'rgba(60,45,20,.18)'; rr(x + 8, y + 10, w, h, 8); ctx.fill();
    ctx.fillStyle = p[1]; rr(x, y, w, h, 8); ctx.fill();               // 牆面
    ctx.fillStyle = p[0]; rr(x, y - d, w, h, 8); ctx.fill();            // 屋頂
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 3; rr(x + 8, y - d + 8, w - 16, h - 16, 6); ctx.stroke();
    // 窗戶
    if (kind !== 'stage') {
      ctx.fillStyle = 'rgba(255,255,255,.55)';
      for (var wx = x + 14; wx < x + w - 20; wx += 26) ctx.fillRect(wx, y + h - d + 8, 14, d - 16);
    }
    var cx = x + w / 2, cy = kind === 'stage' ? y - 22 : y - d + h / 2;
    var size = Math.min(26, Math.max(15, w / (name.length + 1.5)));
    // 建築代號（A、B…）不畫，避免和攤位組別搞混
    text(name, cx, cy, size, '#fff', 900, 'center', 'rgba(0,0,0,.28)');
  }

  function drawBuildingLabel(b) {
    var name = b[0], x = b[2], y = b[3], w = b[4], h = b[5], kind = b[6];
    if (kind === 'park') { text(name, x + w / 2 + 20, y + h - 40, 20, '#4f5b67', 800, 'center', 'rgba(255,255,255,.8)'); return; }
    var d = kind === 'court' ? 0 : kind === 'stage' ? 14 : 34;
    var size = Math.min(24, Math.max(15, w / (name.length + 2)));
    ctx.font = '900 ' + size + 'px "Noto Sans TC", sans-serif';
    var tw = ctx.measureText(name).width + size * 1.1, cx = x + w / 2, cy = kind === 'stage' ? y - 22 : y - d + h / 2;
    ctx.fillStyle = 'rgba(43,36,24,.62)'; rr(cx - tw / 2, cy - size * 0.85, tw, size * 1.7, size * 0.85); ctx.fill();
    text(name, cx, cy + 1, size, '#fff', 900);
  }
  function thumb(s) {
    var k = s.key;
    if (!imgs[k]) {
      var im = new Image();
      im.onload = function () { im.ready = true; };
      im.src = BASE + 'img/fair/' + s.cls + '_' + s.id + '.jpg';
      imgs[k] = im;
    }
    return imgs[k].ready ? imgs[k] : null;
  }
  function hasGame(g) { return !!(g.render || g.altSite); }
  function myVotes(s) { return (st && st.me && s.cls === st.cls && st.me.myVotes[s.id]) || 0; }
  function isOwnStall(s) { return me && me.cls === s.cls && me.group === s.id; }

  function drawStall(s, t) {
    var x = s.x, y = s.y, w = s.w, info = ZINFO[s.cls];
    var near = nearStall === s;
    ctx.fillStyle = 'rgba(60,45,20,.2)'; ctx.beginPath(); ctx.ellipse(x + w / 2, y + 92, w / 2 + 4, 9, 0, 0, Math.PI * 2); ctx.fill();
    // 柱子
    ctx.fillStyle = '#8a6a48'; ctx.fillRect(x + 4, y + 10, 5, 80); ctx.fillRect(x + w - 9, y + 10, 5, 80);
    // 招牌（封面）
    ctx.fillStyle = '#fffdf6'; rr(x + 8, y + 16, w - 16, 40, 4); ctx.fill();
    var im = thumb(s);
    if (im) {
      var bw = w - 20, bh = 36, r = Math.max(bw / im.width, bh / im.height), sw = bw / r, sh = bh / r;
      ctx.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, x + 10, y + 18, bw, bh);
    }
    // 櫃台
    ctx.fillStyle = '#d9a066'; rr(x + 2, y + 54, w - 4, 36, 5); ctx.fill();
    ctx.fillStyle = '#e9b97f'; ctx.fillRect(x + 2, y + 54, w - 4, 7);
    ctx.fillStyle = info.c1; rr(x + 8, y + 64, w - 16, 22, 5); ctx.fill();
    var label = s.id + ' ' + s.g.game;
    text(fit(label, w - 22, 13), x + w / 2, y + 75.5, 13, '#fff', 900);
    // 遮雨棚
    var n = Math.max(4, Math.round(w / 16)), sw2 = w / n;
    for (var i = 0; i < n; i++) {
      ctx.fillStyle = i % 2 ? '#fff' : info.c1;
      ctx.fillRect(x + i * sw2, y, sw2 + 0.5, 14);
      ctx.beginPath(); ctx.arc(x + i * sw2 + sw2 / 2, y + 14, sw2 / 2, 0, Math.PI); ctx.fill();
    }
    // 組別大字
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + w / 2, y - 6, 15, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = info.c1; ctx.lineWidth = 3; ctx.stroke();
    text(s.id, x + w / 2, y - 5, 17, info.c1, 900);
    if (near) {
      ctx.strokeStyle = '#ffcf3f'; ctx.lineWidth = 4 + Math.sin(t / 150) * 1.5; rr(x - 6, y - 26, w + 12, 124, 12); ctx.stroke();
    }
    // 標記
    var tags = [];
    if (isOwnStall(s)) tags.push(['★ 你的組', '#ffcf3f', '#6b4a00']);
    var stt = statusOf(s);
    if (stt === 'done') tags.push([hasGame(s.g) ? '✔ 已玩過' : '✔ 已逛過', '#2fbf71', '#fff']);
    else if (stt === 'todo') tags.push(['✎ 待寫評語', '#ff9f1c', '#fff']);
    else if (!hasGame(s.g)) tags.push(['準備中', '#9aa3ad', '#fff']);
    var mv = myVotes(s);
    if (mv) tags.push(['❤×' + mv, '#ff4d6d', '#fff']);
    var tx = x + w / 2, ty = y - 34 - (tags.length - 1) * 0;
    var widths = tags.map(function (tg) { ctx.font = '900 12px "Noto Sans TC", sans-serif'; return ctx.measureText(tg[0]).width + 14; });
    var total = widths.reduce(function (a, b) { return a + b + 4; }, -4), cx = tx - total / 2;
    tags.forEach(function (tg, i) {
      ctx.fillStyle = tg[1]; rr(cx, ty - 10, widths[i], 20, 10); ctx.fill();
      text(tg[0], cx + widths[i] / 2, ty + 0.5, 12, tg[2], 900);
      cx += widths[i] + 4;
    });
  }

  function drawTree(tr) {
    ctx.fillStyle = 'rgba(40,60,20,.18)'; ctx.beginPath(); ctx.ellipse(tr.x + 6, tr.y + 4, tr.r, tr.r * 0.45, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a6440'; ctx.fillRect(tr.x - 4, tr.y - 18, 8, 20);
    var c1 = tr.gold ? '#f2c230' : (tr.tone > 0.5 ? '#5aa857' : '#6cb85e'), c2 = tr.gold ? '#ffe066' : '#8fd477';
    ctx.fillStyle = c1; ctx.beginPath(); ctx.arc(tr.x, tr.y - 30, tr.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = c2; ctx.beginPath(); ctx.arc(tr.x - tr.r * 0.3, tr.y - 30 - tr.r * 0.3, tr.r * 0.5, 0, Math.PI * 2); ctx.fill();
  }

  /* ----- 角色 ----- */
  // Codex 畫的角色圖：4 格依序為 正面、朝左、朝右、背面
  // 主角 20 個（b01–b10 男生、g01–g10 女生）；路人用這 20 個＋n01–n42 專屬角色
  function ids(p, n) { var a = []; for (var i = 1; i <= n; i++) a.push(p + (i < 10 ? '0' : '') + i); return a; }
  var AV_BOYS = ids('b', 10), AV_GIRLS = ids('g', 10), AV_ALL = AV_BOYS.concat(AV_GIRLS);
  var NPC_KINDS = AV_ALL.concat(ids('n', 42));
  var SPR = {};
  function spr(k) {
    if (SPR[k]) return SPR[k];
    var im = new Image();
    im.onload = function () { im.ready = true; if (started && k === avatar) drawFace(); };
    im.src = BASE + 'img/fair/chars/' + k + '.png';
    return (SPR[k] = im);
  }
  function normAvatar(a) { return AV_ALL.indexOf(a) >= 0 ? a : a === 'girl' ? 'g01' : 'b01'; }
  avatar = normAvatar(avatar);
  function drawSprite(c, x, y, kind, dir, phase, moving, scale) {
    var im = spr(kind);
    if (!im || !im.ready) return false;
    var i = { down: 0, left: 1, right: 2, up: 3 }[dir] || 0;
    var cw = im.width / 4, ch = im.height, Hh = 84 * (scale || 1), Ww = cw / ch * Hh;
    var bob = moving ? -Math.abs(Math.sin(phase)) * 4 : 0, tilt = moving ? Math.sin(phase) * 0.07 : 0;
    c.save();
    c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(x, y, 17 * (scale || 1), 5 * (scale || 1), 0, 0, Math.PI * 2); c.fill();
    c.translate(x, y + bob); c.rotate(tilt);
    c.drawImage(im, i * cw, 0, cw, ch, -Ww / 2, -Hh, Ww, Hh);
    c.restore();
    return true;
  }
  function drawChar(c, x, y, kind, dir, phase, moving, scale) {
    if (drawSprite(c, x, y, kind, dir, phase, moving, scale)) return;
    c.save(); c.translate(x, y); c.scale(scale || 1, scale || 1);
    var bob = moving ? Math.abs(Math.sin(phase)) * -3 : 0, sw = moving ? Math.sin(phase) * 5 : 0;
    var girl = String(kind).charAt(0) === 'g';
    c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(0, 0, 15, 5, 0, 0, Math.PI * 2); c.fill();
    // 腿
    c.fillStyle = girl ? '#f3cfae' : '#2d3e6b';
    c.fillRect(-8, -16 + bob, 6, 14 + sw * 0.4); c.fillRect(2, -16 + bob, 6, 14 - sw * 0.4);
    c.fillStyle = '#3a2a22'; c.fillRect(-9, -3 + bob + sw * 0.4, 8, 4); c.fillRect(1, -3 + bob - sw * 0.4, 8, 4);
    c.translate(0, bob);
    // 身體
    if (girl) {
      c.fillStyle = '#f26d8f'; c.beginPath(); c.moveTo(-12, -16); c.lineTo(12, -16); c.lineTo(8, -34); c.lineTo(-8, -34); c.closePath(); c.fill();
      c.fillStyle = '#ffffff'; c.fillRect(-8, -38, 16, 6);
    } else {
      c.fillStyle = '#3d7bd9'; rrC(c, -11, -38, 22, 24, 6); c.fill();
      c.fillStyle = '#ffffff'; c.fillRect(-3, -38, 6, 5);
    }
    // 手
    c.fillStyle = girl ? '#f26d8f' : '#3d7bd9';
    c.fillRect(-15, -36 - sw * 0.3, 5, 14); c.fillRect(10, -36 + sw * 0.3, 5, 14);
    c.fillStyle = '#f6d2b0'; c.fillRect(-15, -23 - sw * 0.3, 5, 4); c.fillRect(10, -23 + sw * 0.3, 5, 4);
    // 頭
    var hx = dir === 'left' ? -2 : dir === 'right' ? 2 : 0;
    if (girl && dir !== 'down') { c.fillStyle = '#4a2c1d'; rrC(c, -14 + hx, -60, 28, 30, 10); c.fill(); }
    c.fillStyle = '#f6d2b0'; c.beginPath(); c.arc(hx, -52, 14, 0, Math.PI * 2); c.fill();
    c.fillStyle = girl ? '#4a2c1d' : '#2e2018';
    if (dir === 'up') { c.beginPath(); c.arc(hx, -53, 14.5, 0, Math.PI * 2); c.fill(); }
    else {
      c.beginPath(); c.arc(hx, -55, 14.5, Math.PI, 0); c.fill();
      c.fillRect(-14 + hx, -56, 28, 5);
      if (girl) { c.fillRect(-15 + hx, -56, 6, 22); c.fillRect(9 + hx, -56, 6, 22); }
      // 眼睛
      var ex = dir === 'left' ? -4 : dir === 'right' ? 4 : 0;
      c.fillStyle = '#2b1d16';
      if (dir === 'down') { c.fillRect(hx - 6, -50, 3, 4); c.fillRect(hx + 3, -50, 3, 4); }
      else c.fillRect(hx + ex + (dir === 'left' ? -3 : 1), -50, 3, 4);
      c.fillStyle = 'rgba(255,120,120,.45)'; c.beginPath(); c.arc(hx - 8 + ex * 0.5, -45, 2.5, 0, Math.PI * 2); c.arc(hx + 8 + ex * 0.5, -45, 2.5, 0, Math.PI * 2); c.fill();
    }
    if (girl) { c.fillStyle = '#ff5c8a'; c.beginPath(); c.arc(hx + (dir === 'left' ? 8 : -8), -64, 5, 0, Math.PI * 2); c.arc(hx + (dir === 'left' ? 14 : -14), -66, 4, 0, Math.PI * 2); c.fill(); }
    else { c.fillStyle = '#f0a830'; c.beginPath(); c.arc(hx, -60, 14.5, Math.PI, 0); c.fill(); c.fillRect(hx + (dir === 'left' ? -20 : 0), -61, 20, 4); }
    c.restore();
  }
  function rrC(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }

  function drawGuide(t) {
    if (!me || isStaff() || isReviewer()) return;
    var z = ZONES[me.cls];
    if (inRect(player.x, player.y, z)) return;
    var zx = z.x + z.w / 2, zy = z.y + z.h / 2, a = Math.atan2(zy - player.y, zx - player.x);
    var px = player.x + Math.cos(a) * 58, py = player.y - 30 + Math.sin(a) * 58 + Math.sin(t / 200) * 3;
    ctx.save(); ctx.translate(px, py); ctx.rotate(a);
    ctx.fillStyle = ZINFO[me.cls].c1; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-8, -11); ctx.lineTo(-3, 0); ctx.lineTo(-8, 11); ctx.closePath(); ctx.stroke(); ctx.fill();
    ctx.restore();
  }

  /* ================= 人潮（校慶逛園遊會的小人） ================= */
  // 路人數量：一開始 110 人，右上角 －／＋ 可以調成 0、¼、½、1、2、3、4 倍
  var NPC_BASE = 110;
  var CROWD_X = [0, 0.25, 0.5, 1, 2, 3, 4];
  var crowdI = CROWD_X.indexOf(parseFloat(load('fair_crowd')));
  if (crowdI < 0) crowdI = 3;
  var NPC_N = Math.round(NPC_BASE * CROWD_X[crowdI]);
  function setCrowd(i) {
    crowdI = Math.max(0, Math.min(CROWD_X.length - 1, i));
    NPC_N = Math.round(NPC_BASE * CROWD_X[crowdI]);
    store('fair_crowd', String(CROWD_X[crowdI]));
    if (npcs.length > NPC_N) npcs.length = NPC_N; else if (free && stalls.length) makeNpcs(true);
    crowdHud();
  }
  function crowdHud() {
    var x = CROWD_X[crowdI], lbl = x === 0.25 ? '¼' : x === 0.5 ? '½' : String(x);
    $('#crowdLbl').innerHTML = '👥<i> 路人</i> ' + NPC_N;
    $('#crowdLbl').title = lbl + ' 倍';
    $('#crowdMinus').disabled = crowdI === 0;
    $('#crowdPlus').disabled = crowdI === CROWD_X.length - 1;
  }
  var npcs = [], npcPathBudget = 0;
  var NPC_SKIN = ['#f6d2b0', '#eec39a', '#e2b08a', '#f9dcc4'];
  var NPC_HAIR = ['#2e2018', '#4a2c1d', '#6b4423', '#1c1c1c', '#8a5a2b', '#3a2a22'];
  var NPC_SHIRT = ['#3d7bd9', '#e0457b', '#f08a24', '#7b5cd6', '#1f9fc4', '#ffcf3f', '#ffffff', '#e8574a', '#5ab0e8', '#f5afc1', '#ff8a5c'];
  var NPC_BOTTOM = ['#2d3e6b', '#3b3b46', '#c9b48a', '#5a6f9e', '#f3e6c9', '#6d4c8f'];
  var NPC_BAL = ['#ff5c8a', '#ffcf3f', '#4fa3ff', '#b57bff', '#ff8a3d', '#3fd0c9'];
  var NPC_SAY = ['好好玩！', '哇～', '再玩一次！', '128 生日快樂', '👍', '排隊中…', '這攤讚！', '過關了！', '😆', '投這組！', '🎉'];
  function pickOf(a) { return a[Math.floor(Math.random() * a.length)]; }
  function freeAt(x, y) { var c = cellOf(x, y); return !!free[c.r * COLS + c.c]; }
  function npcSpot(nearX, nearY, rad) {
    for (var k = 0; k < 30; k++) {
      var x = nearX + (Math.random() * 2 - 1) * rad, y = nearY + (Math.random() * 2 - 1) * rad;
      if (inRect(x, y, CAMPUS) && freeAt(x, y)) return { x: x, y: y };
    }
    return null;
  }
  function makeNpcs(keep) {
    if (!keep) npcs = [];
    for (var guard = 0; npcs.length < NPC_N && guard < NPC_N * 20; guard++) {
      var s = stalls.length && Math.random() < 0.7 ? pickOf(stalls) : null;
      var p = s ? npcSpot(s.front.x, s.front.y + 40, 160) : npcSpot(CAMPUS.x + CAMPUS.w / 2, CAMPUS.y + CAMPUS.h / 2, CAMPUS.w / 2);
      if (!p) continue;
      var girl = Math.random() < 0.5, r = Math.random();
      npcs.push({
        x: p.x, y: p.y, path: [], wait: Math.random() * 3, stall: null, speed: 55 + Math.random() * 45,
        dir: pickOf(['down', 'left', 'right', 'up']), phase: Math.random() * 6, moving: false, say: '', sayT: 0,
        look: {
          girl: girl, skin: pickOf(NPC_SKIN), hair: pickOf(NPC_HAIR), shirt: pickOf(NPC_SHIRT), bottom: pickOf(NPC_BOTTOM),
          cap: !girl && Math.random() < 0.3 ? pickOf(NPC_BAL) : '', tail: girl && Math.random() < 0.5,
          acc: r < 0.22 ? 'balloon' : r < 0.32 ? 'flag' : r < 0.4 ? 'candy' : '', accC: pickOf(NPC_BAL),
          kind: pickOf(NPC_KINDS), sscale: 0.78 + Math.random() * 0.16,
          scale: 0.72 + Math.random() * 0.14
        }
      });
    }
  }
  function npcPlan(n) {
    var target = null, stall = null;
    if (stalls.length && Math.random() < 0.55) {
      var near = stalls.filter(function (s) { return Math.hypot(s.front.x - n.x, s.front.y - n.y) < 900; });
      stall = pickOf(near.length ? near : stalls);
      target = { x: stall.front.x + (Math.random() * 2 - 1) * (stall.w / 2 - 12), y: stall.front.y + Math.random() * 34 };
      if (!freeAt(target.x, target.y)) { target = null; stall = null; }
    }
    if (!target) target = npcSpot(n.x, n.y, 520);
    if (!target) { n.wait = 1; return; }
    var path;
    if (los(n, target)) path = [target];
    else { if (npcPathBudget <= 0) { n.wait = 0.2; return; } npcPathBudget--; path = findPath(target.x, target.y, n, 5000); }
    if (!path.length) { n.wait = 0.8; return; }
    n.path = path; n.stall = stall;
  }
  function npcStep(dt) {
    if (!free || !npcs.length) return;
    npcPathBudget = 2;
    npcs.forEach(function (n) {
      if (n.sayT > 0) n.sayT -= dt;
      if (!n.path.length) {
        n.moving = false;
        n.wait -= dt;
        if (n.wait <= 0) npcPlan(n);
        return;
      }
      var p = n.path[0], vx = p.x - n.x, vy = p.y - n.y, d = Math.hypot(vx, vy), stepLen = n.speed * dt;
      if (d <= stepLen) {
        n.x = p.x; n.y = p.y; n.path.shift();
        if (!n.path.length) {
          if (n.stall) {
            n.dir = 'up'; n.wait = 3 + Math.random() * 6;
            if (Math.random() < 0.4) { n.say = pickOf(NPC_SAY); n.sayT = 2.6; }
          } else { n.dir = pickOf(['down', 'left', 'right']); n.wait = 0.5 + Math.random() * 3; }
        }
      } else {
        n.x += vx / d * stepLen; n.y += vy / d * stepLen;
        n.dir = Math.abs(vx) > Math.abs(vy) ? (vx < 0 ? 'left' : 'right') : (vy < 0 ? 'up' : 'down');
      }
      n.moving = !!n.path.length;
      if (n.moving) n.phase += dt * n.speed / 18;
    });
  }
  function drawNpc(n, t) {
    var L = n.look, c = ctx, dir = n.dir;
    if (spr(L.kind).ready) {  // 圖還沒載好就先不畫
      drawSprite(c, n.x, n.y, L.kind, dir, n.phase, n.moving, L.sscale);
      if (L.acc === 'balloon' || L.acc === 'flag') {
        // 手上拿的氣球／128 小旗子（拿在身體外側）
        var sd = dir === 'left' ? -1 : 1, sb = n.moving ? -Math.abs(Math.sin(n.phase)) * 4 : 0, sy = -30 + sb;
        c.save(); c.translate(n.x, n.y); c.scale(L.sscale, L.sscale);
        if (L.acc === 'balloon') {
          var sx = sd * (24 + Math.sin(t / 700 + n.phase) * 3), syb = -112;
          c.strokeStyle = 'rgba(80,80,80,.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(sd * 16, sy); c.quadraticCurveTo(sd * 22, -70, sx, syb + 12); c.stroke();
          c.fillStyle = L.accC; c.beginPath(); c.ellipse(sx, syb, 10, 12, 0, 0, Math.PI * 2); c.fill();
          c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(sx - 3, syb - 4, 3, 4, -0.5, 0, Math.PI * 2); c.fill();
        } else {
          var fx = sd * 17, fw = Math.sin(t / 220 + n.phase) * 2;
          c.strokeStyle = '#8a6a3a'; c.lineWidth = 2; c.beginPath(); c.moveTo(fx, sy + 2); c.lineTo(fx, sy - 40); c.stroke();
          c.fillStyle = L.accC; c.beginPath(); c.moveTo(fx, sy - 40); c.lineTo(fx + sd * 20, sy - 34 + fw); c.lineTo(fx, sy - 26); c.closePath(); c.fill();
          c.fillStyle = '#fff'; c.font = '900 7px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('128', fx + sd * 7, sy - 33 + fw * 0.5);
        }
        c.restore();
      }
      npcSay(n, 92 * L.sscale);
    }
  }
  function npcSay(n, h) {
    if (n.sayT > 0) {
      var ty = n.y - h - 34;
      ctx.font = '800 13px "Noto Sans TC", sans-serif';
      var tw = ctx.measureText(n.say).width + 16;
      ctx.globalAlpha = Math.min(1, n.sayT * 2);
      ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 1.5;
      rr(n.x - tw / 2, ty - 12, tw, 24, 12); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(n.x - 5, ty + 11); ctx.lineTo(n.x, ty + 18); ctx.lineTo(n.x + 5, ty + 11); ctx.fill();
      text(n.say, n.x, ty, 13, '#333', 800, 'center');
      ctx.globalAlpha = 1;
    }
  }

  function frame(t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#d9dde1'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.setTransform(dpr * zoom, 0, 0, dpr * zoom, -cam.x * dpr * zoom, -cam.y * dpr * zoom);
    drawGround(t);
    var view = { x: cam.x - 120, y: cam.y - 120, w: vw / zoom + 240, h: vh / zoom + 240 };
    var items = [];
    BUILDINGS.forEach(function (b) { if (hit({ x: b[2], y: b[3] - 40, w: b[4], h: b[5] + 40 }, view)) items.push([b[3] + b[5], 0, b]); });
    if (!LAYOUT) stalls.forEach(function (s) { if (inRect(s.x, s.y, view) || inRect(s.x + s.w, s.y + 92, view)) items.push([s.y + 90, 1, s]); });
    if (!MAP.ready) trees.forEach(function (tr) { if (inRect(tr.x, tr.y, view)) items.push([tr.y, 2, tr]); });
    if (hit({ x: BOARD.x - BOARD.w / 2, y: BOARD.y - 130, w: BOARD.w, h: 150 }, view)) items.push([BOARD.y, 4, null]);
    if (!LAYOUT) npcs.forEach(function (n) { if (inRect(n.x, n.y, view)) items.push([n.y, 5, n]); });
    if (!LAYOUT) items.push([player.y, 3, null]);
    items.sort(function (a, b) { return a[0] - b[0]; });
    items.forEach(function (it) {
      if (it[1] === 0) { if (MAP.ready) drawBuildingLabel(it[2]); else drawBuilding(it[2]); }
      else if (it[1] === 1) drawStall(it[2], t);
      else if (it[1] === 2) drawTree(it[2]);
      else if (it[1] === 4) drawBoard(t);
      else if (it[1] === 5) drawNpc(it[2], t);
      else {
        drawChar(ctx, player.x, player.y, avatar, player.dir, player.phase, player.moving);
        text(me ? '你' : '訪客', player.x, player.y - 94, 13, '#fff', 900, 'center', 'rgba(0,0,0,.45)');
      }
    });
    if (LAYOUT) return;
    CLASSES.forEach(function (c) { drawZoneSign(c); });
    if (path.length) {
      var last = path[path.length - 1];
      ctx.strokeStyle = 'rgba(255,207,63,.9)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(last.x, last.y, 12 + Math.sin(t / 120) * 3, 6, 0, 0, Math.PI * 2); ctx.stroke();
    }
    drawGuide(t);
  }

  /* ----- 小地圖 ----- */
  var mini = $('#mini'), mctx = mini.getContext('2d'), MS = mini.width / W;
  function drawMini() {
    mctx.setTransform(1, 0, 0, 1, 0, 0);
    mctx.fillStyle = '#d9dde1'; mctx.fillRect(0, 0, mini.width, mini.height);
    mctx.setTransform(MS, 0, 0, MS, 0, 0);
    if (MAP.ready) mctx.drawImage(MAP, 0, 0, W, H);
    else {
      mctx.fillStyle = '#efe7d3'; mctx.fillRect(CAMPUS.x, CAMPUS.y, CAMPUS.w, CAMPUS.h);
      mctx.fillStyle = '#c8553d'; mctx.fillRect(FIELD.x, FIELD.y, FIELD.w, FIELD.h);
      BUILDINGS.forEach(function (b) { mctx.fillStyle = PAL[b[6]][0]; mctx.fillRect(b[2], b[3], b[4], b[5]); });
    }
    CLASSES.forEach(function (c) {
      var z = ZONES[c]; mctx.fillStyle = ZINFO[c].c1; mctx.globalAlpha = me && !isReviewer() && me.cls === c ? 0.85 : 0.5;
      mctx.fillRect(z.x, z.y, z.w, z.h); mctx.globalAlpha = 1;
      mctx.font = '900 70px sans-serif'; mctx.fillStyle = '#fff'; mctx.textAlign = 'center'; mctx.textBaseline = 'middle';
      mctx.fillText(c, z.x + z.w / 2, z.y + z.h / 2);
    });
    mctx.strokeStyle = '#1f2328'; mctx.lineWidth = 14; mctx.strokeRect(cam.x, cam.y, vw / zoom, vh / zoom);
    mctx.fillStyle = '#ff3b3b'; mctx.beginPath(); mctx.arc(player.x, player.y, 45, 0, Math.PI * 2); mctx.fill();
    mctx.strokeStyle = '#fff'; mctx.lineWidth = 12; mctx.stroke();
  }

  /* ================= 移動 ================= */
  var last = 0, miniTimer = 0, stuckT = 0, stuckN = 0, stuckAt = { x: 0, y: 0 };
  function loop(t) {
    var dt = Math.min(0.05, (t - last) / 1000 || 0); last = t;
    if (started) step(dt);
    if (!LAYOUT) npcStep(dt);
    updateCam();
    frame(t);
    if (started) drawFx(t, dt);
    if (started) drawSanta(t, dt);
    miniTimer += dt;
    if (started && miniTimer > 0.15) { miniTimer = 0; drawMini(); }
    requestAnimationFrame(loop);
  }
  function anyDialog() { return document.querySelector('dialog[open]'); }
  function step(dt) {
    var speed = 280, dx = 0, dy = 0;
    if (!anyDialog()) {
      if (keys.ArrowLeft || keys.a) dx -= 1;
      if (keys.ArrowRight || keys.d) dx += 1;
      if (keys.ArrowUp || keys.w) dy -= 1;
      if (keys.ArrowDown || keys.s) dy += 1;
    }
    if (dx || dy) { path = []; pendingOpen = null; }
    else if (path.length) {
      var p = path[0], vx = p.x - player.x, vy = p.y - player.y, d = Math.hypot(vx, vy);
      if (d < 6) { path.shift(); if (!path.length) arrive(); }
      else { dx = vx / d; dy = vy / d; }
    }
    player.moving = !!(dx || dy);
    if (player.moving) camToPlayer();
    if (player.moving) {
      var len = Math.hypot(dx, dy); dx /= len; dy /= len;
      var nx = player.x + dx * speed * dt, ny = player.y + dy * speed * dt;
      var movedX = false, movedY = false;
      if (!blocked(nx, player.y)) { player.x = nx; movedX = true; }
      if (!blocked(player.x, ny)) { player.y = ny; movedY = true; }
      // 卡住偵測：0.5 秒內幾乎沒前進就重算路線；重算兩次還卡住就放棄（目標是攤位且已經很近就直接打開）
      if (path.length) {
        stuckT += dt;
        if (Math.hypot(player.x - stuckAt.x, player.y - stuckAt.y) > 8) { stuckT = 0; stuckN = 0; stuckAt = { x: player.x, y: player.y }; }
        else if (stuckT > 0.5) {
          stuckT = 0; stuckN++;
          var goal = path[path.length - 1];
          if (stuckN > 2) { path = []; if (pendingOpen && Math.hypot(pendingOpen.front.x - player.x, pendingOpen.front.y - player.y) < 110) arrive(); else pendingOpen = null; }
          else path = findPath(goal.x, goal.y);
        }
      }
      player.phase += dt * 14;
      player.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
    }
    // 附近攤位
    var best = null, bd = 70;
    stalls.forEach(function (s) { var d2 = Math.hypot(s.front.x - player.x, s.front.y - player.y); if (d2 < bd) { bd = d2; best = s; } });
    if (best !== nearStall) { nearStall = best; renderPrompt(); }
    // 區域
    var z = null;
    CLASSES.forEach(function (c) { if (inRect(player.x, player.y, ZONES[c])) z = c; });
    if (z !== curZone) { curZone = z; onZone(z); }
    // 正門
    if (player.x < 70 && inRect(player.x, player.y, GATE) && !anyDialog() && Date.now() - exitShownAt > 1500) { path = []; openExit(true); }
  }
  function arrive() {
    if (pendingOpen) { var s = pendingOpen; pendingOpen = null; player.dir = 'up'; openStallCard(s); }
  }
  function walkTo(x, y, stall) {
    stuckN = 0; stuckT = 0; stuckAt = { x: player.x, y: player.y };
    path = findPath(x, y);
    pendingOpen = stall || null;
    if (!path.length && stall && Math.hypot(stall.front.x - player.x, stall.front.y - player.y) < 70) arrive();
  }

  /* ================= 介面 ================= */
  var toastTimer;
  function toast(msg, bad) {
    var t = $('#toast'); t.textContent = msg; t.className = 'toast show' + (bad ? ' bad' : '');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.className = 'toast'; }, 2600);
  }
  var bannerTimer;
  function onZone(z) {
    var el = $('#zoneNow');
    if (!z) { el.textContent = ''; el.style.background = ''; return; }
    if (!openStall) setReviewCls(z);
    var info = ZINFO[z], mine = me && me.cls === z;
    el.textContent = z + '｜' + info.place;
    el.style.background = info.c1;
    var b = $('#banner');
    var sub = isStaff() ? '全區試玩帳號：這區的攤位都可以試玩'
      : isReviewer() ? '課外審查員：試玩、寫評語後就能投票，每班各有自己的票'
      : mine ? (st && !st.settings.isOpen ? '你的班級・投票已關閉，可以逛逛' : '你的班級！試玩後就能投票')
      : '此區為開放參觀：可以看介紹，不能試玩和投票';
    if (isStaff() || isReviewer()) mine = true;
    b.innerHTML = '<b>' + esc(z + ' 攤位區・' + info.theme) + '</b><span>' + esc(sub) + '</span>';
    b.style.setProperty('--c', info.c1);
    b.className = 'banner show' + (mine ? '' : ' open');
    clearTimeout(bannerTimer); bannerTimer = setTimeout(function () { b.className = 'banner'; }, 3600);
  }
  function renderPrompt() {
    var p = $('#prompt');
    if (!nearStall || anyDialog()) { p.hidden = true; return; }
    p.hidden = false;
    p.innerHTML = '🎪 看 <b>' + esc(nearStall.cls + ' ' + nearStall.id + ' 組・' + nearStall.g.game) + '</b> <kbd>空白鍵</kbd>';
  }
  function ownStalls() { return me ? stalls.filter(function (s) { return s.cls === me.cls; }) : []; }
  function renderHud() {
    $('#hud').hidden = false;
    drawFace();
    if (isStaff()) {
      $('#whoName').textContent = me.name;
      $('#whoCls').textContent = '全區試玩帳號';
      $('#listBtn').href = '../?list=1'; $('#listBtn').hidden = false;
      $('#playedPill').textContent = '已玩 ' + stalls.filter(function (s) { return playedSet[s.key]; }).length + '/' + stalls.length + ' 攤';
      $('#votesPill').hidden = true;
    } else if (me) {
      $('#whoName').textContent = me.name;
      $('#whoCls').textContent = me.cls + (me.group ? ' ' + me.group + ' 組' : '');
      $('#listBtn').hidden = true;
      var own = ownStalls().filter(reviewable), pc = own.filter(function (s) { return statusOf(s) === 'done'; }).length;
      $('#playedPill').textContent = '已玩 ' + pc + '/' + own.length + ' 攤';
      var total = st ? st.settings.votes : 3, used = st && st.me ? st.me.used : 0, left = total - used;
      var pips = '';
      for (var i = 0; i < total; i++) pips += '<i class="' + (i < left ? 'on' : '') + '"></i>';
      $('#votesPill').innerHTML = (st && !st.settings.isOpen ? '投票已關閉' : '剩 ' + left + ' 票') + '<span class="pips">' + pips + '</span>';
      $('#votesPill').hidden = false;
      if (isReviewer()) {
        $('#whoCls').textContent = '課外審查員' + (me.cls ? '・' + me.cls : '');
        $('#playedPill').textContent = '已審 ' + Object.keys(reviewedSet).length + '/' + stalls.length + ' 攤';
        $('#votesPill').hidden = !me.cls || !st;
      }
    } else {
      $('#whoName').textContent = '訪客';
      $('#whoCls').textContent = '只能逛，不能投票';
      $('#listBtn').hidden = true;
      var all = stalls.filter(function (s) { return playedSet[s.key]; }).length;
      $('#playedPill').textContent = '已逛 ' + all + ' 攤';
      $('#votesPill').hidden = true;
    }
    $('#goHome').hidden = !me || isStaff() || isReviewer();
  }
  function drawFace() {
    var c = $('#faceCv').getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 72, 72);
    var im = spr(avatar);
    if (im && im.ready) { var cw = im.width / 4; c.drawImage(im, cw * 0.12, 0, cw * 0.76, cw * 0.76, 0, 2, 72, 72); return; }
    drawChar(c, 36, 118, avatar, 'down', 0, false, 1.5);
  }

  /* ----- 攤位卡 ----- */
  var RATING_LABELS = ['創意', '好玩', '美術', '完成度'];
  var RATING_KEYS = ['creative', 'fun', 'art', 'complete'];
  /** 目前的四項分數：草稿優先，其次是已送出的；null＝還沒評 */
  function curRating(gid) {
    var mr = st && st.me && st.me.myRatings && st.me.myRatings[gid];
    return RATING_KEYS.map(function (k, i) {
      if (Object.prototype.hasOwnProperty.call(draftRating, k)) return draftRating[k];
      return mr && mr[i] !== undefined && mr[i] !== null && mr[i] !== '' ? Number(mr[i]) : null;
    });
  }
  var stallTab = 'intro', draftRating = {}, galleryIdx = 0, zoneStates = {}, revDraft = null;
  function isStaff() { return !!(me && me.role === 'all'); }
  function canPlay(s) { return !!(me && (isStaff() || isReviewer() || me.cls === s.cls)); }
  function stateOf(cls) { return me && me.cls === cls && st ? st : (zoneStates[cls] && zoneStates[cls].s); }
  function loadZoneState(cls) {
    if (me && me.cls === cls) return;
    var z = zoneStates[cls];
    if (z && Date.now() - z.at < 20000) return;
    api('state', { cls: cls, token: token }).then(function (r) {
      zoneStates[cls] = { s: r, at: Date.now() };
      if (openStall && openStall.cls === cls) renderStall();
    }).catch(function () {});
  }
  function openStallCard(s) {
    if (openStall !== s) { stallTab = 'intro'; draftRating = {}; galleryIdx = 0; revDraft = null;
      var dr = drafts[s.key];
      if (dr) { draftRating = Object.assign({}, dr.scores); revDraft = dr.text; }
    }
    openStall = s;
    setReviewCls(s.cls);
    if (!hasGame(s.g) && canPlay(s)) markPlayed(s);
    loadZoneState(s.cls);
    renderStall();
    var d = $('#stallDlg');
    if (!d.open) d.showModal();
    renderPrompt();
  }
  function avgOf(r) { return r && r.ratingCount ? r.rating.reduce(function (a, b) { return a + b; }, 0) / 4 : 0; }
  function radarSvg(vals, mine) {
    var cx = 90, cy = 90, R = 62;
    function pt(i, v) { var a = -Math.PI / 2 + i * Math.PI / 2; return [cx + Math.cos(a) * R * v / 5, cy + Math.sin(a) * R * v / 5]; }
    var grid = '';
    for (var l = 1; l <= 5; l++) grid += '<polygon class="gl" points="' + [0, 1, 2, 3].map(function (i) { return pt(i, l).join(','); }).join(' ') + '"/>';
    var area = '<polygon class="area" points="' + vals.map(function (v, i) { return pt(i, v || 0).join(','); }).join(' ') + '"/>';
    var mp = mine ? '<polygon class="mine" points="' + mine.map(function (v, i) { return pt(i, v || 0).join(','); }).join(' ') + '"/>' : '';
    var labels = RATING_LABELS.map(function (t, i) { var p = pt(i, 6.4); return '<text x="' + p[0] + '" y="' + (p[1] + 4) + '" text-anchor="middle">' + t + '</text>'; }).join('');
    return '<svg class="radar" viewBox="-24 -6 228 192" role="img" aria-label="評分雷達圖">' + grid + area + mp + labels + '</svg>';
  }
  function fmtTime(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }
  function renderStall() {
    var s = openStall; if (!s) return;
    var g = s.g, info = ZINFO[s.cls], d = $('#stallDlg');
    var mine = !!(me && me.cls === s.cls);
    var zs = stateOf(s.cls);
    var gs = (zs && zs.groups && zs.groups[s.id]) || { votes: 0, voters: 0, ratingCount: 0, rating: [0, 0, 0, 0] };
    var cmts = zs ? (zs.comments || []).filter(function (c) { return c.group === s.id; }) : [];
    var playUrl = g.render || g.altSite;
    var tags = '<span class="tag" style="background:' + info.c1 + '">' + s.cls + '・' + s.id + ' 組</span>';
    if (isOwnStall(s)) tags += '<span class="tag own">★ 你的組</span>';
    var stt = statusOf(s);
    if (stt === 'done') tags += '<span class="tag played">' + (playUrl ? '✔ 已玩過' : '✔ 已逛過') + '</span>';
    else if (stt === 'todo') tags += '<span class="tag todo">✎ 待寫評語</span>';
    if (!playUrl) tags += '<span class="tag wait">準備中</span>';
    var credits = [g.type, g.members].filter(Boolean).join('｜');

    // 試玩
    var play;
    if (!playUrl) play = '<div class="wait-box">這攤還在準備中，本組尚未上傳線上版遊戲，可以先看介紹' + (mine && !isOwnStall(s) ? '，一樣可以投票。' : '。') + '</div>';
    else if (canPlay(s)) play = '<a class="btn play" id="playBtn" href="' + esc(playUrl) + '" target="_blank" rel="noopener">▶ 開始試玩</a>' +
      '<p class="note">' + (g.playNote ? g.playNote + ' ' : g.render && /onrender\.com/.test(g.render) ? '遊戲在 Render 免費主機，第一次開可能要等 30～60 秒。' : '遊戲會在新分頁打開。') + (reviewable(s) ? '玩完切回這個分頁<b>寫評語</b>，寫完才算玩過。' : '') + '</p>';
    else play = '<div class="lock-box">🔒 只有 ' + s.cls + ' 的同學可以試玩這攤。' + (me ? '<br>你的攤位區在 ' + esc(ZINFO[me.cls].place) + '。' : '<br>登入後可以試玩自己班的攤位。') + '</div>';

    if (reviewable(s) && st) {
      if (stt === 'done') play += '<div class="rev-status done">✔ 已填完評語<button class="btn sm ghost" data-stab="review">修改評語</button></div>';
      else if (stt === 'todo') play += '<div class="rev-status todo">✎ 未完成評語：玩完要寫評語才算玩過<button class="btn sm primary" data-stab="review">寫評語</button></div>';
    }

    // 投票
    var vote = '';
    if (!me) vote = '<div class="vote-box muted">登入後才能投票。<button class="btn sm" id="toLogin">登入</button></div>';
    else if (isStaff()) vote = '<div class="vote-box muted">全區試玩帳號：每一攤都能試玩，不能投票。</div>';
    else if (!mine) vote = '<div class="vote-box muted">🎈 此區為開放參觀，不能投票。你的票要投給 ' + esc(me.cls) + '（' + esc(ZINFO[me.cls].place) + '）的攤位。</div>';
    else if (isOwnStall(s)) vote = '<div class="vote-box own">這是你們組的攤位 🎉 不能投給自己的組，去逛逛別組吧！</div>';
    else if (!st) vote = '<div class="vote-box muted">讀取投票資料中…</div>';
    else if (!st.settings.isOpen) vote = '<div class="vote-box muted">投票已關閉。</div>';
    else if (!reviewedSet[s.key] && !myVotes(s)) vote = '<div class="vote-box muted">🔒 要先 <b>▶ 開始試玩</b>、再到「我的評語」<b>寫完評語</b>，才能投票給這攤。' +
      (playedSet[s.key] ? '<button class="btn sm" data-stab="review">去寫評語</button>' : '') + '</div>';
    else {
      var mv = myVotes(s), total = st.settings.votes, left = total - st.me.used, pips = '';
      for (var i = 0; i < total; i++) pips += '<i class="' + (i < left ? 'on' : '') + '"></i>';
      vote = '<div class="vote-box">' +
        '<div class="vline"><span>投給這攤</span><b class="mv">' + mv + '</b><span>票</span><span class="pips">' + pips + '</span><small>剩 ' + left + ' 票</small></div>' +
        '<div class="vbtns"><button class="btn ghost" data-vote="-1" ' + (busy || !mv ? 'disabled' : '') + '>收回一票</button>' +
        '<button class="btn heart" data-vote="1" ' + (busy || left <= 0 || !reviewedSet[s.key] ? 'disabled' : '') + '>❤ 投一票</button></div>' +
        (left <= 0 ? '<p class="note">3 票都投完了！想改投可以先到其他攤位收回。</p>' : '<p class="note">3 票可以分開投，也可以集中投同一攤。</p>') +
        '</div>';
    }

    // 分頁：學生看不到別組收到的評分和評語
    var ownView = isOwnStall(s) || isStaff();
    var tabs = [['intro', '介紹']];
    if (reviewable(s)) tabs.push(['review', stt === 'done' ? '我的評語 ✔' : '我的評語']);
    if (ownView) tabs.push(['box', isStaff() ? '票數與評語（' + cmts.length + '）' : '投票箱與評語（' + cmts.length + '）']);
    if (!tabs.some(function (t) { return t[0] === stallTab; })) stallTab = 'intro';
    var body = '';
    if (stallTab === 'intro') {
      var imgs2 = g.images || [], im = imgs2[galleryIdx] || imgs2[0];
      if (imgs2.length > 1) {
        body += '<div class="gal">' + (im ? '<img class="gmain" src="' + esc(BASE + im.src) + '" alt="' + esc(im.caption) + '"><div class="gcap">' + esc(im.caption) + '</div>' : '') +
          '<div class="gthumbs">' + imgs2.map(function (x, i) {
            return '<button data-gimg="' + i + '" aria-current="' + (i === galleryIdx) + '" aria-label="' + esc(x.caption) + '"><img loading="lazy" src="' + esc(BASE + x.src) + '" alt=""></button>';
          }).join('') + '</div></div>';
      }
      body += g.intro ? '<h4>遊戲背景</h4><div class="prose clamp" id="introText">' + esc(g.intro) + '</div><button class="more-btn" data-more="introText">展開全文</button>' : '';
      body += g.rules ? '<h4>遊戲規則</h4><div class="prose clamp" id="rulesText">' + esc(g.rules) + '</div><button class="more-btn" data-more="rulesText">展開全文</button>' : '';
      if (!g.intro && !g.rules) body += '<p class="note">本組還沒有介紹。</p>';
      if (!ownView) body += '<p class="note privacy">🙈 ' + (isReviewer() ? '你的評分、評語和投票只有老師看得到，學生看不到。' : '別組的評分和評語不公開，只有該組同學和老師看得到。') + '</p>';
    } else if (stallTab === 'review') {
      var myR = st && st.me && st.me.myRatings[s.id];
      var myC = cmts.filter(function (c) { return c.mine; })[0];
      if (!playedSet[s.key]) body += '<div class="rev-lock">先按上面的「▶ 開始試玩」玩過這攤，才能寫評語。</div>';
      else if (!st || !st.settings.isOpen) {
        body += '<p class="note">' + (st ? '投票和評語已關閉。' : '讀取中…') + '</p>';
        if (myC) body += '<div class="cmt"><p>' + esc(myC.text) + '</p></div>';
      } else {
        var cur = curRating(s.id);
        var missing = RATING_LABELS.filter(function (t, i) { return cur[i] === null; });
        body += '<div class="rev-form">' + (myC ? '<p class="note">你在 ' + esc(fmtTime(myC.at)) + ' 寫過評語，可以修改後再送出。</p>' : '') +
          '<p class="rate-hint' + (missing.length ? '' : ' ok') + '">' + (missing.length
            ? '⭐ 創意、好玩、美術、完成度<b>四項都要評分</b>才能送出。想給 0 星：點一顆星、再點一次把它取消，就會顯示「0 星」。還沒評：' + missing.join('、')
            : '✔ 四項都評好了，再寫幾句評語就能送出。') + '</p>' +
          '<div class="rate-form">' + RATING_LABELS.map(function (t, i) {
            var stars = '';
            for (var v = 1; v <= 5; v++) stars += '<button data-rate="' + RATING_KEYS[i] + '" data-v="' + v + '" class="' + (cur[i] !== null && v <= cur[i] ? 'on' : '') + '" aria-label="' + t + ' ' + v + ' 星">★</button>';
            var lab = cur[i] === null ? '<em class="unset">未評</em>' : '<em>' + cur[i] + ' 星</em>';
            return '<div class="rate-row' + (cur[i] === null ? ' need' : '') + '"><span>' + t + ' ' + lab + '</span><span class="stars">' + stars + '</span></div>';
          }).join('') + '</div>' +
          '<label for="revText">評語（至少 10 個字；' + (isReviewer() ? '只有老師看得到，學生看不到' : '只有這組同學和老師看得到，名字中間會用 O 遮住') + '）</label>' +
          '<textarea id="revText" rows="4" maxlength="500" placeholder="我最喜歡的地方…／我建議可以改進…"></textarea>' +
          '<div class="formrow"><span class="note" id="revCount">0 / 500</span><button class="btn sm primary" id="saveRev" ' + (busy || missing.length ? 'disabled' : '') + '>' + (busy ? '送出中，請稍等…' : myC ? '修改評語' : '送出評語') + '</button></div></div>';
      }
    } else {
      body += '<div class="box-top"><div class="ballot"><span>🗳️ 投票箱</span><b>' + gs.votes + '</b><small>票・' + gs.voters + ' 人投</small></div>' +
        radarSvg(gs.rating, null) + '<div class="scores">' +
        RATING_LABELS.map(function (t, i) { return '<span>' + t + '</span><b>' + (gs.ratingCount ? gs.rating[i].toFixed(1) : '–') + '</b>'; }).join('') +
        '<span class="sc-n">' + gs.ratingCount + ' 人評分</span></div></div>';
      body += '<h4>收到的評語（' + cmts.length + '）</h4><div class="cmts">' + (cmts.length ? cmts.slice().reverse().map(function (c) {
        return '<div class="cmt"><div class="who2"><b>' + esc(c.name) + '</b><span>' + esc(fmtTime(c.at)) + '</span></div><p>' + esc(c.text) + '</p></div>';
      }).join('') : '<div class="empty">' + (zs ? '還沒有人寫評語。' : '讀取中…') + '</div>') + '</div>';
    }

    var sc = d.querySelector('.sheet') ? d.querySelector('.sheet').scrollTop : 0;
    var oldRev = $('#revText');  // 只保留同一攤還沒送出的草稿，不要把上一攤的評語帶過來
    if (oldRev && openStall && oldRev.dataset.key === openStall.key) revDraft = oldRev.value;
    d.innerHTML = '<div class="sheet stall" style="--c:' + info.c1 + ';--c2:' + info.c2 + '">' +
      '<button class="x" id="closeStall" aria-label="關閉">✕</button>' +
      '<div class="cover"><img src="' + esc(BASE + (g.images[0] ? g.images[0].src : '')) + '" alt=""></div>' +
      '<div class="body"><div class="tags">' + tags + '</div>' +
      '<h2>' + esc(g.game) + '</h2>' + (credits ? '<p class="credits">' + esc(credits) + '</p>' : '') +
      play + vote +
      '<div class="stabs" role="tablist">' + tabs.map(function (t) {
        return '<button role="tab" data-stab="' + t[0] + '" aria-selected="' + (stallTab === t[0]) + '">' + t[1] + '</button>';
      }).join('') + '</div><div class="tabbody">' + body + '</div>' +
      '</div></div>';
    d.querySelector('.sheet').scrollTop = sc;
    if ($('#revText')) {
      var mc = cmts.filter(function (c) { return c.mine; })[0];
      var v0 = revDraft !== null ? revDraft : (mc ? mc.text : '');
      $('#revText').value = v0; $('#revText').dataset.key = openStall.key; $('#revCount').textContent = v0.length + ' / 500';
    }
  }
  /** 成功回傳 true、失敗回傳 false（失敗時學生寫的內容要留著） */
  function stallAct(action, payload, okMsg) {
    if (busy) { toast('上一個還在送出，請等幾秒再按', true); return Promise.resolve(false); }
    var cls = me.cls, key = cls + '-' + payload.group;
    busy = true; stSeq++; renderStall();
    return (playedPending[key] || Promise.resolve()).then(function () {
      return apiRetry(action, Object.assign({ token: token, cls: cls }, payload), action === 'review' || action === 'rate');
    }).then(function (r) {
      stSeq++; busy = false; gotState(r);
      if (action === 'review') delete drafts[key];
      renderStall(); renderHud();
      if (okMsg) toast(okMsg);
      return true;
    }).catch(function (e) {
      busy = false;
      if (/過期/.test(e.message)) { logoutLocal(); showWelcome(); }
      renderStall();
      toast(action === 'review' ? payload.group + ' 組的評語還沒送出：' + e.message + '（內容有留著）' : e.message, true);
      return false;
    });
  }
  /** 送出後拿到的新狀態；審查員如果已經走到別班的區，就先收著，改抓目前這班的 */
  function gotState(r) {
    absorbMe(r.me);
    if (r.cls === me.cls) st = r; else { revStates[r.cls] = r; refresh(); }
  }
  function markPlayed(s) {
    if (playedSet[s.key]) return;
    playedSet[s.key] = true;
    var seq = stSeq;
    if (me && token) playedPending[s.key] = apiRetry('played', { token: token, zone: s.cls, group: s.id }, true).then(function (r) { delete playedPending[s.key]; if (seq !== stSeq && r.me) delete r.me.reviewed; absorbMe(r.me); renderHud(); if (openStall) renderStall(); }).catch(function (e) { delete playedPending[s.key]; delete playedSet[s.key]; toast(e.message, true); renderHud(); if (openStall) renderStall(); });
    else store('fair_played', Object.keys(playedSet).join(','));
    renderHud();
  }
  function doVote(delta) {
    var s = openStall; if (!s || busy) return;
    busy = true; stSeq++; renderStall();
    apiRetry('vote', { token: token, cls: me.cls, group: s.id, delta: delta }, false).then(function (r) {
      stSeq++; busy = false; gotState(r); renderStall(); renderHud();
      toast(delta > 0 ? '已投給 ' + s.id + ' 組「' + s.g.game + '」❤' : '已收回一票');
    }).catch(function (e) {
      busy = false;
      if (/過期/.test(e.message)) { logoutLocal(); showWelcome(); }
      renderStall(); toast(e.message, true);
    });
  }

  /* ----- 離開 ----- */
  function openExit(fromGate) {
    exitShownAt = Date.now();
    var d = $('#exitDlg'), html = '<div class="sheet exit"><h2>🚪 要離開園遊會了嗎？</h2>';
    var warn = false;
    if (me && st) {
      var own = ownStalls(), rv = own.filter(reviewable), pc = rv.filter(function (s) { return statusOf(s) === 'done'; }).length;
      var todo = rv.filter(function (s) { return statusOf(s) === 'todo'; });
      var total = st.settings.votes, used = st.me.used, left = total - used;
      var list = Object.keys(st.me.myVotes).sort().map(function (id) {
        var s = own.filter(function (x) { return x.id === id; })[0];
        return '<li><b>' + id + ' 組</b> ' + esc(s ? s.g.game : '') + '<span>❤×' + st.me.myVotes[id] + '</span></li>';
      }).join('');
      html += '<div class="sum"><div><b>' + pc + '/' + rv.length + '</b><span>玩過的攤位</span></div><div><b>' + used + '/' + total + '</b><span>投出的票</span></div></div>';
      if (list) html += '<ul class="myvotes">' + list + '</ul>';
      if (st.settings.isOpen && todo.length) {
        warn = true;
        html += '<div class="warn">✎ 還有 <b>' + todo.length + ' 攤</b>試玩過但還沒寫評語：' + todo.map(function (x) { return x.id + ' 組'; }).join('、') + '<br>寫完評語才算玩過喔！</div>';
      }
      if (st.settings.isOpen && left > 0) {
        warn = true;
        html += '<div class="warn">⚠️ 你還有 <b>' + left + ' 票</b>沒投！<br>投票以學號計算，離開後還是可以再回來投。</div>';
      } else if (st.settings.isOpen) html += '<div class="done">🎉 3 票都投完了，謝謝你的投票！</div>';
    } else if (isStaff()) {
      html += '<p class="note">全區試玩帳號：玩過 ' + stalls.filter(function (s) { return playedSet[s.key]; }).length + ' 攤。</p>';
    } else if (!me) {
      html += '<p class="note">你是以訪客身分逛園遊會，沒有投票。</p>';
    }
    html += '<div class="row">' +
      '<button class="btn ' + (warn ? 'primary' : 'ghost') + '" id="stayBtn">' + (warn ? '回去逛逛、把票投完' : '再逛一下') + '</button>' +
      '<button class="btn ' + (warn ? 'ghost' : 'primary') + '" id="leaveBtn">' + (warn ? '還是要離開' : '離開園遊會') + '</button></div></div>';
    d.innerHTML = html;
    if (!d.open) d.showModal();
    if (fromGate) { player.x = 200; player.dir = 'right'; }
  }

  /* ----- 登入 ----- */
  var pendingCredential = null;
  function showWelcome() {
    $('#welcome').hidden = false;
    renderLoginBox('main');
  }
  function renderLoginBox(mode, email) {
    var box = $('#loginBox');
    $('#loginErr').textContent = '';
    if (mode === 'bind') {
      box.innerHTML = '<form id="bindForm" class="bind"><p class="note">你用 <b>' + esc(email || '') + '</b> 登入。這不是學校帳號，第一次要告訴我們你是誰；之後用這個帳號就能直接進場。學校帳號和這個帳號合計一樣只有 3 票。</p>' +
        '<label for="sid">請問你是哪位學生？</label><input id="sid" autocomplete="off" placeholder="輸入你的姓名（或學號）" required>' +
        '<button class="btn primary" id="bindSubmit">確認並進場</button><button type="button" class="linkish" id="bindBack">換一個帳號</button></form>';
      $('#bindBack').onclick = function () { pendingCredential = null; renderLoginBox('main'); };
      $('#bindForm').onsubmit = function (e) {
        e.preventDefault();
        var btn = $('#bindSubmit'); btn.disabled = true;
        api('bindGoogle', { credential: pendingCredential, sid: $('#sid').value }).then(loggedIn)
          .catch(function (err) { $('#loginErr').textContent = err.message; btn.disabled = false; });
      };
      return;
    }
    if (!CFG.googleClientId) { box.innerHTML = '<p class="note">老師尚未設定 Google 登入。</p>'; return; }
    box.innerHTML = '<p class="note">用學校帳號（學號@gm2 或 學號@stumail）登入；其他 Gmail 第一次要輸入姓名。</p><div id="gsi" class="gsi"></div>';
    mountGoogle();
  }
  function mountGoogle() {
    var box = $('#gsi');
    if (CFG.googleClientId === 'dev') {
      box.innerHTML = '<button class="btn primary big" id="devGoogle">以 Google 帳號登入進場（測試）</button>';
      $('#devGoogle').onclick = function () { var em = prompt('測試用 Google 信箱（學校帳號例如 S11512001@gm2.nutn.edu.tw）', 'student@gmail.com'); if (em) onGoogleCredential('dev:' + em); };
      return;
    }
    function draw() {
      window.google.accounts.id.initialize({ client_id: CFG.googleClientId, callback: function (r) { onGoogleCredential(r.credential); } });
      window.google.accounts.id.renderButton(box, { theme: 'filled_blue', size: 'large', text: 'signin_with', shape: 'pill', width: 300, locale: 'zh-TW' });
    }
    if (window.google && window.google.accounts) return draw();
    var sc = document.createElement('script');
    sc.src = 'https://accounts.google.com/gsi/client'; sc.async = true; sc.onload = draw;
    sc.onerror = function () { box.innerHTML = '<span class="note">無法載入 Google 登入，請重新整理頁面再試。</span>'; };
    document.head.appendChild(sc);
  }
  function onGoogleCredential(credential) {
    pendingCredential = credential;
    api('loginGoogle', { credential: credential }).then(function (r) {
      if (r.needBind) renderLoginBox('bind', r.email); else loggedIn(r);
    }).catch(function (err) { $('#loginErr').textContent = err.message; });
  }
  function loggedIn(r) {
    token = r.token; store(TOKEN_KEY, token);
    guest = false;
    api('whoami', { token: token }).then(function (w) { enterAs(w.me); }).catch(function (e) { $('#loginErr').textContent = e.message; });
  }
  function enterAs(m) {
    me = { sid: m.sid, name: m.name, cls: m.cls, group: m.group, role: m.role || 'student' };
    playedSet = {};
    absorbMe(m);
    $('#welcome').hidden = true;
    toast(me.role === 'all' ? '嗨，' + m.name + '！全區攤位都可以試玩' : me.role === 'review' ? '嗨，' + m.name + '！四個班的攤位都可以審查' : '嗨，' + m.name + '！你的攤位區在 ' + ZINFO[m.cls].place);
    if (AV_ALL.indexOf(m.avatar) < 0 && !load('fair_avatar')) openAvatar(true); else start();
    refresh();
  }
  function enterGuest() {
    guest = true; me = null; st = null;
    playedSet = {};
    (load('fair_played') || '').split(',').filter(Boolean).forEach(function (k) { playedSet[k] = true; });
    $('#welcome').hidden = true;
    if (!load('fair_avatar')) openAvatar(true); else start();
  }
  /** 進場位置：學生直接到自己的攤位前（沒分組的到自己班第一攤）；老師和訪客從正門進來 */
  var placedFor = null;
  function placePlayer() {
    var who = me ? me.sid : 'guest';
    if (placedFor === who) return;
    placedFor = who;
    var mineS = me && !isStaff() && !isReviewer() ? stalls.filter(isOwnStall)[0] || stalls.filter(function (s) { return s.cls === me.cls; })[0] : null;
    path = []; pendingOpen = null; camFree = null; camReturn = false;
    player.x = mineS ? mineS.front.x : SPAWN.x; player.y = mineS ? mineS.front.y : SPAWN.y;
    player.dir = mineS ? 'down' : 'right';
  }
  function start() {
    placePlayer();
    if (!started) {
      started = true;
      ['#miniWrap', '#zoomBox'].forEach(function (s) { $(s).hidden = false; });
      showHelp();
    }
    renderHud();
  }
  function showHelp() {
    var h = $('#help');
    var touch = matchMedia('(pointer: coarse)').matches;
    h.innerHTML = (touch ? '👆 點地面就會走過去，點攤位直接走到攤位前' : '⌨️ 方向鍵／WASD 移動，空白鍵看攤位；也可以直接點地圖') +
      (touch ? '<br>✋ 手指按住拖曳可以移動畫面看別的地方，按 🎯 回到自己' : '<br>🖱️ 按住滑鼠拖曳可以移動畫面看別的地方，按 🎯 回到自己') +
      (isReviewer() ? '<br>📝 四個班的攤位都能試玩、寫評語和投票，結果只有老師看得到' : '') + (me && !isStaff() && !isReviewer() ? '<br>🎪 你已經在自己班的攤位區：<b>' + esc(ZINFO[me.cls].place) + '</b>' : '') + (!me ? '<br>訪客只能參觀，登入後才能試玩自己班的攤位' : '') + '<button id="helpOk">知道了</button>';
    h.hidden = false;
    $('#helpOk').onclick = function () { h.hidden = true; };
    setTimeout(function () { h.hidden = true; }, 9000);
  }

  /* ----- 角色 ----- */
  function openAvatar(first) {
    var d = $('#avatarDlg');
    d.dataset.first = first ? '1' : '';
    [['#avBoys', AV_BOYS], ['#avGirls', AV_GIRLS]].forEach(function (row) {
      var box = $(row[0]);
      if (!box.children.length) box.innerHTML = row[1].map(function (k) {
        return '<button class="av" data-av="' + k + '" aria-label="角色 ' + k + '"><canvas width="120" height="150" data-preview="' + k + '"></canvas></button>';
      }).join('');
    });
    d.querySelectorAll('canvas[data-preview]').forEach(function (c) {
      var k = c.getContext('2d'), kind = c.dataset.preview, im = spr(kind);
      function paint() {
        k.clearRect(0, 0, c.width, c.height);
        k.fillStyle = '#efe7d3'; k.beginPath(); k.ellipse(60, 140, 40, 9, 0, 0, Math.PI * 2); k.fill();
        drawSprite(k, 60, 144, kind, 'down', 0, false, 1.55);
      }
      if (im.ready) paint(); else im.addEventListener('load', paint, { once: true });
    });
    d.querySelectorAll('.av').forEach(function (b) { b.classList.toggle('on', b.dataset.av === avatar); });
    if (!d.open) d.showModal();
  }
  function chooseAvatar(av) {
    avatar = av; store('fair_avatar', av);
    var d = $('#avatarDlg'); var first = d.dataset.first; d.close();
    if (me && token) api('setAvatar', { token: token, avatar: av }).catch(function () {});  // 存不進雲端也沒關係，這台電腦記得
    if (first) start(); else renderHud();
  }

  /* ================= 事件 ================= */
  document.addEventListener('keydown', function (e) {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'w', 'a', 's', 'd'].indexOf(k) >= 0) { keys[k] = true; if (started && !anyDialog()) e.preventDefault(); }
    if ((k === ' ' || k === 'Enter') && started && !anyDialog() && nearStall) { e.preventDefault(); openStallCard(nearStall); }
  });
  document.addEventListener('keyup', function (e) { var k = e.key.length === 1 ? e.key.toLowerCase() : e.key; keys[k] = false; });
  window.addEventListener('blur', function () { keys = {}; });

  var down = null;
  // 按住拖曳＝移動畫面看別的地方；輕點一下＝走過去
  cv.addEventListener('pointerdown', function (e) {
    if (!e.isPrimary) { down = null; return; }
    down = { x: e.clientX, y: e.clientY, cx: cam.x, cy: cam.y, drag: false };
    try { cv.setPointerCapture(e.pointerId); } catch (er) {}
  });
  cv.addEventListener('pointermove', function (e) {
    if (!down || !e.isPrimary || !started || anyDialog()) return;
    var dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (!down.drag && Math.hypot(dx, dy) < 12) return;
    down.drag = true; camReturn = false;
    camFree = { x: down.cx - dx / zoom, y: down.cy - dy / zoom };
    cv.classList.add('dragging');
  });
  cv.addEventListener('pointercancel', function () { down = null; cv.classList.remove('dragging'); });
  cv.addEventListener('pointerup', function (e) {
    cv.classList.remove('dragging');
    if (!down || !started || anyDialog()) { down = null; return; }
    var wasDrag = down.drag, moved = Math.hypot(e.clientX - down.x, e.clientY - down.y); down = null;
    if (wasDrag || moved > 12) return;
    var wx = e.clientX / zoom + cam.x, wy = e.clientY / zoom + cam.y;
    var s = stalls.filter(function (x) { return inRect(wx, wy, { x: x.x - 6, y: x.y - 30, w: x.w + 12, h: 126 }); })[0];
    if (s) walkTo(s.front.x, s.front.y, s);
    else walkTo(wx, wy);
  });
  mini.addEventListener('click', function (e) {
    var r = mini.getBoundingClientRect();
    walkTo((e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H);
  });
  $('#goHome').onclick = function () {
    if (!me || isStaff() || isReviewer()) return;
    var z = ZONES[me.cls];
    var tgt = { MON12: [z.x + z.w / 2, z.y + 200], MON34: [z.x + 40, z.y + z.h - 20], TUE12: [z.x + z.w / 2, z.y + 140], TUE34: [z.x + z.w / 2, z.y + 140] }[me.cls];
    walkTo(tgt[0], tgt[1]);
  };
  $('#zoomIn').onclick = function () { zoom = Math.min(1.6, zoom + 0.15); };
  $('#zoomOut').onclick = function () { zoom = Math.max(0.45, zoom - 0.15); };
  $('#camHome').onclick = function () { camToPlayer(); };
  $('#prompt').onclick = function () { if (nearStall) openStallCard(nearStall); };
  $('#whoBtn').onclick = function () { openAvatar(false); };
  $('#exitBtn').onclick = function () { openExit(false); };
  $('#crowdMinus').onclick = function () { setCrowd(crowdI - 1); };
  $('#crowdPlus').onclick = function () { setCrowd(crowdI + 1); };
  crowdHud();
  // 背景音樂（music.js）：預設關；開過的話，下次在畫面上點一下就自動接著放（瀏覽器規定要先點過才能出聲）
  function musicHud() {
    var on = !!(window.FairMusic && FairMusic.on), b = $('#musicBtn');
    b.classList.toggle('off', !on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.innerHTML = (on ? '🎵' : '🔇') + '<span>音樂：' + (on ? '開' : '關') + '</span>';
  }
  function setMusic(on) {
    if (!window.FairMusic) return;
    if (on) FairMusic.start(); else FairMusic.stop();
    store('fair_music', on ? 'on' : 'off');
    musicHud();
  }
  $('#musicBtn').onclick = function () { setMusic(!FairMusic.on); toast(FairMusic.on ? '🎵 校慶音樂：開' : '音樂已關閉'); };
  // 選曲：🎄 聖誕／🎪 園遊會（這台電腦會記住）
  if (window.FairMusic) {
    $('#musicSong').innerHTML = FairMusic.songs.map(function (s) { return '<option value="' + s.id + '">' + s.name + '</option>'; }).join('');
    var song0 = load('fair_music_song');
    if (song0 && FairMusic.songs.some(function (s) { return s.id === song0; })) { FairMusic.setSong(song0); $('#musicSong').value = song0; }
    $('#musicSong').addEventListener('change', function () {
      FairMusic.setSong(this.value); store('fair_music_song', this.value);
      if (!FairMusic.on) setMusic(true);
    });
  }
  // 音量滑桿（0–100%，這台電腦會記住）
  var vol0 = parseInt(load('fair_music_vol'), 10);
  if (!isNaN(vol0)) $('#musicVol').value = vol0;
  function applyVol() {
    var v = +$('#musicVol').value;
    $('#musicVol').title = '音量 ' + v + '%';
    if (window.FairMusic) FairMusic.setVolume(v / 100);
  }
  applyVol();
  $('#musicVol').addEventListener('input', function () {
    applyVol(); store('fair_music_vol', String($('#musicVol').value));
    if (window.FairMusic && !FairMusic.on && +$('#musicVol').value > 0) setMusic(true);  // 拉音量就順便打開
  });
  if (load('fair_music') === 'on') {
    var musicResume = function (e) {
      if (e.target.closest && e.target.closest('.tbtn.music')) return;
      document.removeEventListener('pointerdown', musicResume, true); document.removeEventListener('keydown', musicResume, true);
      if (!FairMusic.on) setMusic(true);
    };
    document.addEventListener('pointerdown', musicResume, true); document.addEventListener('keydown', musicResume, true);
  }
  $('#fxBtn').onclick = function () { setFx(!FX.on); toast(FX.on ? '🎉 灑花和氣球：開' : '灑花和氣球已關閉'); };
  setFx(FX.on);
  $('#guestBtn').onclick = enterGuest;
  $('#listBtn').addEventListener('click', function () { leaving = true; });

  document.addEventListener('click', function (e) {
    var t = e.target.closest('button, a');
    if (!t) return;
    if (t.dataset.av) { chooseAvatar(t.dataset.av); return; }
    if (t.id === 'closeStall') { $('#stallDlg').close(); return; }
    if (t.id === 'playBtn') { if (canPlay(openStall)) markPlayed(openStall); if (reviewable(openStall)) stallTab = 'review'; setTimeout(renderStall, 50); return; }
    if (t.dataset.vote) { doVote(Number(t.dataset.vote)); return; }
    if (t.id === 'toLogin') { $('#stallDlg').close(); showWelcome(); return; }
    if (t.dataset.stab) { stallTab = t.dataset.stab; renderStall(); return; }
    if (t.dataset.gimg !== undefined) { galleryIdx = Number(t.dataset.gimg); renderStall(); return; }
    if (t.dataset.more) { var pr = document.getElementById(t.dataset.more); if (pr) pr.classList.remove('clamp'); t.remove(); return; }
    if (t.dataset.rate) {
      var c0 = curRating(openStall.id);
      RATING_KEYS.forEach(function (kk, i) { draftRating[kk] = c0[i]; });
      var nv = Number(t.dataset.v), rk = t.dataset.rate;
      draftRating[rk] = (draftRating[rk] === nv) ? 0 : nv;   // 再點同一顆＝取消＝0 星（點過就算評了）
      renderStall(); return;
    }
    if (t.id === 'saveRev') {
      var c3 = curRating(openStall.id), sc3 = {};
      RATING_KEYS.forEach(function (kk, i) { sc3[kk] = c3[i]; });
      var miss3 = RATING_LABELS.filter(function (lb, i) { return c3[i] === null; });
      if (miss3.length) { toast('還沒評分：' + miss3.join('、') + '（想給 0 星就點一顆星再點一次取消）', true); return; }
      var tx3 = $('#revText').value.trim();
      if (tx3.length < 10) { toast('評語至少要寫 10 個字，現在 ' + tx3.length + ' 個字', true); return; }
      var was = reviewedSet[openStall.key], sentStall = openStall;
      if (!busy) drafts[sentStall.key] = { scores: sc3, text: tx3 };
      stallAct('review', { group: openStall.id, scores: sc3, text: tx3 }, was ? '評語已修改 ✔' : '評語已送出，這攤算玩過了 ✔').then(function (ok) { if (ok && openStall === sentStall) { draftRating = {}; revDraft = null; } renderStall(); });
      return;
    }
    if (t.id === 'saveRate') {
      var mr2 = st && st.me && st.me.myRatings[openStall.id], scores = {};
      RATING_KEYS.forEach(function (kk, i) { scores[kk] = draftRating[kk] || (mr2 ? mr2[i] : 0); });
      if (RATING_KEYS.some(function (kk) { return !scores[kk]; })) { toast('四項都要選星星喔', true); return; }
      stallAct('rate', { group: openStall.id, scores: scores }, '評分已儲存 ★').then(function (ok) { if (ok) draftRating = {}; renderStall(); });
      return;
    }
    if (t.id === 'sendCmt') {
      var txt = $('#cmtText').value.trim();
      if (txt.length < 10) { toast('評語至少要寫 10 個字，現在 ' + txt.length + ' 個字', true); return; }
      stallAct('comment', { group: openStall.id, text: txt }, '留言已送出').then(function (ok) { if (ok && $('#cmtText')) $('#cmtText').value = ''; renderStall(); });
      return;
    }
    if (t.dataset.delcmt) { if (confirm('確定刪除這則留言？')) stallAct('deleteComment', { id: t.dataset.delcmt }, '留言已刪除'); return; }
    if (t.id === 'stayBtn') { $('#exitDlg').close(); if (me) $('#goHome').click(); return; }
    if (t.id === 'leaveBtn') {
      leaving = true; $('#exitDlg').close(); started = false;
    if (window.FairMusic) { FairMusic.stop(); store('fair_music', ''); }
      // 離開＝登出：教室電腦共用，下一位同學才不會用到上一位的身分
      if (token) api('logout', { token: token }).catch(function () {});
      logoutLocal();
      try { if (window.google && google.accounts && google.accounts.id) google.accounts.id.disableAutoSelect(); } catch (e3) {}
      document.body.innerHTML = '<div class="bye"><div class="card"><div class="big">🎪</div><h2>謝謝光臨期末遊戲園遊會！</h2><p>你已經登出並離開園遊會。下一位同學按下面的按鈕，用自己的帳號登入。</p><button class="btn primary" onclick="location.reload()">回到園遊會（重新登入）</button></div></div>';
      return;
    }
  });
  ['#stallDlg', '#exitDlg'].forEach(function (s) {
    var d = $(s);
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    d.addEventListener('close', function () { if (s === '#stallDlg' && !d.open) openStall = null; renderPrompt(); });
  });
  $('#avatarDlg').addEventListener('cancel', function (e) { if ($('#avatarDlg').dataset.first) e.preventDefault(); });

  window.addEventListener('beforeunload', function (e) {
    if (leaving || !me || !st || !st.me || !st.settings.isOpen) return;
    if (st.me.used < st.settings.votes) { e.preventDefault(); e.returnValue = ''; }
  });
  document.addEventListener('input', function (e) { if (e.target.id === 'revText') { revDraft = e.target.value; $('#revCount').textContent = e.target.value.length + ' / 500'; } });
  window.addEventListener('resize', resize);
  setInterval(function () { if (me && document.visibilityState === 'visible' && !busy) refresh(); }, 60000);  // 每 20 秒太常，全班同時用會讓後端塞車
  document.addEventListener('visibilitychange', function () { if (me && document.visibilityState === 'visible') refresh(); });

  /* ================= 啟動 ================= */
  resize();
  buildObstacles();
  Promise.all(CLASSES.map(function (c) {
    return fetch(BASE + 'data/' + c + '.json').then(function (r) { return r.json(); }).then(function (d) { data[c] = d; });
  })).then(function () {
    layoutStalls();
    makeTrees();
    buildGrid();
    if (!LAYOUT) makeNpcs();
    if (LAYOUT) { $('#welcome').hidden = true; return; }
    if (!token) { showWelcome(); return; }
    return api('whoami', { token: token }).then(function (w) {
      if (w.me) enterAs(w.me); else { logoutLocal(); showWelcome(); }
    }).catch(function () { showWelcome(); });
  }).catch(function (e) { toast('載入失敗：' + e.message, true); });
  requestAnimationFrame(loop);
  window.__fairDebug = function () { return { player: player, path: path, pending: pendingOpen && pendingOpen.key, near: nearStall && nearStall.key, zoom: zoom, cam: cam, camFree: function () { return camFree; }, blocked: blocked, obstacles: obstacles, stalls: stalls, open: openStallCard, fx: FX, npcs: npcs }; };
})();
