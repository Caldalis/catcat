/* ══════════════════════════════════════════
   audio.js —— WebAudio 合成的 8-bit 音效
   没有任何外部音频文件，纯代码发声。
   ══════════════════════════════════════════ */
(function (global) {
  'use strict';

  var Sfx = {
    enabled: true,
    ctx: null,
    master: null
  };

  function ensure() {
    if (Sfx.ctx) {
      if (Sfx.ctx.state === 'suspended') Sfx.ctx.resume();
      return Sfx.ctx;
    }
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;
    try {
      Sfx.ctx = new AC();
      Sfx.master = Sfx.ctx.createGain();
      Sfx.master.gain.value = 0.22;
      Sfx.master.connect(Sfx.ctx.destination);
    } catch (e) {
      Sfx.ctx = null;
    }
    return Sfx.ctx;
  }
  Sfx.unlock = ensure;

  /* 单个音符 */
  function tone(freq, dur, type, vol, delay, slideTo) {
    if (!Sfx.enabled) return;
    var ac = ensure();
    if (!ac) return;
    var t0 = ac.currentTime + (delay || 0);
    var osc = ac.createOscillator();
    var g = ac.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.3, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(Sfx.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }
  Sfx.tone = tone;

  /* 噪声（脚步、碰撞、水声） */
  function noise(dur, vol, filterFreq, delay) {
    if (!Sfx.enabled) return;
    var ac = ensure();
    if (!ac) return;
    var t0 = ac.currentTime + (delay || 0);
    var len = Math.max(1, Math.floor(ac.sampleRate * dur));
    var buf = ac.createBuffer(1, len, ac.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ac.createBufferSource();
    src.buffer = buf;
    var f = ac.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(filterFreq || 1200, t0);
    var g = ac.createGain();
    g.gain.value = vol || 0.2;
    src.connect(f); f.connect(g); g.connect(Sfx.master);
    src.start(t0);
  }

  function seq(notes, type, vol, step) {
    step = step || 0.08;
    for (var i = 0; i < notes.length; i++) {
      if (notes[i] > 0) tone(notes[i], step * 1.5, type, vol, i * step);
    }
  }

  var N = { C4: 262, D4: 294, E4: 330, F4: 349, G4: 392, A4: 440, B4: 494, C5: 523, D5: 587, E5: 659, G5: 784, C6: 1047 };

  var BANK = {
    click:  function () { tone(520, 0.05, 'square', 0.18); },
    open:   function () { seq([N.C5, N.E5], 'square', 0.2, 0.05); },
    close:  function () { seq([N.E5, N.C5], 'square', 0.16, 0.05); },
    eat:    function () { tone(220, 0.07, 'triangle', 0.3); tone(180, 0.09, 'triangle', 0.26, 0.09); },
    yum:    function () { seq([N.G4, N.C5, N.E5], 'triangle', 0.24, 0.07); },
    coin:   function () { seq([N.E5, N.G5], 'square', 0.22, 0.05); },
    happy:  function () { seq([N.C5, N.E5, N.G5, N.C6], 'square', 0.2, 0.06); },
    pet:    function () { tone(700, 0.09, 'sine', 0.22, 0, 900); },
    wash:   function () { noise(0.5, 0.16, 900); tone(900, 0.3, 'sine', 0.08, 0, 1500); },
    sleep:  function () { seq([N.G4, N.E4, N.C4], 'sine', 0.22, 0.13); },
    wake:   function () { seq([N.C4, N.E4, N.G4, N.C5], 'sine', 0.2, 0.08); },
    error:  function () { tone(150, 0.16, 'sawtooth', 0.18, 0, 90); },
    levelup:function () { seq([N.C5, N.E5, N.G5, N.C6, N.G5, N.C6], 'square', 0.22, 0.09); },
    jump:   function () { tone(380, 0.12, 'square', 0.2, 0, 720); },
    hit:    function () { noise(0.18, 0.3, 500); tone(160, 0.18, 'sawtooth', 0.2, 0, 70); },
    catch_: function () { tone(660, 0.06, 'square', 0.2, 0, 880); },
    tick:   function () { tone(880, 0.04, 'square', 0.12); },
    lamp1:  function () { tone(392, 0.16, 'triangle', 0.26); },
    lamp2:  function () { tone(494, 0.16, 'triangle', 0.26); },
    lamp3:  function () { tone(587, 0.16, 'triangle', 0.26); },
    lamp4:  function () { tone(784, 0.16, 'triangle', 0.26); },
    win:    function () { seq([N.C5, N.D5, N.E5, N.G5, N.C6], 'square', 0.2, 0.08); },
    lose:   function () { seq([N.E4, N.D4, N.C4], 'sawtooth', 0.18, 0.12); },
    buy:    function () { seq([N.G4, N.C5], 'square', 0.2, 0.06); tone(1200, 0.1, 'sine', 0.1, 0.12); }
  };

  Sfx.play = function (name) {
    if (!Sfx.enabled) return;
    var f = BANK[name];
    if (f) { try { f(); } catch (e) { /* 忽略音频异常 */ } }
  };

  Sfx.setEnabled = function (on) {
    Sfx.enabled = !!on;
    if (on) ensure();
  };

  global.Sfx = Sfx;
})(window);
