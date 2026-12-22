/* 運算思維期末遊戲展｜班級網站 */
(function () {
  'use strict';
  var CFG = window.VOTE_CONFIG || {};
  var CLS = window.CLASS_CODE;
  var BASE = window.SITE_BASE || '../';
  var RATING_LABELS = ['創意', '好玩', '美術', '完成度'];
  var RATING_KEYS = ['creative', 'fun', 'art', 'complete'];
  var TOKEN_KEY = 'vote_token';

  var data = null;          // 靜態資料（各組介紹）
  var st = null;            // 伺服器狀態
  var token = load(TOKEN_KEY) || '';
  var view = 'works';
  var sortBy = 'id';
  var query = '';
  var openId = null;
  var detailTab = 'intro';
  var busy = false;
  var draftRating = {};

  var $ = function (s, el) { return (el || document).querySelector(s); };

  function load(k) { try { return localStorage.getItem(k + '_' + CLS) || localStorage.getItem(k); } catch (e) { return null; } }
  function store(k, v) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) {} }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }

  /* ---------- API ---------- */
  function api(action, payload) {
    var body = Object.assign({ action: action }, payload || {});
    return fetch(CFG.apiUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow' })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (!j.ok) throw new Error(j.error || '發生錯誤'); return j; });
  }
  function refresh() {
    return api('state', { cls: CLS, token: token }).then(function (s) {
      st = s;
      if (token && !s.me) { token = ''; store(TOKEN_KEY, ''); }
      render();
    }).catch(function (e) { toast(e.message || '無法連線', true); });
  }

  /* ---------- 小工具 ---------- */
  var toastTimer;
  function toast(msg, bad) {
    var t = $('#toast');
    t.textContent = msg;
    t.className = 'toast show' + (bad ? ' bad' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.className = 'toast'; }, 2600);
  }
  function gstat(id) { return (st && st.groups && st.groups[id]) || { votes: 0, voters: 0, ratingCount: 0, rating: [0, 0, 0, 0] }; }
  function avg(r) { var s = r.rating.reduce(function (a, b) { return a + b; }, 0); return r.ratingCount ? s / 4 : 0; }
  function me() { return st && st.me; }
  function canAct() { return me() && me().sameClass && st.settings.isOpen; }
  function isOwn(id) { return me() && me().group === id && !st.settings.allowOwn; }
  function fmtTime(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }
  function groupById(id) { return data.groups.filter(function (g) { return g.id === id; })[0]; }
  function cover(g) { return g.images[0] ? BASE + g.images[0].src : ''; }

  /* ---------- 頂部 ---------- */
  function renderTop() {
    var el = $('#me');
    if (!st) { el.innerHTML = ''; return; }
    var m = me();
    if (!m) {
      el.innerHTML = '<button class="btn primary" id="loginBtn">登入投票</button>';
      $('#loginBtn').onclick = openLogin;
      return;
    }
    var total = st.settings.votes;
    var html = '<span class="name">' + esc(m.name) + '</span>';
    if (m.sameClass) {
      var left = total - m.used;
      html += '<span class="pips" title="剩餘 ' + left + ' 票" aria-label="剩餘 ' + left + ' 票">';
      for (var i = 0; i < total; i++) html += '<i class="pip' + (i < left ? ' on' : '') + '"></i>';
      html += '</span>';
    }
    html += '<button class="btn sm ghost" id="logoutBtn">登出</button>';
    el.innerHTML = html;
    $('#logoutBtn').onclick = function () {
      api('logout', { token: token }).catch(function () {});
      token = ''; store(TOKEN_KEY, '');
      refresh();
    };
  }

  function renderHero() {
    var s = st && st.settings;
    var chips = [];
    var status = [];
    chips.push('<span class="chip accent">每人 ' + (s ? s.votes : 3) + ' 票，可集中投同一組，也能收回改投</span>');
    chips.push('<span class="chip">⭐ 四項評分：創意、好玩、美術、完成度</span>');
    chips.push('<span class="chip">💬 具名留言</span>');
    if (s && !s.allowOwn) chips.push('<span class="chip">不能投給自己的組</span>');
    if (s) {
      if (!s.isOpen) status.push('<span class="chip closed">投票已關閉</span>');
      else if (s.deadline) status.push('<span class="chip">截止：' + esc(fmtTime(s.deadline)) + '</span>');
    }
    var m = me();
    if (m && !m.sameClass) status.push('<span class="chip closed">你是 ' + esc(m.cls) + ' 的同學，這裡只能瀏覽</span>');
    $('#rules').innerHTML = chips.join('');
    $('#votingStatus').innerHTML = status.join('');
  }

  /* ---------- 作品列表 ---------- */
  function sortedGroups() {
    var q = query.trim().toLowerCase();
    var list = data.groups.filter(function (g) {
      if (!q) return true;
      return (g.id + ' ' + g.game + ' ' + g.type + ' ' + g.members).toLowerCase().indexOf(q) >= 0;
    });
    if (sortBy === 'votes') list.sort(function (a, b) { return gstat(b.id).votes - gstat(a.id).votes || a.id.localeCompare(b.id); });
    else if (sortBy === 'rating') list.sort(function (a, b) { return avg(gstat(b.id)) - avg(gstat(a.id)) || a.id.localeCompare(b.id); });
    else if (sortBy === 'mine') list.sort(function (a, b) { return myVotes(b.id) - myVotes(a.id) || a.id.localeCompare(b.id); });
    return list;
  }
  function myVotes(id) { return (me() && me().myVotes[id]) || 0; }

  function voteBox(g) {
    if (isOwn(g.id)) return '<span class="own">自己的組</span>';
    var mv = myVotes(g.id);
    var left = me() ? st.settings.votes - me().used : 0;
    var dis = !canAct() || busy;
    return '<span class="votebox' + (me() ? '' : ' guest') + '">' +
      '<button class="btn sm icon" data-vote="-1" data-g="' + g.id + '" aria-label="收回一票" ' + (dis || !mv ? 'disabled' : '') + '>−</button>' +
      '<span class="mine" title="我投給這組的票">' + mv + '</span>' +
      '<button class="btn sm primary" data-vote="1" data-g="' + g.id + '" ' + (me() && (dis || left <= 0) ? 'disabled' : '') + '>投一票</button>' +
      '</span>';
  }

  function renderWorks() {
    var list = sortedGroups();
    if (!list.length) return '<div class="empty">找不到符合的組別</div>';
    return '<div class="grid">' + list.map(function (g) {
      var s = gstat(g.id);
      var img = cover(g);
      return '<article class="card">' +
        '<button class="thumb" data-open="' + g.id + '" aria-label="查看 ' + esc(g.game) + '">' +
          (img ? '<img loading="lazy" src="' + esc(img) + '" alt="">' : '<span class="noimg">尚無圖片</span>') +
          '<span class="badge">' + g.id + ' 組</span>' +
          (g.render || g.altSite ? '<span class="live">▶ 可試玩</span>' : '') +
        '</button>' +
        '<div class="card-caption">' +
          '<h3><button data-open="' + g.id + '">' + esc(g.game) + '</button></h3>' +
          voteBox(g) +
        '</div>' +
        '<div class="foot">' +
          '<span class="stat" title="總票數">❤ <b>' + s.votes + '</b></span>' +
          '<span class="stat" title="平均評分（' + s.ratingCount + ' 人評分）">★ <b>' + (s.ratingCount ? avg(s).toFixed(1) : '–') + '</b></span>' +
        '</div>' +
      '</article>';
    }).join('') + '</div>';
  }

  function renderBoard() {
    var list = data.groups.slice().sort(function (a, b) {
      return gstat(b.id).votes - gstat(a.id).votes || avg(gstat(b.id)) - avg(gstat(a.id)) || a.id.localeCompare(b.id);
    });
    var max = Math.max(1, gstat(list[0].id).votes);
    var rank = 0, prev = -1;
    return '<div class="board">' + list.map(function (g, i) {
      var s = gstat(g.id);
      if (s.votes !== prev) { rank = i + 1; prev = s.votes; }
      return '<button class="row top' + rank + '" data-open="' + g.id + '">' +
        '<span class="rank">' + rank + '</span>' +
        (cover(g) ? '<img loading="lazy" src="' + esc(cover(g)) + '" alt="">' : '<img alt="">') +
        '<span><b>' + g.id + ' 組｜' + esc(g.game) + '</b>' +
          '<div class="bar"><i style="width:' + (s.votes / max * 100) + '%"></i></div></span>' +
        '<span class="nums"><b>' + s.votes + ' 票</b>★ ' + (s.ratingCount ? avg(s).toFixed(2) + '（' + s.ratingCount + '人）' : '尚無評分') + '</span>' +
      '</button>';
    }).join('') + '</div>';
  }

  function render() {
    renderTop();
    renderHero();
    document.querySelectorAll('.tab').forEach(function (t) { t.setAttribute('aria-selected', String(t.dataset.view === view)); });
    $('#toolbar').hidden = view !== 'works';
    var main = $('#main');
    if (!data || !st) { main.innerHTML = '<div class="loading">載入中…</div>'; return; }
    main.innerHTML = view === 'board' ? renderBoard() : renderWorks();
    if (openId) renderDetail();
  }

  /* ---------- 詳細頁 ---------- */
  function openDetail(id) {
    openId = id;
    detailTab = 'intro';
    draftRating = {};
    if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
    renderDetail();
    var d = $('#detail');
    if (!d.open) d.showModal();
  }
  function closeDetail() {
    openId = null;
    history.replaceState(null, '', location.pathname + location.search);
    var d = $('#detail');
    if (d.open) d.close();
  }

  function radarSvg(vals, mine) {
    var cx = 90, cy = 90, R = 62, n = 4;
    function pt(i, v) {
      var a = -Math.PI / 2 + i * 2 * Math.PI / n;
      return [cx + Math.cos(a) * R * v / 5, cy + Math.sin(a) * R * v / 5];
    }
    var grid = '';
    for (var l = 1; l <= 5; l++) {
      grid += '<polygon class="grid-l" points="' + [0, 1, 2, 3].map(function (i) { return pt(i, l).join(','); }).join(' ') + '"/>';
    }
    var axes = [0, 1, 2, 3].map(function (i) { var p = pt(i, 5); return '<line class="axis" x1="' + cx + '" y1="' + cy + '" x2="' + p[0] + '" y2="' + p[1] + '"/>'; }).join('');
    var area = '<polygon class="area" points="' + vals.map(function (v, i) { return pt(i, v || 0).join(','); }).join(' ') + '"/>';
    var mineP = mine ? '<polygon class="mine" points="' + mine.map(function (v, i) { return pt(i, v || 0).join(','); }).join(' ') + '"/>' : '';
    var labels = RATING_LABELS.map(function (t, i) {
      var p = pt(i, 6.3);
      return '<text x="' + p[0] + '" y="' + (p[1] + 4) + '" text-anchor="middle">' + t + '</text>';
    }).join('');
    return '<svg class="radar" viewBox="-22 -4 224 188" role="img" aria-label="評分雷達圖">' + grid + axes + area + mineP + labels + '</svg>';
  }

  function renderDetail() {
    var g = groupById(openId);
    if (!g) return;
    var s = gstat(g.id);
    var d = $('#detail');
    var imgIdx = Number(d.dataset.img || 0);
    if (d.dataset.for !== g.id) { imgIdx = 0; d.dataset.for = g.id; }
    var img = g.images[imgIdx];
    var cmts = (st.comments || []).filter(function (c) { return c.group === g.id; });

    var links = '';
    // 只有本班同學（或老師設定的全區帳號）可以試玩
    var mayPlay = !!(me() && (me().sameClass || me().role === 'all'));
    if (mayPlay && g.render) links += '<a class="btn primary" href="' + esc(g.render) + '" data-play="1" target="_blank" rel="noopener">▶ 開始試玩</a>';
    else if (mayPlay && g.altSite) links += '<a class="btn primary" href="' + esc(g.altSite) + '" data-play="1" target="_blank" rel="noopener">▶ 開始試玩</a>';
    var linkNote = '';
    if (!mayPlay && (g.render || g.altSite)) linkNote = '<div class="note">🔒 只有 ' + esc(CLS) + ' 的同學可以試玩' + (me() ? '。' : '，請先登入。') + '</div>';
    else if (g.render) linkNote = '<div class="note">遊戲放在 Render 免費主機，第一次開啟可能要等 30～60 秒。</div>';
    else if (g.renderPending) linkNote = '<div class="note warn">本組的 Render 網站目前無法開啟，修好後會開放試玩。</div>';
    else if (!g.altSite) linkNote = '<div class="note">本組尚未上傳線上版遊戲。</div>';

    var gallery = '<div class="gallery">' +
      '<div class="main">' + (img ? '<img src="' + esc(BASE + img.src) + '" alt="' + esc(img.caption) + '">' : '') + '</div>' +
      (img ? '<div class="cap">' + esc(img.caption) + '</div>' : '') +
      (g.images.length > 1 ? '<div class="thumbs">' + g.images.map(function (im, i) {
        return '<button data-img="' + i + '" aria-current="' + (i === imgIdx) + '" aria-label="' + esc(im.caption) + '"><img loading="lazy" src="' + esc(BASE + im.src) + '" alt=""></button>';
      }).join('') + '</div>' : '') +
      '<div class="links">' + links + '</div>' + linkNote + '</div>';

    // 右欄：投票 + 評分
    var m = me();
    var myR = m && m.myRatings[g.id];
    var voteHtml = '<div class="panel"><h4>投票</h4><div class="voteline"><span class="big">' + s.votes + '</span><span class="note">票（' + s.voters + ' 人投票）</span>' + voteBox(g) + '</div>' +
      (!m ? '<div class="note" style="margin-top:6px">登入後即可投票、評分與留言。</div>' : '') + '</div>';
    var rateForm = '';
    if (canAct() && !(m.group === g.id)) {
      var cur = RATING_KEYS.map(function (k, i) { return draftRating[k] || (myR ? myR[i] : 0); });
      rateForm = '<div style="margin-top:10px">' + RATING_LABELS.map(function (t, i) {
        var stars = '';
        for (var v = 1; v <= 5; v++) stars += '<button data-rate="' + RATING_KEYS[i] + '" data-v="' + v + '" class="' + (v <= cur[i] ? 'on' : '') + '" aria-label="' + t + ' ' + v + ' 星">★</button>';
        return '<div class="rate-row"><span>' + t + '</span><span class="stars">' + stars + '</span></div>';
      }).join('') +
      '<div class="formrow"><span class="note">' + (myR ? '你已評分過，可以修改' : '四項都要選') + '</span><button class="btn sm primary" id="saveRate">' + (myR ? '更新評分' : '送出評分') + '</button></div></div>';
    } else if (m && m.group === g.id) {
      rateForm = '<div class="note">不能幫自己的組評分。</div>';
    }
    var rateHtml = '<div class="panel"><h4>評分（' + s.ratingCount + ' 人）</h4><div class="radarwrap">' + radarSvg(s.rating, myR) +
      '<div class="scores">' + RATING_LABELS.map(function (t, i) { return '<span>' + t + '</span><b>' + (s.ratingCount ? s.rating[i].toFixed(1) : '–') + '</b>'; }).join('') +
      (myR ? '<span style="grid-column:1/-1" class="note">虛線是你的評分</span>' : '') + '</div></div>' + rateForm + '</div>';

    // 下方分頁
    var tabs = [['intro', '介紹'], ['comments', '留言（' + cmts.length + '）']];
    var body = '';
    if (detailTab === 'intro') {
      var credits = [g.type, g.members].filter(Boolean).join('｜');
      if (credits) body += '<p class="note">' + esc(credits) + '</p>';
      body += g.intro ? '<h4>遊戲背景</h4><div class="prose clamp" id="introText">' + esc(g.intro) + '</div><button class="more" data-more="introText">展開全文</button>' : '';
      body += g.rules ? '<h4>遊戲規則</h4><div class="prose clamp" id="rulesText">' + esc(g.rules) + '</div><button class="more" data-more="rulesText">展開全文</button>' : '';
      if (!g.hasWorksheet) body += '<p class="note">本組尚未填寫線上學習單，介紹取自期中報告整理。</p>';
    } else {
      if (canAct()) {
        body += '<div class="panel"><div class="field"><label for="cmtText">寫下你的意見（至少 10 個字；會顯示你的姓名，中間的字以 O 遮住）</label>' +
          '<textarea id="cmtText" rows="3" maxlength="500" placeholder="我最喜歡的地方…／我建議可以改進…"></textarea></div>' +
          '<div class="formrow"><span class="note" id="cmtCount">0 / 500</span><button class="btn sm primary" id="sendCmt">送出留言</button></div></div>';
      } else if (!m) {
        body += '<div class="note" style="margin-bottom:10px">登入後就能留言。</div>';
      }
      body += '<div class="comments" style="margin-top:14px">' + (cmts.length ? cmts.slice().reverse().map(function (c) {
        return '<div class="cmt"><div class="who"><b>' + esc(c.name) + '</b><span>' + esc(fmtTime(c.at)) + '</span>' +
          (c.mine ? '<button data-delcmt="' + esc(c.id) + '">刪除</button>' : '') + '</div><p>' + esc(c.text) + '</p></div>';
      }).join('') : '<div class="empty">還沒有留言，當第一個吧！</div>') + '</div>';
    }

    var keepScroll = $('#detail .scroll') ? $('#detail .scroll').scrollTop : 0;
    var draft = $('#cmtText') ? $('#cmtText').value : '';
    d.innerHTML = '<div class="sheet" role="document">' +
      '<header><span class="gbadge">' + g.id + ' 組</span><h2>' + esc(g.game) + '</h2><button class="btn icon ghost" id="closeDetail" aria-label="關閉">✕</button></header>' +
      '<div class="scroll"><div class="detail"><div>' + gallery + '</div><div>' + voteHtml + rateHtml + '</div></div>' +
      '<div class="tabs" role="tablist">' + tabs.map(function (t) {
        return '<button class="tab" role="tab" data-dtab="' + t[0] + '" aria-selected="' + (detailTab === t[0]) + '">' + t[1] + '</button>';
      }).join('') + '</div>' + body + '</div></div>';
    d.dataset.img = imgIdx;
    $('#detail .scroll').scrollTop = keepScroll;
    if ($('#cmtText')) { $('#cmtText').value = draft; $('#cmtCount').textContent = draft.length + ' / 500'; }
  }

  /* ---------- 動作 ---------- */
  function act(action, payload, okMsg) {
    if (!token) { openLogin(); return Promise.resolve(); }
    busy = true; render();
    return api(action, Object.assign({ token: token, cls: CLS }, payload)).then(function (s) {
      st = s; busy = false; render();
      if (okMsg) toast(okMsg);
    }).catch(function (e) {
      busy = false;
      if (/過期/.test(e.message)) { token = ''; store(TOKEN_KEY, ''); }
      render(); toast(e.message, true);
    });
  }

  document.addEventListener('click', function (e) {
    // 試玩要記錄（評分、評語要先試玩過）
    var pl = e.target.closest && e.target.closest('[data-play]');
    if (pl && token && me() && me().role !== 'all') api('played', { token: token, zone: CLS, group: openId }).catch(function () {});
    var t = e.target.closest('button, a');
    if (!t) return;
    if (t.dataset.open) { e.preventDefault(); openDetail(t.dataset.open); return; }
    if (t.dataset.vote) {
      if (!token) { openLogin(); return; }
      var dlt = Number(t.dataset.vote);
      act('vote', { group: t.dataset.g, delta: dlt }, dlt > 0 ? '已投給 ' + t.dataset.g + ' 組 ❤' : '已收回一票');
      return;
    }
    if (t.dataset.view) { view = t.dataset.view; render(); return; }
    if (t.id === 'closeDetail') { closeDetail(); return; }
    if (t.dataset.img !== undefined && t.closest('#detail')) { $('#detail').dataset.img = t.dataset.img; renderDetail(); return; }
    if (t.dataset.dtab) { detailTab = t.dataset.dtab; renderDetail(); return; }
    if (t.dataset.more) { var p = document.getElementById(t.dataset.more); p.classList.remove('clamp'); t.remove(); return; }
    if (t.dataset.rate) {
      var k = t.dataset.rate;
      var mr = me().myRatings[openId];
      RATING_KEYS.forEach(function (kk, i) { if (!draftRating[kk] && mr) draftRating[kk] = mr[i]; });
      draftRating[k] = Number(t.dataset.v);
      renderDetail(); return;
    }
    if (t.id === 'saveRate') {
      var mr2 = me().myRatings[openId];
      var scores = {};
      RATING_KEYS.forEach(function (kk, i) { scores[kk] = draftRating[kk] || (mr2 ? mr2[i] : 0); });
      if (RATING_KEYS.some(function (kk) { return !scores[kk]; })) { toast('四項都要選星星喔', true); return; }
      act('rate', { group: openId, scores: scores }, '評分已儲存 ★').then(function () { draftRating = {}; });
      return;
    }
    if (t.id === 'sendCmt') {
      var txt = $('#cmtText').value.trim();
      if (txt.length < 10) { toast('評語至少要寫 10 個字，現在 ' + txt.length + ' 個字', true); return; }
      act('comment', { group: openId, text: txt }, '留言已送出').then(function () { if ($('#cmtText') && st) $('#cmtText').value = ''; renderDetail(); });
      return;
    }
    if (t.dataset.delcmt) {
      if (confirm('確定刪除這則留言？')) act('deleteComment', { id: t.dataset.delcmt }, '留言已刪除');
      return;
    }
  });
  document.addEventListener('input', function (e) {
    if (e.target.id === 'cmtText') $('#cmtCount').textContent = e.target.value.length + ' / 500';
    if (e.target.id === 'search') { query = e.target.value; render(); }
  });
  document.addEventListener('change', function (e) {
    if (e.target.id === 'sort') { sortBy = e.target.value; render(); }
  });

  /* ---------- 登入 ---------- */
  var pendingCredential = null;
  function openLogin() {
    pendingCredential = null;
    renderLogin('main');
    $('#login').showModal();
  }
  function renderLogin(mode, email) {
    var d = $('#login');
    var html = '<div class="sheet small"><header><h2>' + (mode === 'bind' ? '請問你是哪位學生？' : '登入投票') + '</h2><button class="btn icon ghost" id="closeLogin" aria-label="關閉">✕</button></header><div class="scroll">';
    if (mode === 'bind') {
      html += '<p class="note">你用 <b>' + esc(email || '') + '</b> 登入。這不是學校帳號，第一次要輸入你的姓名，確認你是這班的同學；之後用這個帳號就能直接登入。</p>' +
        '<p class="note">學校帳號和這個帳號算同一個人，合計一樣只有 3 票。</p>' +
        '<form id="bindForm"><div class="field"><label for="sid">你的姓名</label><input id="sid" autocomplete="off" placeholder="輸入你的姓名（或學號）" required></div>' +
        '<div class="err" id="loginErr"></div><button class="btn primary" style="width:100%" id="bindSubmit">確認並登入</button>' +
        '<button type="button" class="btn ghost" style="width:100%;margin-top:8px" id="bindBack">換一個帳號</button></form>';
    } else if (CFG.googleClientId) {
      html += '<p class="note">請用學校帳號（學號@gm2 或 學號@stumail）登入；用其他 Gmail 登入的話，第一次要輸入姓名。</p>' +
        '<div class="gbtn" id="gsi"></div><div class="err" id="loginErr"></div>';
    } else {
      html += '<p class="note">老師尚未設定 Google 登入。</p>';
    }
    html += '</div></div>';
    d.innerHTML = html;
    $('#closeLogin').onclick = function () { d.close(); };
    if (mode === 'bind') {
      $('#bindBack').onclick = function () { pendingCredential = null; renderLogin('main'); };
      $('#bindForm').onsubmit = function (e) {
        e.preventDefault();
        var btn = $('#bindSubmit'); btn.disabled = true; $('#loginErr').textContent = '';
        api('bindGoogle', { credential: pendingCredential, sid: $('#sid').value, cls: CLS })
          .then(loggedIn).catch(function (err) { $('#loginErr').textContent = err.message; btn.disabled = false; });
      };
    } else if (CFG.googleClientId) {
      mountGoogle();
    }
  }
  function loggedIn(r) {
    token = r.token; store(TOKEN_KEY, token);
    $('#login').close();
    toast('嗨，' + r.me.name + '！');
    refresh();
  }
  function onGoogleCredential(credential) {
    pendingCredential = credential;
    api('loginGoogle', { credential: credential }).then(function (r) {
      if (r.needBind) renderLogin('bind', r.email);
      else loggedIn(r);
    }).catch(function (err) { var e = $('#loginErr'); if (e) e.textContent = err.message; });
  }
  function mountGoogle() {
    var box = $('#gsi');
    if (CFG.googleClientId === 'dev') {  // 本機測試
      box.innerHTML = '<button class="btn" style="width:100%" id="devGoogle">以 Google 帳號登入（測試）</button>';
      $('#devGoogle').onclick = function () { var em = prompt('測試用 Google 信箱（學校帳號例如 S11512001@gm2.nutn.edu.tw）', 'student@gmail.com'); if (em) onGoogleCredential('dev:' + em); };
      return;
    }
    function draw() {
      window.google.accounts.id.initialize({ client_id: CFG.googleClientId, callback: function (r) { onGoogleCredential(r.credential); } });
      window.google.accounts.id.renderButton(box, { theme: 'outline', size: 'large', text: 'signin_with', shape: 'pill', width: 300, locale: 'zh-TW' });
    }
    if (window.google && window.google.accounts) return draw();
    var sc = document.createElement('script');
    sc.src = 'https://accounts.google.com/gsi/client'; sc.async = true; sc.onload = draw;
    sc.onerror = function () { box.innerHTML = '<span class="note">無法載入 Google 登入，請重新整理頁面再試。</span>'; };
    document.head.appendChild(sc);
  }

  /* ---------- 啟動 ---------- */
  $('#detail').addEventListener('close', function () { if (openId) { openId = null; history.replaceState(null, '', location.pathname + location.search); } });
  $('#detail').addEventListener('click', function (e) { if (e.target === e.currentTarget) closeDetail(); });
  $('#login').addEventListener('click', function (e) { if (e.target === e.currentTarget) e.currentTarget.close(); });

  fetch(BASE + 'data/' + CLS + '.json').then(function (r) { return r.json(); }).then(function (d) {
    data = d;
    document.title = d.label + '｜' + CLS + ' 期末遊戲展';
    $('#classLabel').textContent = CLS + '｜' + d.label;
    render();
    return refresh();
  }).then(function () {
    var h = decodeURIComponent(location.hash.slice(1));
    if (h && groupById(h)) openDetail(h);
  });
  setInterval(function () { if (document.visibilityState === 'visible' && !busy) refresh(); }, 20000);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') refresh(); });
})();
