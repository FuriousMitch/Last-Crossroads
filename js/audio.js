/* Original sounds made with the browser's built-in audio tools. No files, no internet. */
(function () {
  'use strict';

  var ac = null;
  var master = null;
  var noise = null;
  var muted = false;
  var ready = false;

  function ensure() {
    if (ac) return ac;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ac = new AC();
      master = ac.createGain();
      master.gain.value = muted ? 0 : 0.22;
      master.connect(ac.destination);
    } catch (err) {
      ac = null;
    }
    return ac;
  }

  function noiseBuffer() {
    if (noise || !ac) return noise;
    var len = Math.floor(ac.sampleRate * 0.5);
    var buf = ac.createBuffer(1, len, ac.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    noise = buf;
    return buf;
  }

  function tone(freq, dur, type, gain, slide) {
    if (!ready || muted) return;
    var ctx = ensure();
    if (!ctx || !master) return;
    try {
      var t = ctx.currentTime;
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      o.type = type || 'square';
      o.frequency.setValueAtTime(Math.max(40, freq), t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(master);
      o.start(t);
      o.stop(t + dur + 0.02);
    } catch (err) { /* keep playing even if a blip fails */ }
  }

  function burst(dur, gain, freq) {
    if (!ready || muted) return;
    var ctx = ensure();
    if (!ctx || !master) return;
    try {
      var src = ctx.createBufferSource();
      src.buffer = noiseBuffer();
      var filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = freq || 1200;
      var g = ctx.createGain();
      var t = ctx.currentTime;
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(filter);
      filter.connect(g);
      g.connect(master);
      src.start(t);
      src.stop(t + dur + 0.02);
    } catch (err) { /* ignore */ }
  }

  function unlock() {
    var ctx = ensure();
    if (!ctx) return;
    ready = true;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
  }

  function setMuted(flag) {
    muted = !!flag;
    if (master) master.gain.value = muted ? 0 : 0.22;
  }

  window.SFX = {
    unlock: unlock,
    setMuted: setMuted,
    shoot: function (kind) {
      if (kind === 'shotgun') { burst(0.14, 0.28, 700); tone(140, 0.09, 'square', 0.08, -70); }
      else if (kind === 'smg') { tone(760, 0.035, 'square', 0.05, -200); burst(0.03, 0.05, 2000); }
      else if (kind === 'rifle') { tone(220, 0.08, 'square', 0.09, -80); burst(0.06, 0.12, 900); }
      else if (kind === 'lmg') { tone(110, 0.04, 'square', 0.08, -30); burst(0.045, 0.12, 420); }
      else if (kind === 'rocket') { tone(160, 0.09, 'square', 0.08, -90); burst(0.12, 0.14, 480); }
      else { tone(640, 0.05, 'square', 0.06, -180); burst(0.04, 0.06, 1800); }
    },
    reload: function () { tone(420, 0.05, 'square', 0.05, 0); tone(680, 0.06, 'square', 0.05, 40); },
    empty: function () { tone(180, 0.05, 'square', 0.04, -40); },
    hit: function () { burst(0.05, 0.08, 1600); tone(320, 0.04, 'square', 0.04, -80); },
    dieZ: function () { tone(200, 0.14, 'square', 0.06, -140); },
    hurt: function () { tone(160, 0.16, 'sawtooth', 0.08, -90); },
    down: function () { tone(220, 0.25, 'sawtooth', 0.08, -160); tone(110, 0.4, 'square', 0.06, -50); },
    groan: function () { tone(90 + Math.random() * 40, 0.18, 'sawtooth', 0.03, -20); },
    pickup: function () { tone(523, 0.07, 'square', 0.06, 0); tone(784, 0.1, 'square', 0.05, 0); },
    buy: function () { tone(880, 0.06, 'square', 0.06, 0); tone(1175, 0.08, 'square', 0.05, 0); },
    heal: function () { tone(523, 0.06, 'triangle', 0.06, 0); tone(659, 0.08, 'triangle', 0.05, 0); tone(784, 0.1, 'triangle', 0.05, 0); },
    wave: function (boss) {
      if (boss) { tone(130, 0.2, 'square', 0.08, -30); tone(98, 0.28, 'square', 0.07, -20); tone(78, 0.36, 'sawtooth', 0.05, -10); }
      else { tone(523, 0.08, 'square', 0.06, 0); tone(659, 0.08, 'square', 0.05, 0); tone(784, 0.12, 'square', 0.05, 0); }
    },
    spit: function () { burst(0.08, 0.06, 600); tone(240, 0.08, 'sawtooth', 0.03, -40); },
    warn: function () { tone(660, 0.07, 'square', 0.07, 0); tone(392, 0.14, 'sawtooth', 0.06, -60); },
    slam: function () { burst(0.16, 0.16, 300); tone(70, 0.2, 'sine', 0.08, -20); },
    boom: function () { burst(0.32, 0.32, 240); tone(62, 0.38, 'sine', 0.14, -24); tone(40, 0.45, 'square', 0.05, -12); },
    ui: function () { tone(700, 0.05, 'square', 0.05, 80); }
  };
})();
