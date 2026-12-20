/* 園遊會背景音樂：用 Web Audio 即時合成（沒有音檔）
   兩首可切換：
   - xmas 聖誕串燒：Jingle Bells → We Wish You a Merry Christmas → Deck the Halls
     （三首都是 1800 年代的公有領域旋律；這裡是自己用程式重新編曲合成，不是別人的錄音）
   - fair 園遊會拉丁風：原創旋律，馬林巴＋口哨＋響棒＋康加鼓
   用法：FairMusic.start() / stop() / setVolume(0–1) / setSong('xmas'|'fair') / on / song */
(function () {
  'use strict';
  var _ = null, R = 0;        // _＝延長上一個音，R＝休止
  // 和弦（三和弦，第三八度）
  var G = [55, 59, 62], C = [48, 52, 55], D = [50, 54, 57], A = [45, 49, 52], Am = [45, 48, 52],
      B = [47, 51, 54], F = [53, 57, 60], Em = [52, 55, 59];

  var SONGS = {
    xmas: { name: '🎄 聖誕', bpm: 120, style: 'xmas', sections: [
      { bar: 8, chords: [G, G, G, G, C, G, A, D, G, G, G, G, C, G, D, G], lead: [   // Jingle Bells
        83, _, 83, _, 83, _, _, _,   83, _, 83, _, 83, _, _, _,   83, _, 86, _, 79, _, _, 81,   83, _, _, _, _, _, R, R,
        84, _, 84, _, 84, _, _, 84,  84, _, 83, _, 83, _, 83, 83, 83, _, 81, _, 81, _, 83, _,   81, _, _, _, 86, _, _, _,
        83, _, 83, _, 83, _, _, _,   83, _, 83, _, 83, _, _, _,   83, _, 86, _, 79, _, _, 81,   83, _, _, _, _, _, R, R,
        84, _, 84, _, 84, _, _, 84,  84, _, 83, _, 83, _, 83, 83, 86, _, 86, _, 84, _, 81, _,   79, _, _, _, _, _, R, R ] },
      { bar: 6, chords: [D, G, C, A, D, B, C, D, G], lead: [                         // We Wish You a Merry Christmas（3/4 拍）
        R, R, R, R, 74, _,
        79, _, 79, 81, 79, 78,   76, _, 76, _, 76, _,   81, _, 81, 83, 81, 79,   78, _, 74, _, 74, _,
        83, _, 83, 84, 83, 81,   79, _, 76, _, 74, 74,  76, _, 81, _, 78, _,     79, _, _, _, _, R ] },
      { bar: 8, chords: [G, G, D, G, G, G, D, G, D, G, A, D, G, G, D, G], lead: [   // Deck the Halls
        86, _, _, 84, 83, _, 81, _,  79, _, 81, _, 83, _, 79, _,  81, 83, 84, 81, 83, _, _, 81,  79, _, 78, _, 79, _, _, R,
        86, _, _, 84, 83, _, 81, _,  79, _, 81, _, 83, _, 79, _,  81, 83, 84, 81, 83, _, _, 81,  79, _, 78, _, 79, _, _, R,
        81, _, _, 83, 84, _, 81, _,  83, _, _, 84, 86, _, 81, _,  83, 85, 86, _, 88, 90, 91, _,  90, _, 88, _, 86, _, _, R,
        86, _, _, 84, 83, _, 81, _,  79, _, 81, _, 83, _, 79, _,  81, 83, 84, 81, 83, _, _, 81,  79, _, 78, _, 79, _, _, R ] }
    ] },
    fair: { name: '🎪 園遊會', bpm: 110, style: 'latin', sections: [
      { bar: 8, chords: [C, F, G, C, Am, F, G, C], lead: [
        R, 76, _, 79, _, 81, 79, 76,   77, _, 81, _, 84, _, 81, _,   79, _, 83, _, 86, 84, 83, 79,   84, _, _, R, R, 79, 81, 83,
        84, _, 83, 81, _, 79, 76, _,   77, _, 81, _, 77, _, 74, _,   79, _, 77, 76, 74, _, 71, 74,   72, _, _, _, R, R, R, R ] },
      { bar: 8, chords: [F, G, Em, Am, F, G, C, C], lead: [
        81, _, 81, 79, 81, _, 84, _,   83, _, 83, 81, 83, _, 86, _,   84, _, 83, 81, 79, _, 76, _,   81, _, _, _, R, 76, 79, 81,
        84, _, 84, 83, 81, _, 77, _,   86, _, 84, 83, 79, _, 83, _,   84, _, _, _, 79, _, 76, _,     72, _, _, _, R, R, R, R ] }
    ] }
  };

  // 把一首歌攤平成一格一格（八分音符）
  function flatten(song) {
    var out = [];
    song.sections.forEach(function (sec) {
      sec.lead.forEach(function (n, i) {
        var bar = Math.floor(i / sec.bar);
        out.push({ n: n, ch: sec.chords[bar], e: i % sec.bar, barLen: sec.bar, bar: bar });
      });
    });
    out.forEach(function (s, i) {   // 算每個音要延長幾格
      var h = 1; while (h < 6 && out[(i + h) % out.length].n === _) h++;
      s.hold = h;
    });
    return out;
  }
  Object.keys(SONGS).forEach(function (k) { SONGS[k].steps = flatten(SONGS[k]); });

  var songId = 'xmas', vol = 0.6, ac = null, master = null, noise = null, timer = null, step = 0, nextT = 0, loop = 0;
  function cur() { return SONGS[songId]; }
  function STEP() { return 60 / cur().bpm / 2; }
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function env(g, t, a, v, len) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  }
  function osc(type, f, t, len, dest) {
    var o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.connect(dest);
    o.start(t); o.stop(t + len + 0.05); return o;
  }
  // 笛聲／口哨：正弦＋顫音
  function flute(m, t, len, v, whistle) {
    var g = ac.createGain(); g.connect(master); env(g, t, whistle ? 0.02 : 0.03, v, len);
    var f = hz(m + (whistle ? 12 : 0));
    var o = osc('sine', f, t, len, g);
    var lfo = ac.createOscillator(), lg = ac.createGain();
    lfo.frequency.value = whistle ? 6.5 : 5.2; lg.gain.value = f * (whistle ? 0.012 : 0.005);
    lfo.connect(lg); lg.connect(o.frequency); lfo.start(t); lfo.stop(t + len + 0.05);
    if (!whistle) { var g2 = ac.createGain(); g2.gain.value = 0.3; g2.connect(g); osc('triangle', f, t, len, g2); }
  }
  // 木琴／鐘琴／馬林巴：敲擊聲
  function mallet(m, t, v, len, kind) {
    var g = ac.createGain(); g.connect(master); env(g, t, 0.004, v, len);
    osc('sine', hz(m), t, len, g);
    var g2 = ac.createGain(); g2.gain.value = kind === 'glock' ? 0.3 : 0.1; g2.connect(g);
    osc('sine', hz(m) * (kind === 'glock' ? 2.76 : 4), t, len * 0.4, g2);
  }
  function brass(ch, t, len, v) {
    var f = ac.createBiquadFilter(), g = ac.createGain();
    f.type = 'lowpass'; f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(1200, t + 0.1); f.frequency.linearRampToValueAtTime(700, t + len);
    f.connect(g); g.connect(master);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.05);
    g.gain.setValueAtTime(v, t + len * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    ch.forEach(function (m, k) { var o = osc('sawtooth', hz(m + 12), t, len, f); o.detune.value = (k - 1) * 6; });
  }
  function bassNote(m, t, len, v) {
    var f = ac.createBiquadFilter(), g = ac.createGain();
    f.type = 'lowpass'; f.frequency.value = 600; f.connect(g); g.connect(master); env(g, t, 0.01, v || 0.5, len);
    osc('triangle', hz(m), t, len, f);
  }
  function noiseHit(t, len, v, type, freq, q) {
    var s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; f.type = type; f.frequency.value = freq; if (q) f.Q.value = q;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random() * 0.5); s.stop(t + len + 0.02);
  }
  function sleigh(t, v) {   // 雪橇鈴鐺：幾個很短的高頻叮叮
    for (var k = 0; k < 3; k++) noiseHit(t + k * 0.018, 0.06, v * (1 - k * 0.25), 'bandpass', 7500 + k * 900, 6);
  }
  function kick(t, v) {
    var o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.1);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.2);
  }
  function conga(t, hi, v) {
    var o = ac.createOscillator(), g = ac.createGain(), f0 = hi ? 330 : 220;
    o.frequency.setValueAtTime(f0 * 1.3, t); o.frequency.exponentialRampToValueAtTime(f0, t + 0.04);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.2);
  }
  function clave(t) { var g = ac.createGain(); g.connect(master); env(g, t, 0.002, 0.12, 0.06); osc('sine', 2500, t, 0.06, g); }

  function playXmas(s, t, S) {
    var e = s.e, waltz = s.barLen === 6, beat = e % 2 === 0;
    // 雪橇鈴鐺：每個八分音符，拍點稍強
    sleigh(t, beat ? 0.12 : 0.07);
    if (e === 0) kick(t, 0.4);
    if (!waltz && e === 4) kick(t, 0.3);
    if (!waltz && (e === 2 || e === 6)) noiseHit(t, 0.08, 0.1, 'bandpass', 1800);
    // 貝斯：4/4 根音–五音；3/4 「嗯—趴趴」
    if (e === 0) bassNote(s.ch[0] - 12, t, S * 1.6);
    if (!waltz && e === 4) bassNote(s.ch[2] - 24, t, S * 1.6);
    if (waltz && (e === 2 || e === 4)) s.ch.forEach(function (m) { mallet(m + 12, t, 0.045, 0.2, 'mar'); });
    if (!waltz && (e === 2 || e === 6)) brass(s.ch, t, S * 0.7, 0.025);
    if (e === 0) brass(s.ch, t, S * (waltz ? 1.2 : 1.6), 0.03);
    if (s.n) {
      flute(s.n, t, S * s.hold * 0.95 + 0.05, 0.15);
      mallet(s.n + 12, t, loop % 2 ? 0.06 : 0.035, 0.5, 'glock');
    }
  }
  function playLatin(s, t, S) {
    var e = s.e, odd = s.bar % 2;
    noiseHit(t, 0.04, e % 2 ? 0.06 : 0.035, 'highpass', 6500);             // 沙鈴
    if ((odd ? [2, 4] : [0, 3, 6]).indexOf(e) >= 0) clave(t);              // 響棒（3-2 clave）
    if (e === 0 || e === 4) kick(t, 0.35);
    if (e === 3 || e === 7) conga(t, false, 0.28);
    if (e === 6) conga(t, true, 0.22);
    // 貝斯：拉丁「根音—五音」切分
    if (e === 0) bassNote(s.ch[0] - 12, t, S * 1.4, 0.5);
    if (e === 3) bassNote(s.ch[2] - 24, t, S * 0.9, 0.45);
    if (e === 6) bassNote(s.ch[0] - 12, t, S * 0.9, 0.4);
    // 馬林巴伴奏：反拍和弦＋分解
    if (e % 2 === 1) s.ch.forEach(function (m) { mallet(m + 12, t, 0.04, 0.25, 'mar'); });
    if (e === 0 || e === 4) mallet(s.ch[e === 0 ? 0 : 1] + 24, t, 0.05, 0.3, 'mar');
    // 旋律：馬林巴主奏；第二輪起加口哨
    if (s.n) {
      mallet(s.n, t, 0.1, 0.5, 'mar');
      if (loop % 2 === 1) flute(s.n, t, S * s.hold * 0.9 + 0.04, 0.07, true);
    }
  }
  function tick() {
    var song = cur(), S = STEP();
    while (nextT < ac.currentTime + 0.15) {
      var s = song.steps[step];
      if (song.style === 'xmas') playXmas(s, nextT, S); else playLatin(s, nextT, S);
      nextT += S; step++;
      if (step >= song.steps.length) { step = 0; loop++; }
    }
  }
  function gainOf(v) { return 0.55 * v * v; }
  function start() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    if (!ac) {
      ac = new AC();
      master = ac.createGain(); master.gain.value = gainOf(vol);
      var comp = ac.createDynamicsCompressor();
      master.connect(comp); comp.connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      var d = noise.getChannelData(0); for (var k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
    if (!timer) { step = 0; loop = 0; nextT = ac.currentTime + 0.08; timer = setInterval(tick, 25); }
    M.on = true;
    return true;
  }
  function stop() {
    if (timer) { clearInterval(timer); timer = null; }
    if (ac) ac.suspend();
    M.on = false;
  }
  function setVolume(v) {
    vol = Math.max(0, Math.min(1, v));
    if (master) master.gain.setTargetAtTime(gainOf(vol), ac.currentTime, 0.05);
  }
  function setSong(id) {
    if (!SONGS[id] || id === songId) return;
    songId = id; step = 0; loop = 0; M.song = id;
    if (ac && timer) nextT = Math.max(nextT, ac.currentTime + 0.05);
  }
  // 切到別的分頁時暫停，回來再接著放
  document.addEventListener('visibilitychange', function () {
    if (!M.on || !ac) return;
    if (document.hidden) { clearInterval(timer); timer = null; ac.suspend(); }
    else { ac.resume(); if (!timer) { nextT = ac.currentTime + 0.08; timer = setInterval(tick, 25); } }
  });
  var M = window.FairMusic = {
    on: false, song: songId, start: start, stop: stop, setVolume: setVolume, setSong: setSong,
    songs: Object.keys(SONGS).map(function (k) { return { id: k, name: SONGS[k].name }; })
  };
})();
