/* 老師後台 */
(function () {
  'use strict';
  var CFG = window.VOTE_CONFIG || {};
  var CLASSES = ['MON12', 'MON34', 'TUE12', 'TUE34'];
  var LABELS = ['創意', '好玩', '美術', '完成度'];
  var $ = function (s) { return document.querySelector(s); };
  var pw = ss('get', 'adm_pw') || '';
  var cls = ss('get', 'adm_cls') || 'MON34';
  var A = null, data = null;

  function ss(op, k, v) { try { return op === 'get' ? sessionStorage.getItem(k) : (v ? sessionStorage.setItem(k, v) : sessionStorage.removeItem(k)); } catch (e) { return null; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function api(action, p) {
    return fetch(CFG.apiUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ action: action, adminPw: pw, cls: cls }, p || {})) })
      .then(function (r) { return r.json(); }).then(function (j) { if (!j.ok) throw new Error(j.error); return j; });
  }
  var tt;
  function toast(m, bad) { var t = $('#toast'); t.textContent = m; t.className = 'toast show' + (bad ? ' bad' : ''); clearTimeout(tt); tt = setTimeout(function () { t.className = 'toast'; }, 2500); }
  function fmt(iso) { if (!iso) return ''; var d = new Date(iso); return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  function localInput(iso) { if (!iso) return ''; var d = new Date(iso); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); }

  $('#cls').innerHTML = CLASSES.map(function (c) { return '<option' + (c === cls ? ' selected' : '') + '>' + c + '</option>'; }).join('');
  $('#cls').onchange = function () { cls = this.value; ss('set', 'adm_cls', cls); load(); };
  $('#out').onclick = function () { pw = ''; ss('set', 'adm_pw', ''); showLogin(); };

  function showLogin(err) {
    $('#out').hidden = true;
    $('#app').innerHTML = '<form class="loginbox" id="lf"><h2 style="margin-top:0">老師登入</h2><div class="field"><label for="apw">後台密碼</label><input id="apw" type="password" autocomplete="current-password" required></div><div class="err">' + esc(err || '') + '</div><button class="btn primary" style="width:100%">登入</button></form>';
    $('#lf').onsubmit = function (e) { e.preventDefault(); pw = $('#apw').value; load(); };
  }

  function load() {
    if (!pw) return showLogin();
    $('#app').innerHTML = '<div class="loading">載入中…</div>';
    Promise.all([api('adminState'), fetch('data/' + cls + '.json').then(function (r) { return r.ok ? r.json() : { groups: [] }; })])
      .then(function (r) { A = r[0]; data = r[1]; ss('set', 'adm_pw', pw); $('#out').hidden = false; render(); })
      .catch(function (e) { if (/密碼/.test(e.message)) { pw = ''; ss('set', 'adm_pw', ''); showLogin(e.message); } else $('#app').innerHTML = '<div class="empty">' + esc(e.message) + '</div>'; });
  }

  function summary() {
    var groups = (data.groups || []).map(function (g) { return { id: g.id, game: g.game }; });
    var known = groups.map(function (g) { return g.id; });
    A.votes.concat(A.ratings).forEach(function (v) { if (known.indexOf(v.group) < 0) { known.push(v.group); groups.push({ id: v.group, game: '' }); } });
    groups.forEach(function (g) {
      g.votes = 0; g.voters = 0; g.rc = 0; g.r = [0, 0, 0, 0];
      A.votes.forEach(function (v) { if (v.group === g.id) { g.votes += v.n; g.voters++; } });
      A.ratings.forEach(function (r) { if (r.group === g.id) { g.rc++; r.scores.forEach(function (x, i) { g.r[i] += x; }); } });
      g.r = g.r.map(function (s) { return g.rc ? s / g.rc : 0; });
      g.avg = g.rc ? g.r.reduce(function (a, b) { return a + b; }, 0) / 4 : 0;
      g.comments = A.comments.filter(function (c) { return c.group === g.id && c.status === '顯示'; }).length;
    });
    groups.sort(function (a, b) { return b.votes - a.votes || b.avg - a.avg || a.id.localeCompare(b.id); });
    var students = A.students.map(function (s) {
      var o = Object.assign({}, s);
      o.used = A.votes.filter(function (v) { return v.sid === s.sid; }).reduce(function (a, v) { return a + v.n; }, 0);
      o.detail = A.votes.filter(function (v) { return v.sid === s.sid; }).map(function (v) { return v.group + '×' + v.n; }).join('、');
      o.rated = A.ratings.filter(function (r) { return r.sid === s.sid; }).length;
      o.cmts = A.comments.filter(function (c) { return c.sid === s.sid && c.status === '顯示'; }).length;
      return o;
    });
    return { groups: groups, students: students };
  }

  function render() {
    var S = summary(), st = A.settings;
    var voted = S.students.filter(function (s) { return s.used > 0; }).length;
    var html = '';
    html += '<h2>' + cls + ' 投票設定</h2><div class="settings">' +
      '<label><input type="checkbox" id="sOpen"' + (st.open ? ' checked' : '') + '> 開放投票</label>' +
      '<label>截止時間 <input type="datetime-local" id="sDl" value="' + localInput(st.deadline) + '"></label>' +
      '<label>每人票數 <input type="number" min="1" max="10" id="sVotes" value="' + st.votes + '"></label>' +
      '<label><input type="checkbox" id="sOwn"' + (st.allowOwn ? ' checked' : '') + '> 可投自己組</label>' +
      '<button class="btn sm primary" id="saveSet">儲存設定</button>' +
      '<a class="btn sm" href="' + cls + '/" target="_blank">開啟班級網站</a></div>';
    html += '<div class="adm-grid">' +
      kpi(A.students.length, '名單人數') + kpi(voted + ' / ' + A.students.length, '已投票人數') +
      kpi(A.votes.reduce(function (a, v) { return a + v.n; }, 0), '總票數') + kpi(A.ratings.length, '評分筆數') +
      kpi(A.comments.filter(function (c) { return c.status === '顯示'; }).length, '留言數') +
      kpi(A.students.filter(function (s) { return s.google; }).length, '已綁定其他 Google 帳號') + '</div>';
    html += '<div class="formrow" style="justify-content:flex-start"><button class="btn sm" id="expG">匯出各組成績 CSV</button><button class="btn sm" id="expS">匯出學生參與 CSV</button><button class="btn sm" id="expC">匯出留言 CSV</button><button class="btn sm ghost" id="reload">重新整理</button></div>';

    html += '<h2>各組結果</h2><div class="tblwrap"><table><thead><tr><th>名次</th><th>組</th><th>遊戲</th><th class="num">票數</th><th class="num">投票人數</th>' +
      LABELS.map(function (l) { return '<th class="num">' + l + '</th>'; }).join('') + '<th class="num">平均</th><th class="num">評分人數</th><th class="num">留言</th></tr></thead><tbody>' +
      S.groups.map(function (g, i) {
        return '<tr><td>' + (i + 1) + '</td><td>' + esc(g.id) + '</td><td>' + esc(g.game) + '</td><td class="num"><b>' + g.votes + '</b></td><td class="num">' + g.voters + '</td>' +
          g.r.map(function (x) { return '<td class="num">' + (g.rc ? x.toFixed(2) : '–') + '</td>'; }).join('') +
          '<td class="num">' + (g.rc ? g.avg.toFixed(2) : '–') + '</td><td class="num">' + g.rc + '</td><td class="num">' + g.comments + '</td></tr>';
      }).join('') + '</tbody></table></div>';

    html += reviewerHtml();

    html += '<h2>學生參與（' + voted + ' 人已投票，' + (A.students.length - voted) + ' 人未投）</h2><div class="tblwrap"><table><thead><tr><th>學號</th><th>姓名</th><th>組別</th><th class="num">已用票</th><th>投給</th><th class="num">評分組數</th><th class="num">留言</th><th>綁定的其他 Google 帳號</th><th></th></tr></thead><tbody>' +
      S.students.sort(function (a, b) { return a.used - b.used || a.sid.localeCompare(b.sid); }).map(function (s) {
        return '<tr><td>' + esc(s.sid) + '</td><td>' + esc(s.name) + '</td><td>' + esc(s.group) + '</td><td class="num">' + (s.used ? s.used : '<span class="muted">0</span>') + ' / ' + st.votes + '</td><td>' + esc(s.detail) + '</td><td class="num">' + s.rated + '</td><td class="num">' + s.cmts + '</td><td>' + esc(s.google || '') + '</td><td>' +
          (s.google ? '<button class="btn sm ghost" data-unbind="' + esc(s.sid) + '">解除綁定</button>' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div>';

    html += '<h2>留言管理</h2><div class="tblwrap"><table><thead><tr><th>時間</th><th>組</th><th>留言者</th><th>內容</th><th>狀態</th><th></th></tr></thead><tbody>' +
      (A.comments.length ? A.comments.slice().reverse().map(function (c) {
        var shown = c.status === '顯示';
        return '<tr class="' + (shown ? '' : 'hidden-cmt') + '"><td>' + fmt(c.at) + '</td><td>' + esc(c.group) + '</td><td>' + esc(c.name) + '（' + esc(c.sid) + '）</td><td>' + esc(c.text) + '</td><td>' + esc(c.status) + '</td><td>' +
          (c.status === '本人刪除' ? '' : '<button class="btn sm ghost" data-cmt="' + esc(c.id) + '" data-hide="' + (shown ? 1 : 0) + '">' + (shown ? '刪除' : '恢復') + '</button>') + '</td></tr>';
      }).join('') : '<tr><td colspan="6" class="muted">尚無留言</td></tr>') + '</tbody></table></div>';
    $('#app').innerHTML = html;

    $('#saveSet').onclick = function () {
      var dl = $('#sDl').value;
      api('adminSettings', { settings: { open: $('#sOpen').checked, deadline: dl ? new Date(dl).toISOString() : '', votes: Number($('#sVotes').value), allowOwn: $('#sOwn').checked } })
        .then(function (r) { A.settings = r.settings; toast('設定已儲存'); render(); }).catch(function (e) { toast(e.message, true); });
    };
    $('#reload').onclick = load;
    $('#expG').onclick = function () {
      download(cls + '_各組成績.csv', [['名次', '組別', '遊戲', '票數', '投票人數'].concat(LABELS).concat(['平均', '評分人數', '留言數'])].concat(S.groups.map(function (g, i) {
        return [i + 1, g.id, g.game, g.votes, g.voters].concat(g.r.map(function (x) { return g.rc ? x.toFixed(2) : ''; })).concat([g.rc ? g.avg.toFixed(2) : '', g.rc, g.comments]);
      })));
    };
    $('#expS').onclick = function () {
      download(cls + '_學生參與.csv', [['學號', '姓名', '組別', '已用票', '投給', '評分組數', '留言數', 'Google帳號']].concat(S.students.map(function (s) {
        return [s.sid, s.name, s.group, s.used, s.detail, s.rated, s.cmts, s.google || ''];
      })));
    };
    if ($('#expR')) $('#expR').onclick = function () {
      download(cls + '_課外審查.csv', [['時間', '審查員', 'Google帳號', '組別', '遊戲', '票數'].concat(LABELS).concat(['評語'])].concat(A.reviews.map(function (r) {
        return [fmt(r.at), r.name, r.email, r.group, gameOf(r.group), r.n].concat(r.scores).concat([r.text]);
      })));
    };
    $('#expC').onclick = function () {
      download(cls + '_留言.csv', [['時間', '組別', '學號', '姓名', '內容', '狀態']].concat(A.comments.map(function (c) { return [fmt(c.at), c.group, c.sid, c.name, c.text, c.status]; })));
    };
  }
  function gameOf(id) { var g = (data.groups || []).filter(function (x) { return x.id === id; })[0]; return g ? g.game : ''; }
  /** 課外審查員的結果：和學生的票數分開算，只有這裡和試算表看得到 */
  function reviewerHtml() {
    if (!A.reviews) return '';   // 後台程式還沒更新
    var h = '<h2>課外審查員（只有老師看得到，沒有算進上面的票數）</h2>';
    if (!A.reviewers.length && !A.reviews.length) return h + '<p class="muted">還沒有審查員。請在試算表的「審查員」工作表填入 Google 帳號和名稱。</p>';
    h += '<p>' + A.reviewers.map(function (v) {
      var mine = A.reviews.filter(function (r) { return r.email === v.email; });
      return esc(v.name) + '：審了 ' + mine.length + ' 組、投了 ' + mine.reduce(function (a, r) { return a + r.n; }, 0) + ' 票';
    }).join('<br>') + '</p><div class="formrow" style="justify-content:flex-start"><button class="btn sm" id="expR">匯出課外審查 CSV</button></div>';
    var by = {};
    A.reviews.forEach(function (r) { (by[r.group] = by[r.group] || []).push(r); });
    var list = Object.keys(by).map(function (id) {
      var n = 0, sum = 0;
      by[id].forEach(function (r) { n += r.n; r.scores.forEach(function (x) { sum += x; }); });
      return { id: id, n: n, avg: sum / by[id].length / 4, rows: by[id] };
    }).sort(function (a, b) { return b.n - a.n || b.avg - a.avg || a.id.localeCompare(b.id); });
    return h + '<div class="tblwrap"><table><thead><tr><th>組</th><th>遊戲</th><th class="num">合計票數</th><th class="num">平均</th><th>審查員</th><th class="num">票</th>' +
      LABELS.map(function (l) { return '<th class="num">' + l + '</th>'; }).join('') + '<th>評語</th></tr></thead><tbody>' +
      (list.length ? list.map(function (g) {
        return g.rows.map(function (r, i) {
          return '<tr>' + (i ? '' : '<td rowspan="' + g.rows.length + '">' + esc(g.id) + '</td><td rowspan="' + g.rows.length + '">' + esc(gameOf(g.id)) + '</td><td class="num" rowspan="' + g.rows.length + '"><b>' + g.n + '</b></td><td class="num" rowspan="' + g.rows.length + '">' + g.avg.toFixed(2) + '</td>') +
            '<td>' + esc(r.name) + '</td><td class="num">' + r.n + '</td>' + r.scores.map(function (x) { return '<td class="num">' + x + '</td>'; }).join('') + '<td>' + esc(r.text) + '</td></tr>';
        }).join('');
      }).join('') : '<tr><td colspan="11" class="muted">審查員還沒有送出評語</td></tr>') + '</tbody></table></div>';
  }
  function kpi(v, l) { return '<div class="kpi"><b>' + v + '</b><span>' + l + '</span></div>'; }
  function download(name, rows) {
    var csv = '﻿' + rows.map(function (r) { return r.map(function (x) { x = String(x == null ? '' : x); return /[",\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }).join(','); }).join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = name; a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.cmt) {
      api('adminComment', { id: b.dataset.cmt, hide: b.dataset.hide === '1' }).then(function () { toast('已更新'); load(); }).catch(function (er) { toast(er.message, true); });
    }
    if (b.dataset.unbind && confirm('解除 ' + b.dataset.unbind + ' 的 Google 綁定？')) {
      api('adminUnbind', { sid: b.dataset.unbind }).then(function () { toast('已解除綁定'); load(); }).catch(function (er) { toast(er.message, true); });
    }
  });
  load();
})();
