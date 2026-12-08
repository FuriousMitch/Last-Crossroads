/* Last Crossroads
   A small-town zombie wave shooter. Everything you see is drawn here.
   Everything you hear is made in audio.js. Nothing is loaded from the internet.

   Balance numbers live in the BALANCE section near the top. */
(function () {
  'use strict';

  var VIEW_W = 640;
  var VIEW_H = 360;
  var WORLD_W = 1080;
  var WORLD_H = 760;
  var PLAYER_X = 540;
  var PLAYER_Y = 380;
  var ROAD_Y = 340;
  var ROAD_H = 80;
  var ROAD_X = 500;
  var ROAD_W = 80;
  var GRID = 64;
  var SAVE_KEY = 'last-crossroads-v1';
  var MAX_UPGRADE = 6;
  var HEAL_CHUNK = 40;
  var HEAL_COST = 30;

  /* ---------- BALANCE ---------- */
  var WDEFS = [
    { id: 'pistol', name: 'Pistol', key: '1', kind: 'bullet', unlock: 0, tier: 1,
      blurb: 'Trusty sidearm. The ammo never runs out.',
      dmg: 12, dmgUp: 5, rate: 3.8, rateUp: 0.45, mag: 12, magUp: 3,
      reload: 1.05, reloadUp: -0.12, pellets: 1, spread: 0.045, speed: 700,
      range: 780, pierce: 0, cone: 0, drain: 0, color: '#ffe66d',
      reserveMax: Infinity, startReserve: Infinity, pack: 1, packCost: 1 },
    { id: 'shotgun', name: 'Shotgun', key: '2', kind: 'bullet', unlock: 220, tier: 1.15,
      blurb: 'Wide blast. Up close it drops a walker, and often the one beside them.',
      dmg: 18, dmgUp: 7, rate: 0.95, rateUp: 0.125, mag: 5, magUp: 1,
      reload: 1.65, reloadUp: -0.16, pellets: 6, spread: 0.48, speed: 540,
      range: 200, pierce: 0, cone: 0, drain: 0, color: '#ffd166',
      reserveMax: 84, startReserve: 36, pack: 12, packCost: 24 },
    { id: 'smg', name: 'SMG', key: '3', kind: 'bullet', unlock: 520, tier: 1.3,
      blurb: 'Matches the pistol at full upgrade, and fires much faster.',
      dmg: 12, dmgUp: 5, rate: 6.5, rateUp: 0.9, mag: 28, magUp: 4,
      reload: 1.25, reloadUp: -0.1, pellets: 1, spread: 0.12, speed: 640,
      range: 460, pierce: 0, cone: 0, drain: 0, color: '#d6ecff',
      reserveMax: 400, startReserve: 180, pack: 60, packCost: 28 },
    { id: 'rifle', name: 'Rifle', key: '4', kind: 'bullet', unlock: 980, tier: 1.5,
      blurb: 'Hard hits that punch through two extra zombies.',
      dmg: 28, dmgUp: 8, rate: 3.6, rateUp: 1.1, mag: 10, magUp: 2,
      reload: 1.45, reloadUp: -0.12, pellets: 1, spread: 0.02, speed: 980,
      range: 1100, pierce: 2, cone: 0, drain: 0, color: '#fff3b0',
      reserveMax: 140, startReserve: 56, pack: 16, packCost: 32 },
    { id: 'lmg', name: 'LMG', key: '5', kind: 'bullet', unlock: 1700, tier: 1.75,
      blurb: 'The endgame gun. Rifle-sized hits, a huge magazine, and it punches through two extra zombies. You move slower while it fires.',
      dmg: 24, dmgUp: 9, rate: 13, rateUp: 1.5, mag: 80, magUp: 20,
      reload: 2.75, reloadUp: -0.18, pellets: 1, spread: 0.13, speed: 720,
      range: 640, pierce: 2, cone: 0, drain: 0, color: '#ff6a2a',
      reserveMax: 800, startReserve: 240, pack: 100, packCost: 36 },
    { id: 'rocket', name: 'Rocket', key: '6', kind: 'rocket', unlock: 2000, tier: 1.9,
      blurb: 'One slow rocket. It blows up on the first zombie, wall, or car it hits. The blast does not hurt you. Fire, then swap guns.',
      dmg: 480, dmgUp: 70, rate: 1, rateUp: 0, mag: 1, magUp: 0,
      reload: 3.0, reloadUp: -0.12, pellets: 1, spread: 0, speed: 280,
      range: 460, pierce: 0, cone: 0, drain: 0, color: '#ffb703',
      blast: 46, blastUp: 3, reserveUp: 2,
      reserveMax: 12, startReserve: 6, pack: 2, packCost: 80,
      tracks: [
        { id: 'dmg', label: 'Damage' },
        { id: 'blast', label: 'Blast' },
        { id: 'rel', label: 'Reload' },
        { id: 'reserve', label: 'Reserve' }
      ] }
  ];

  var COST_BASE = { dmg: 48, rate: 58, mag: 42, rel: 52, blast: 56, reserve: 46 };

  var BOSS_NAMES = ['Big Ned', 'Mama Bramble', 'Silo Sam', "Ol' Tirefire", 'The County Line', 'Grandpa Gulch'];

  function upgradeCost(idx, stat, level) {
    var cost = Math.round((COST_BASE[stat] || 50) * WDEFS[idx].tier * (1 + level * 0.9));
    if (level >= 4) cost = Math.round(cost * (1.85 + (level - 4) * 0.75));
    return cost;
  }

  function tracksOf(def) {
    return def.tracks || [
      { id: 'dmg', label: 'Damage' },
      { id: 'rate', label: 'Fire rate' },
      { id: 'mag', label: 'Magazine' },
      { id: 'rel', label: 'Reload' }
    ];
  }

  function reserveCap(w) {
    var d = WDEFS[w.idx];
    return d.reserveMax + (d.reserveUp || 0) * ((w.lvl && w.lvl.reserve) || 0);
  }

  function fullHealCost() {
    var missing = player.maxHp - player.hp;
    if (missing <= 0) return 0;
    return Math.max(20, Math.ceil(missing));
  }

  function composition(wave) {
    var early = {
      1: [5, 0, 0, 0, 0],
      2: [7, 0, 0, 0, 0],
      3: [7, 2, 0, 0, 0],
      4: [8, 3, 0, 0, 0],
      5: [6, 2, 0, 0, 0],
      6: [8, 3, 1, 0, 0],
      7: [8, 4, 1, 0, 0],
      8: [8, 4, 1, 1, 0],
      9: [8, 4, 2, 2, 0],
      10: [5, 2, 1, 1, 0]
    };
    var walkers, runners, brutes, spitters, minis, elites;
    if (early[wave]) {
      walkers = early[wave][0];
      runners = early[wave][1];
      brutes = early[wave][2];
      spitters = early[wave][3];
      minis = early[wave][4];
      elites = 0;
    } else {
      walkers = 8 + Math.floor((wave - 8) * 0.7);
      runners = 3 + Math.floor((wave - 6) * 0.55);
      brutes = 1 + Math.floor((wave - 6) / 3);
      spitters = 1 + Math.floor((wave - 7) / 2);
      minis = wave >= 11 ? 1 + Math.floor((wave - 11) / 4) : 0;
      elites = 0;
      if (wave >= 21) {
        var post = wave - 20;
        walkers += Math.floor(post * 0.7);
        runners += Math.floor(post * 0.45);
        brutes += Math.floor(post / 4);
        spitters += Math.floor(post / 5);
        minis += 1 + Math.floor(post / 3);
        elites = 1 + Math.floor(post * 0.65);
      }
      if (wave % 5 === 0) {
        walkers = Math.max(5, Math.floor(walkers * 0.65));
        runners = Math.floor(runners * 0.7);
        brutes = Math.max(1, brutes - 1);
      }
      var postCap = wave >= 21 ? Math.floor((wave - 20) * 0.7) : 0;
      var cap = Math.min(40, 14 + Math.floor(wave * 0.55) + postCap);
      function crowd() { return walkers + runners + brutes + spitters + minis + elites; }
      while (crowd() > cap && walkers > 4) walkers--;
      while (crowd() > cap && runners > 2) runners--;
      while (crowd() > cap && spitters > 2) spitters--;
      while (crowd() > cap && brutes > 2) brutes--;
      while (crowd() > cap && minis > 4) minis--;
      while (crowd() > cap && elites > 2) elites--;
    }
    return {
      walkers: walkers, runners: runners, brutes: brutes,
      spitters: spitters, minis: minis, elites: elites, boss: wave % 5 === 0
    };
  }

  function clearBonus(wave) { return 20 + wave * 12; }

  function bossName(wave) {
    var n = wave / 5 - 1;
    return BOSS_NAMES[n] || ('Road Boss ' + (wave / 5));
  }

  function waveBlurb(wave) {
    if (wave === 1) return 'They are coming in off the road.';
    if (wave === 3) return 'Runners are quick. Keep some space.';
    if (wave === 6) return 'A brute shrugs off small arms.';
    if (wave === 8) return 'Spitters hang back and lob goo. Rush them.';
    if (wave === 11) return 'Bruisers are smaller bosses in the crowd.';
    if (wave === 21) return 'Red elites take much more to put down.';
    if (wave % 5 === 0) return bossName(wave) + ' is on the road.';
    return 'Clear the crossroads.';
  }

  /* ---------- helpers ---------- */
  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function dist(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); }
  function fmt(n) {
    var s = String(Math.floor(n));
    return s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function hash2(x, y) {
    var n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return (n ^ (n >>> 16)) >>> 0;
  }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = (Math.random() * (i + 1)) | 0;
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function rectHit(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  var GLYPH = {
    A: [2, 5, 7, 5, 5], B: [6, 5, 6, 5, 6], C: [3, 4, 4, 4, 3], D: [6, 5, 5, 5, 6],
    E: [7, 4, 6, 4, 7], F: [7, 4, 6, 4, 4], G: [3, 4, 5, 5, 3], H: [5, 5, 7, 5, 5],
    I: [7, 2, 2, 2, 7], J: [1, 1, 1, 5, 2], K: [5, 5, 6, 5, 5], L: [4, 4, 4, 4, 7],
    M: [5, 7, 7, 5, 5], N: [6, 5, 5, 5, 5], O: [7, 5, 5, 5, 7], P: [6, 5, 6, 4, 4],
    Q: [7, 5, 5, 7, 1], R: [6, 5, 6, 5, 5], S: [3, 4, 2, 1, 6], T: [7, 2, 2, 2, 2],
    U: [5, 5, 5, 5, 7], V: [5, 5, 5, 5, 2], W: [5, 5, 7, 7, 5], X: [5, 5, 2, 5, 5],
    Y: [5, 5, 2, 2, 2], Z: [7, 1, 2, 4, 7],
    0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [7, 1, 7, 4, 7], 3: [7, 1, 7, 1, 7],
    4: [5, 5, 7, 1, 1], 5: [7, 4, 7, 1, 7], 6: [7, 4, 7, 5, 7], 7: [7, 1, 2, 2, 2],
    8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 7]
  };

  function drawGlyphText(ctx, text, x, y, color, scale) {
    ctx.fillStyle = color;
    var cx = x;
    var s = scale;
    var upper = String(text).toUpperCase();
    for (var i = 0; i < upper.length; i++) {
      var ch = upper.charAt(i);
      if (ch === ' ') { cx += 3 * s; continue; }
      var g = GLYPH[ch];
      if (!g) { cx += 4 * s; continue; }
      for (var row = 0; row < 5; row++) {
        var bits = g[row];
        for (var col = 0; col < 3; col++) {
          if (bits & (1 << (2 - col))) ctx.fillRect(cx + col * s, y + row * s, s, s);
        }
      }
      cx += 4 * s;
    }
  }

  /* ---------- state ---------- */
  var canvas, ctx, mapCanvas, mapCtx;
  var hud, hotbar, hintline, banner, tip;
  var reduceMotion = false;
  var keys = {};
  var mouse = { x: PLAYER_X + 80, y: PLAYER_Y };
  var pointer = { cx: 0, cy: 0, valid: false };
  var mouseDown = false;
  var pad = { x: 0, y: 0, aim: false, angle: 0, shoot: false, prev: [] };
  var solids = [];
  var buildings = [];
  var decor = { cars: [], fences: [], hedges: [], trees: [], wells: [], signs: [], chimneys: [] };
  var cam = { x: 0, y: 0 };
  var view = { x: 0, y: 0 };
  var grid = [];
  var gridCols = 0;
  var gridRows = 0;
  var gridReady = false;
  var stamp = 1;
  var navNodes = [];
  var navEdges = [];
  var idSeq = 1;
  var emptyT = 0;
  var groanT = 2;
  var lastTs = 0;
  var player = null;

  var state = {
    mode: 'title',
    debug: false,
    sim: false,
    god: false,
    mute: false,
    time: 0,
    wave: 0,
    waveT: 0,
    points: 0,
    score: 0,
    kills: 0,
    bestWave: 0,
    bestScore: 0,
    bestAtStartWave: 0,
    bestAtStartScore: 0,
    queue: [],
    expected: 0,
    spawned: 0,
    zombies: [],
    bullets: [],
    rockets: [],
    booms: [],
    spits: [],
    particles: [],
    floats: [],
    crates: [],
    shake: 0,
    hurtFlash: 0,
    bannerT: 0,
    tipT: 0,
    clearT: 0,
    lastBonus: 0,
    shopSel: 0,
    log: [],
    mapReport: null,
    botMove: { x: 0, y: 0 },
    dropped: []
  };

  function freshPlayer() {
    return {
      x: PLAYER_X, y: PLAYER_Y, r: 9,
      hp: 100, maxHp: 100, speed: 112,
      aim: 0, iframe: 0, walk: 0, moving: false, flash: 0, equipped: 0,
      weapons: WDEFS.map(function (d, idx) {
        return {
          idx: idx,
          owned: idx === 0,
          magAmmo: d.mag,
          reserve: d.startReserve,
          lvl: { dmg: 0, rate: 0, mag: 0, rel: 0, blast: 0, reserve: 0 },
          reloadT: 0,
          fireT: 0
        };
      })
    };
  }

  function currentWeapon() { return player.weapons[player.equipped]; }

  function statsOf(w) {
    var d = WDEFS[w.idx];
    var L = w.lvl;
    return {
      dmg: d.dmg + d.dmgUp * L.dmg,
      rate: Math.max(0.2, d.rate + d.rateUp * L.rate),
      mag: d.mag + d.magUp * L.mag,
      reload: Math.max(0.3, d.reload + d.reloadUp * L.rel),
      blast: (d.blast || 0) + (d.blastUp || 0) * (L.blast || 0),
      reserveMax: d.reserveMax + (d.reserveUp || 0) * (L.reserve || 0),
      range: d.range,
      cone: d.cone || 0,
      drain: d.drain || 0,
      pellets: d.pellets,
      spread: Math.max(0.008, d.spread * (1 - 0.06 * L.rate)),
      speed: d.speed,
      pierce: d.pierce,
      color: d.color,
      kind: d.kind
    };
  }

  /* ---------- storage ---------- */
  function loadSave() {
    try {
      var raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      var data = JSON.parse(raw);
      if (typeof data.bestWave === 'number' && data.bestWave > 0) state.bestWave = data.bestWave | 0;
      if (typeof data.bestScore === 'number' && data.bestScore > 0) state.bestScore = data.bestScore | 0;
      if (typeof data.mute === 'boolean') state.mute = data.mute;
    } catch (err) { /* private mode or blocked file storage */ }
  }

  function save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        bestWave: state.bestWave,
        bestScore: state.bestScore,
        mute: state.mute
      }));
    } catch (err) { /* ignore */ }
  }

  function addPoints(n) {
    n = Math.round(n);
    if (n <= 0) return;
    state.points += n;
    state.score += n;
    if (state.score > state.bestScore) {
      state.bestScore = state.score;
      save();
    }
  }

  function spend(n) {
    if (state.points < n) return false;
    state.points -= n;
    return true;
  }

  function noteBestWave() {
    if (state.wave > state.bestWave) {
      state.bestWave = state.wave;
      save();
    }
  }

  function logEvent(event) {
    state.log.push({
      event: event,
      wave: state.wave,
      hp: player ? Math.round(player.hp) : 0,
      points: state.points,
      score: state.score,
      t: Math.round(state.time * 10) / 10
    });
    if (state.log.length > 200) state.log.shift();
  }

  /* ---------- collision ---------- */
  function addSolid(s) {
    s.stamp = 0;
    solids.push(s);
  }

  function solidHitsCircle(s, x, y, r) {
    if (s.circle) {
      var dx = x - s.cx;
      var dy = y - s.cy;
      var rr = r + s.r;
      return dx * dx + dy * dy < rr * rr;
    }
    var nx = Math.max(s.x, Math.min(x, s.x + s.w));
    var ny = Math.max(s.y, Math.min(y, s.y + s.h));
    var ex = x - nx;
    var ey = y - ny;
    return ex * ex + ey * ey < r * r;
  }

  function solidHitsPoint(s, x, y, margin) {
    if (s.circle) {
      var dx = x - s.cx;
      var dy = y - s.cy;
      var rr = s.r + margin;
      return dx * dx + dy * dy < rr * rr;
    }
    return x >= s.x - margin && x <= s.x + s.w + margin &&
      y >= s.y - margin && y <= s.y + s.h + margin;
  }

  function rebuildGrid() {
    gridCols = Math.ceil(WORLD_W / GRID);
    gridRows = Math.ceil(WORLD_H / GRID);
    grid = new Array(gridCols * gridRows);
    for (var i = 0; i < grid.length; i++) grid[i] = [];
    for (var s = 0; s < solids.length; s++) {
      var solid = solids[s];
      var x0 = Math.floor(solid.x / GRID);
      var y0 = Math.floor(solid.y / GRID);
      var x1 = Math.floor((solid.x + solid.w) / GRID);
      var y1 = Math.floor((solid.y + solid.h) / GRID);
      for (var cy = y0; cy <= y1; cy++) {
        for (var cx = x0; cx <= x1; cx++) {
          if (cx >= 0 && cy >= 0 && cx < gridCols && cy < gridRows) {
            grid[cy * gridCols + cx].push(solid);
          }
        }
      }
    }
    gridReady = true;
  }

  function forEachNear(x, y, rad, fn) {
    stamp++;
    if (stamp > 1e9) {
      stamp = 1;
      for (var i = 0; i < solids.length; i++) solids[i].stamp = 0;
    }
    var x0 = Math.floor((x - rad) / GRID);
    var x1 = Math.floor((x + rad) / GRID);
    var y0 = Math.floor((y - rad) / GRID);
    var y1 = Math.floor((y + rad) / GRID);
    for (var cy = y0; cy <= y1; cy++) {
      if (cy < 0 || cy >= gridRows) continue;
      for (var cx = x0; cx <= x1; cx++) {
        if (cx < 0 || cx >= gridCols) continue;
        var list = grid[cy * gridCols + cx];
        for (var i = 0; i < list.length; i++) {
          var s = list[i];
          if (s.stamp === stamp) continue;
          s.stamp = stamp;
          fn(s);
        }
      }
    }
  }

  function pointBlocked(x, y, margin) {
    if (!gridReady) {
      for (var i = 0; i < solids.length; i++) {
        if (solidHitsPoint(solids[i], x, y, margin)) return true;
      }
      return false;
    }
    var hit = false;
    forEachNear(x, y, margin + 24, function (s) {
      if (!hit && solidHitsPoint(s, x, y, margin)) hit = true;
    });
    return hit;
  }

  function circleHits(x, y, r) {
    if (!gridReady) {
      for (var i = 0; i < solids.length; i++) {
        if (solidHitsCircle(solids[i], x, y, r)) return true;
      }
      return false;
    }
    var hit = false;
    forEachNear(x, y, r + 24, function (s) {
      if (!hit && solidHitsCircle(s, x, y, r)) hit = true;
    });
    return hit;
  }

  function moveCircle(ent, dx, dy) {
    if (dx) {
      ent.x += dx;
      if (circleHits(ent.x, ent.y, ent.r)) ent.x -= dx;
    }
    if (dy) {
      ent.y += dy;
      if (circleHits(ent.x, ent.y, ent.r)) ent.y -= dy;
    }
    ent.x = clamp(ent.x, ent.r, WORLD_W - ent.r);
    ent.y = clamp(ent.y, ent.r, WORLD_H - ent.r);
  }

  function hasLOS(x1, y1, x2, y2, margin) {
    var d = Math.hypot(x2 - x1, y2 - y1);
    var steps = Math.max(1, Math.ceil(d / 10));
    for (var i = 1; i < steps; i++) {
      var t = i / steps;
      if (pointBlocked(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, margin)) return false;
    }
    return true;
  }

  function onRoad(x, y) {
    if (y >= ROAD_Y && y <= ROAD_Y + ROAD_H) return true;
    if (x >= ROAD_X && x <= ROAD_X + ROAD_W) return true;
    return false;
  }

  /* ---------- map ---------- */
  function doorGeom(b, side) {
    var cx = b.x + b.w / 2;
    var width = b.doorW;
    if (side === 'n') {
      return {
        inside: { x: cx, y: b.y + b.wall + 14 },
        outside: { x: cx, y: b.y - 16 },
        gap0: cx - width / 2,
        gap1: cx + width / 2
      };
    }
    return {
      inside: { x: cx, y: b.y + b.h - b.wall - 14 },
      outside: { x: cx, y: b.y + b.h + 16 },
      gap0: cx - width / 2,
      gap1: cx + width / 2
    };
  }

  function addHWall(x, y, w, h, gap0, gap1) {
    var rects = [];
    if (gap0 > x + 1) rects.push({ x: x, y: y, w: gap0 - x, h: h });
    if (x + w > gap1 + 1) rects.push({ x: gap1, y: y, w: x + w - gap1, h: h });
    return rects;
  }

  function buildMap() {
    solids = [];
    gridReady = false;
    buildings = [
      {
        kind: 'house', name: 'Miller Farmhouse',
        x: 228, y: 202, w: 214, h: 106, wall: 14, doorW: 68,
        floor: '#d7b483', wallColor: '#f0d7a8', trim: '#a24b3a',
        props: [
          { x: 12, y: 18, w: 40, h: 26, color: '#7a4e2d' },
          { x: 150, y: 40, w: 34, h: 28, color: '#6b3e28' }
        ]
      },
      {
        kind: 'market', name: 'Crossroads Market',
        x: 638, y: 200, w: 214, h: 108, wall: 14, doorW: 68,
        floor: '#e4d2b0', wallColor: '#d7ebf7', trim: '#2c648f',
        props: [
          { x: 10, y: 16, w: 30, h: 58, color: '#5e7384' },
          { x: 156, y: 18, w: 34, h: 22, color: '#8a6844' }
        ]
      },
      {
        kind: 'chapel', name: 'Little Chapel',
        x: 230, y: 454, w: 200, h: 104, wall: 14, doorW: 68,
        floor: '#f3ecdc', wallColor: '#f7f4ee', trim: '#6d52a8',
        props: [
          { x: 12, y: 16, w: 26, h: 54, color: '#7d6244' },
          { x: 140, y: 16, w: 26, h: 54, color: '#7d6244' }
        ]
      },
      {
        kind: 'barn', name: 'Red Barn',
        x: 636, y: 450, w: 220, h: 110, wall: 14, doorW: 74,
        floor: '#d7b56a', wallColor: '#b64038', trim: '#6e241c',
        props: [
          { x: 12, y: 14, w: 34, h: 32, color: '#e2c15a' },
          { x: 150, y: 46, w: 36, h: 30, color: '#e2c15a' }
        ]
      }
    ];

    for (var i = 0; i < buildings.length; i++) {
      var b = buildings[i];
      var t = b.wall;
      var dn = doorGeom(b, 'n');
      var ds = doorGeom(b, 's');
      b.wallRects = []
        .concat(addHWall(b.x, b.y, b.w, t, dn.gap0, dn.gap1))
        .concat(addHWall(b.x, b.y + b.h - t, b.w, t, ds.gap0, ds.gap1))
        .concat([{ x: b.x, y: b.y + t, w: t, h: b.h - 2 * t }])
        .concat([{ x: b.x + b.w - t, y: b.y + t, w: t, h: b.h - 2 * t }]);
      for (var w = 0; w < b.wallRects.length; w++) addSolid(b.wallRects[w]);
      b.propsDraw = [];
      for (var p = 0; p < b.props.length; p++) {
        var prop = b.props[p];
        var worldProp = {
          x: b.x + t + prop.x,
          y: b.y + t + prop.y,
          w: prop.w,
          h: prop.h,
          color: prop.color
        };
        b.propsDraw.push(worldProp);
        addSolid(worldProp);
      }
      b.windows = [
        { x: b.x + 3, y: b.y + 28, w: t - 5, h: 14 },
        { x: b.x + 3, y: b.y + b.h - 42, w: t - 5, h: 14 },
        { x: b.x + b.w - t + 2, y: b.y + 30, w: t - 5, h: 14 },
        { x: b.x + b.w - t + 2, y: b.y + b.h - 44, w: t - 5, h: 14 }
      ];
      b.mats = [
        { x: dn.inside.x - 16, y: dn.inside.y - 4, w: 32, h: 6 },
        { x: ds.inside.x - 16, y: ds.inside.y - 2, w: 32, h: 6 }
      ];
      if (b.kind === 'house') decor.chimneys.push({ x: b.x + 36, y: b.y - 4 });
    }

    function placeRect(list, item) {
      if (!rectOpen(item.x, item.y, item.w, item.h)) {
        state.dropped.push(item.label || 'rect');
        return;
      }
      list.push(item);
      addSolid({ x: item.x, y: item.y, w: item.w, h: item.h });
    }

    function forceCar(item) {
      decor.cars.push(item);
      addSolid({ x: item.x, y: item.y, w: item.w, h: item.h });
    }

    placeRect(decor.cars, { label: 'car-edge-w', x: 48, y: 292, w: 74, h: 30, color: '#8d5aa8', orient: 'h' });
    placeRect(decor.cars, { label: 'car-edge-e', x: 930, y: 436, w: 78, h: 30, color: '#d0d0d4', orient: 'h' });
    forceCar({ x: 400, y: 348, w: 62, h: 22, color: '#d04a42', orient: 'h' });
    forceCar({ x: 824, y: 392, w: 70, h: 22, color: '#3a6fbe', orient: 'h' });
    forceCar({ x: 514, y: 214, w: 22, h: 72, color: '#e0a23a', orient: 'v' });
    forceCar({ x: 544, y: 492, w: 22, h: 64, color: '#3e9a55', orient: 'v' });
    placeRect(decor.fences, { label: 'fence-w', x: 36, y: 180, w: 12, h: 78 });
    placeRect(decor.fences, { label: 'fence-e', x: 1024, y: 500, w: 12, h: 90 });
    placeRect(decor.fences, { label: 'fence-n', x: 360, y: 48, w: 90, h: 10 });
    placeRect(decor.hedges, { label: 'hedge-a', x: 70, y: 500, w: 70, h: 22 });
    placeRect(decor.hedges, { label: 'hedge-b', x: 960, y: 150, w: 64, h: 20 });
    placeRect(decor.wells, { label: 'well', x: 456, y: 286, w: 26, h: 26 });

    var treeSpots = [
      [120, 120], [300, 80], [470, 70], [760, 90], [960, 150],
      [90, 280], [990, 300],
      [100, 520], [990, 500],
      [220, 680], [860, 690]
    ];
    for (var ti = 0; ti < treeSpots.length; ti++) {
      var tx = treeSpots[ti][0];
      var ty = treeSpots[ti][1];
      var tr = 12;
      if (!goodTree(tx, ty, tr)) {
        state.dropped.push('tree-' + tx + '-' + ty);
        continue;
      }
      var tree = { x: tx, y: ty, r: tr };
      decor.trees.push(tree);
      addSolid({ circle: true, cx: tx, cy: ty, r: tr, x: tx - tr, y: ty - tr, w: tr * 2, h: tr * 2 });
    }

    decor.signs.push({ x: 150, y: 300, text: 'MAIN ST' });
    decor.signs.push({ x: 400, y: 78, text: 'MILL RD' });

    rebuildGrid();
    buildNav();
    paintMap();
    state.mapReport = validateMap();
  }

  function rectOpen(x, y, w, h) {
    if (x < 8 || y < 8 || x + w > WORLD_W - 8 || y + h > WORLD_H - 8) return false;
    if (rectHit(x, y, w, h, 0, ROAD_Y, WORLD_W, ROAD_H)) return false;
    if (rectHit(x, y, w, h, ROAD_X, 0, ROAD_W, WORLD_H)) return false;
    for (var i = 0; i < buildings.length; i++) {
      var b = buildings[i];
      if (rectHit(x, y, w, h, b.x - 8, b.y - 10, b.w + 16, b.h + 20)) return false;
    }
    var pts = [[x, y], [x + w, y], [x, y + h], [x + w, y + h], [x + w / 2, y + h / 2]];
    for (var p = 0; p < pts.length; p++) {
      if (pointBlocked(pts[p][0], pts[p][1], 1)) return false;
    }
    return true;
  }

  function goodTree(x, y, r) {
    if (x - r < 8 || y - r < 8 || x + r > WORLD_W - 8 || y + r > WORLD_H - 8) return false;
    if (onRoad(x, y) || onRoad(x - r, y) || onRoad(x + r, y) || onRoad(x, y - r) || onRoad(x, y + r)) return false;
    if (circleHits(x, y, r + 2)) return false;
    if (dist(x, y, PLAYER_X, PLAYER_Y) < 100) return false;
    for (var i = 0; i < buildings.length; i++) {
      var b = buildings[i];
      if (circleHitsBuildingPad(x, y, r, b)) return false;
      var dn = doorGeom(b, 'n');
      var ds = doorGeom(b, 's');
      if (dist(x, y, dn.outside.x, dn.outside.y) < r + 30) return false;
      if (dist(x, y, ds.outside.x, ds.outside.y) < r + 30) return false;
      if (dist(x, y, dn.inside.x, dn.inside.y) < r + 18) return false;
      if (dist(x, y, ds.inside.x, ds.inside.y) < r + 18) return false;
    }
    return true;
  }

  function circleHitsBuildingPad(x, y, r, b) {
    var nx = Math.max(b.x - 10, Math.min(x, b.x + b.w + 10));
    var ny = Math.max(b.y - 12, Math.min(y, b.y + b.h + 12));
    return dist(x, y, nx, ny) < r;
  }

  function buildNav() {
    navNodes = [];
    for (var i = 0; i < buildings.length; i++) {
      var b = buildings[i];
      var dn = doorGeom(b, 'n');
      var ds = doorGeom(b, 's');
      navNodes.push(dn.inside, dn.outside, ds.inside, ds.outside);
    }
    var extras = [
      [PLAYER_X, PLAYER_Y],
      [160, PLAYER_Y], [920, PLAYER_Y], [300, PLAYER_Y], [780, PLAYER_Y],
      [PLAYER_X, 100], [PLAYER_X, 250], [PLAYER_X, 520], [PLAYER_X, 660],
      [80, 120], [1000, 120], [80, 640], [1000, 640]
    ];
    for (var e = 0; e < extras.length; e++) {
      if (!pointBlocked(extras[e][0], extras[e][1], 6)) {
        navNodes.push({ x: extras[e][0], y: extras[e][1] });
      }
    }
    var n = navNodes.length;
    navEdges = new Array(n);
    for (var a = 0; a < n; a++) navEdges[a] = [];
    for (var a2 = 0; a2 < n; a2++) {
      for (var b2 = a2 + 1; b2 < n; b2++) {
        if (hasLOS(navNodes[a2].x, navNodes[a2].y, navNodes[b2].x, navNodes[b2].y, 3)) {
          navEdges[a2].push(b2);
          navEdges[b2].push(a2);
        }
      }
    }
  }

  function validateMap() {
    var step = 6;
    var margin = 8;
    var cols = Math.ceil(WORLD_W / step);
    var rows = Math.ceil(WORLD_H / step);
    var blocked = new Uint8Array(cols * rows);
    for (var y = 0; y < rows; y++) {
      for (var x = 0; x < cols; x++) {
        if (pointBlocked(x * step + step / 2, y * step + step / 2, margin)) blocked[y * cols + x] = 1;
      }
    }
    function indexAt(px, py) {
      var x = Math.floor(px / step);
      var y = Math.floor(py / step);
      if (x < 0 || y < 0 || x >= cols || y >= rows) return -1;
      return y * cols + x;
    }
    function reachable(ax, ay, bx, by) {
      var s = indexAt(ax, ay);
      var g = indexAt(bx, by);
      if (s < 0 || g < 0 || blocked[s] || blocked[g]) return false;
      var seen = new Uint8Array(blocked.length);
      var q = [s];
      seen[s] = 1;
      for (var qi = 0; qi < q.length; qi++) {
        var cur = q[qi];
        if (cur === g) return true;
        var cx = cur % cols;
        var cy = (cur / cols) | 0;
        var nbs = [];
        if (cx > 0) nbs.push(cur - 1);
        if (cx < cols - 1) nbs.push(cur + 1);
        if (cy > 0) nbs.push(cur - cols);
        if (cy < rows - 1) nbs.push(cur + cols);
        for (var k = 0; k < nbs.length; k++) {
          var nb = nbs[k];
          if (seen[nb] || blocked[nb]) continue;
          seen[nb] = 1;
          q.push(nb);
        }
      }
      return false;
    }
    var checks = [];
    checks.push(['spawn open', !pointBlocked(PLAYER_X, PLAYER_Y, 10)]);
    for (var i = 0; i < buildings.length; i++) {
      var b = buildings[i];
      var inn = doorGeom(b, 'n').inside;
      var ins = doorGeom(b, 's').inside;
      var outn = doorGeom(b, 'n').outside;
      var outs = doorGeom(b, 's').outside;
      checks.push([b.name + ' front to back', reachable(inn.x, inn.y, ins.x, ins.y)]);
      checks.push([b.name + ' front door', !pointBlocked(outn.x, outn.y, 8) && reachable(PLAYER_X, PLAYER_Y, outn.x, outn.y)]);
      checks.push([b.name + ' back door', !pointBlocked(outs.x, outs.y, 8) && reachable(PLAYER_X, PLAYER_Y, outs.x, outs.y)]);
      checks.push([b.name + ' can enter', reachable(PLAYER_X, PLAYER_Y, inn.x, inn.y)]);
    }
    checks.push(['west road to east road', reachable(80, PLAYER_Y, 1000, PLAYER_Y)]);
    checks.push(['north road to south road', reachable(PLAYER_X, 80, PLAYER_X, 680)]);
    var lines = checks.map(function (c) { return (c[1] ? 'OK ' : 'FAIL ') + c[0]; });
    return { ok: checks.every(function (c) { return c[1]; }), lines: lines, dropped: state.dropped.slice() };
  }

  function paintMap() {
    mapCanvas = document.createElement('canvas');
    mapCanvas.width = WORLD_W;
    mapCanvas.height = WORLD_H;
    mapCtx = mapCanvas.getContext('2d');
    var g = mapCtx;
    g.imageSmoothingEnabled = false;
    for (var y = 0; y < WORLD_H; y += 16) {
      for (var x = 0; x < WORLD_W; x += 16) {
        var h = hash2(x, y);
        var shade = h & 3;
        g.fillStyle = shade === 0 ? '#2a7a40' : shade === 1 ? '#248038' : shade === 2 ? '#319448' : '#277a3c';
        g.fillRect(x, y, 16, 16);
        if ((h % 6) === 0) {
          g.fillStyle = '#49b15f';
          g.fillRect(x + (h % 12), y + ((h >>> 3) % 12), 2, 3);
        }
        if ((h % 31) === 0) {
          g.fillStyle = (h & 16) ? '#f2d15c' : '#e58ab4';
          g.fillRect(x + 6, y + 6, 2, 2);
        }
      }
    }
    for (var bi = 0; bi < buildings.length; bi++) {
      var b = buildings[bi];
      g.fillStyle = '#267a3c';
      g.fillRect(b.x - 18, b.y - 16, b.w + 36, b.h + 32);
    }
    g.fillStyle = '#5c5a64';
    g.fillRect(0, ROAD_Y, WORLD_W, ROAD_H);
    g.fillRect(ROAD_X, 0, ROAD_W, WORLD_H);
    g.fillStyle = '#3c3b44';
    g.fillRect(0, ROAD_Y, WORLD_W, 3);
    g.fillRect(0, ROAD_Y + ROAD_H - 3, WORLD_W, 3);
    g.fillRect(ROAD_X, 0, 3, WORLD_H);
    g.fillRect(ROAD_X + ROAD_W - 3, 0, 3, WORLD_H);
    g.fillStyle = '#b7b1a4';
    g.fillRect(0, ROAD_Y - 8, WORLD_W, 8);
    g.fillRect(0, ROAD_Y + ROAD_H, WORLD_W, 8);
    g.fillRect(ROAD_X - 8, 0, 8, WORLD_H);
    g.fillRect(ROAD_X + ROAD_W, 0, 8, WORLD_H);
    g.fillStyle = '#f0d56b';
    for (var dx = 0; dx < WORLD_W; dx += 22) {
      if (dx > ROAD_X - 16 && dx < ROAD_X + ROAD_W + 4) continue;
      g.fillRect(dx, ROAD_Y + ROAD_H / 2 - 2, 12, 3);
    }
    for (var dy = 0; dy < WORLD_H; dy += 22) {
      if (dy > ROAD_Y - 16 && dy < ROAD_Y + ROAD_H + 4) continue;
      g.fillRect(ROAD_X + ROAD_W / 2 - 1, dy, 3, 12);
    }
    g.fillStyle = '#ece7dc';
    for (var stripe = 0; stripe < 5; stripe++) {
      g.fillRect(ROAD_X - 16, ROAD_Y + 8 + stripe * 14, 8, 8);
      g.fillRect(ROAD_X + ROAD_W + 8, ROAD_Y + 8 + stripe * 14, 8, 8);
      g.fillRect(ROAD_X + 8 + stripe * 14, ROAD_Y - 16, 8, 8);
      g.fillRect(ROAD_X + 8 + stripe * 14, ROAD_Y + ROAD_H + 8, 8, 8);
    }
    for (var b2 = 0; b2 < buildings.length; b2++) drawBuilding(g, buildings[b2]);
    for (var c = 0; c < decor.cars.length; c++) drawCar(g, decor.cars[c]);
    for (var f = 0; f < decor.fences.length; f++) drawFence(g, decor.fences[f]);
    for (var hd = 0; hd < decor.hedges.length; hd++) drawHedge(g, decor.hedges[hd]);
    for (var well = 0; well < decor.wells.length; well++) drawWell(g, decor.wells[well]);
    for (var tree = 0; tree < decor.trees.length; tree++) drawTree(g, decor.trees[tree]);
    for (var sign = 0; sign < decor.signs.length; sign++) drawSign(g, decor.signs[sign]);
  }

  function drawBuilding(g, b) {
    g.fillStyle = b.floor;
    g.fillRect(b.x + b.wall, b.y + b.wall, b.w - b.wall * 2, b.h - b.wall * 2);
    g.fillStyle = 'rgba(80, 50, 20, 0.13)';
    for (var y = b.y + b.wall; y < b.y + b.h - b.wall; y += 8) {
      g.fillRect(b.x + b.wall, y, b.w - b.wall * 2, 1);
    }
    for (var p = 0; p < b.propsDraw.length; p++) {
      var prop = b.propsDraw[p];
      g.fillStyle = prop.color;
      g.fillRect(prop.x, prop.y, prop.w, prop.h);
      g.fillStyle = 'rgba(255,255,255,0.18)';
      g.fillRect(prop.x, prop.y, prop.w, 2);
    }
    g.fillStyle = b.wallColor;
    for (var w = 0; w < b.wallRects.length; w++) {
      var rect = b.wallRects[w];
      g.fillRect(rect.x, rect.y, rect.w, rect.h);
    }
    g.fillStyle = b.trim;
    g.fillRect(b.x, b.y, 4, b.h);
    g.fillRect(b.x + b.w - 4, b.y, 4, b.h);
    drawTrimWithDoor(g, b, 'n');
    drawTrimWithDoor(g, b, 's');
    drawDoor(g, b, 'n');
    drawDoor(g, b, 's');
    for (var win = 0; win < b.windows.length; win++) {
      var windowRect = b.windows[win];
      g.fillStyle = '#f6e27a';
      g.fillRect(windowRect.x, windowRect.y, windowRect.w, windowRect.h);
      g.fillStyle = 'rgba(255,255,255,0.45)';
      g.fillRect(windowRect.x, windowRect.y, 2, windowRect.h);
    }
    g.fillStyle = '#6b4630';
    for (var m = 0; m < b.mats.length; m++) {
      g.fillRect(b.mats[m].x, b.mats[m].y, b.mats[m].w, b.mats[m].h);
    }
    if (b.kind === 'chapel') {
      g.fillStyle = '#6d52a8';
      g.fillRect(b.x + b.w / 2 - 2, b.y - 24, 4, 12);
      g.fillRect(b.x + b.w / 2 - 7, b.y - 20, 14, 3);
    }
    if (b.kind === 'market') {
      var cx = b.x + b.w / 2;
      for (var stripe = 0; stripe < 6; stripe++) {
        g.fillStyle = stripe % 2 ? '#e25b4a' : '#f7f7f7';
        g.fillRect(cx - 36 + stripe * 12, b.y + b.h + 6, 12, 5);
      }
    }
    if (b.kind === 'barn') {
      g.fillStyle = '#f4efe4';
      g.fillRect(b.x + 6, b.y + 20, 3, b.h - 40);
      g.fillRect(b.x + b.w - 9, b.y + 20, 3, b.h - 40);
    }
    if (b.kind === 'house') {
      g.fillStyle = '#8d4634';
      g.fillRect(b.x + 28, b.y - 10, 12, 12);
      g.fillStyle = '#5c331f';
      g.fillRect(b.x + 30, b.y - 14, 8, 4);
    }
  }

  function drawTrimWithDoor(g, b, side) {
    var geom = doorGeom(b, side);
    var y = side === 'n' ? b.y : b.y + b.h - 4;
    if (geom.gap0 > b.x) g.fillRect(b.x, y, geom.gap0 - b.x, 4);
    if (b.x + b.w > geom.gap1) g.fillRect(geom.gap1, y, b.x + b.w - geom.gap1, 4);
  }

  function drawDoor(g, b, side) {
    var geom = doorGeom(b, side);
    var x = geom.gap0;
    var w = b.doorW;
    var y = side === 'n' ? b.y : b.y + b.h - b.wall;
    g.fillStyle = '#211910';
    g.fillRect(x + 2, y, w - 4, b.wall);
    g.fillStyle = b.floor;
    g.fillRect(x + 5, y + 3, w - 10, b.wall - 5);
    g.fillStyle = '#5c3a22';
    g.fillRect(x, y, 3, b.wall);
    g.fillRect(x + w - 3, y, 3, b.wall);
    g.fillStyle = '#e7c27a';
    if (side === 'n') g.fillRect(x + 6, b.y - 4, w - 12, 3);
    else g.fillRect(x + 6, b.y + b.h + 1, w - 12, 3);
  }

  function drawCar(g, c) {
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.fillRect(c.x + 2, c.y + c.h - 2, c.w, 4);
    g.fillStyle = c.color;
    g.fillRect(c.x, c.y, c.w, c.h);
    g.fillStyle = '#d7f3ff';
    if (c.orient === 'v') g.fillRect(c.x + 4, c.y + 10, c.w - 8, c.h * 0.35);
    else g.fillRect(c.x + 10, c.y + 4, c.w * 0.4, c.h - 8);
    g.fillStyle = '#1c1c1c';
    if (c.orient === 'v') {
      g.fillRect(c.x - 2, c.y + 6, 3, 8);
      g.fillRect(c.x + c.w - 1, c.y + 6, 3, 8);
      g.fillRect(c.x - 2, c.y + c.h - 14, 3, 8);
      g.fillRect(c.x + c.w - 1, c.y + c.h - 14, 3, 8);
    } else {
      g.fillRect(c.x + 6, c.y + c.h - 3, 10, 4);
      g.fillRect(c.x + c.w - 16, c.y + c.h - 3, 10, 4);
    }
  }

  function drawFence(g, f) {
    g.fillStyle = '#a67c52';
    if (f.w >= f.h) {
      g.fillRect(f.x, f.y, f.w, 3);
      g.fillStyle = '#6b4428';
      for (var x = f.x; x < f.x + f.w; x += 8) g.fillRect(x, f.y - 2, 3, f.h + 4);
    } else {
      g.fillRect(f.x, f.y, 3, f.h);
      g.fillStyle = '#6b4428';
      for (var y = f.y; y < f.y + f.h; y += 8) g.fillRect(f.x - 2, y, f.w + 4, 3);
    }
  }

  function drawHedge(g, h) {
    g.fillStyle = '#1c6b32';
    g.fillRect(h.x, h.y, h.w, h.h);
    g.fillStyle = '#3ea85a';
    g.fillRect(h.x + 3, h.y + 2, h.w - 8, 4);
    g.fillStyle = '#144e24';
    g.fillRect(h.x + 2, h.y + h.h - 4, h.w - 4, 3);
  }

  function drawWell(g, well) {
    g.fillStyle = '#8d8a82';
    g.fillRect(well.x, well.y, well.w, well.h);
    g.fillStyle = '#3aa0c8';
    g.fillRect(well.x + 5, well.y + 5, well.w - 10, well.h - 10);
    g.fillStyle = '#e7eef2';
    g.fillRect(well.x + 8, well.y + 8, 6, 3);
  }

  function fillBlob(g, x, y, r, color) {
    g.fillStyle = color;
    for (var dy = -r; dy <= r; dy += 2) {
      var span = Math.floor(Math.sqrt(Math.max(0, r * r - dy * dy)));
      g.fillRect(x - span, y + dy, span * 2 || 2, 2);
    }
  }

  function drawTree(g, tree) {
    g.fillStyle = '#6b4428';
    g.fillRect(tree.x - 2, tree.y - 2, 5, 14);
    fillBlob(g, tree.x, tree.y - 8, tree.r + 7, '#1d6e34');
    fillBlob(g, tree.x - 2, tree.y - 12, Math.floor((tree.r + 6) * 0.55), '#3aaa52');
  }

  function drawSign(g, sign) {
    g.fillStyle = '#6b4428';
    g.fillRect(sign.x + 18, sign.y + 12, 4, 18);
    g.fillStyle = '#efd7a4';
    g.fillRect(sign.x, sign.y, 46, 14);
    g.fillStyle = '#6b3a22';
    g.fillRect(sign.x, sign.y, 46, 2);
    drawGlyphText(g, sign.text, sign.x + 3, sign.y + 4, '#5a3a22', 1);
  }

  /* ---------- entities ---------- */
  function lateScale(hp, wave, steep) {
    if (wave <= 20) return hp;
    return Math.round(hp * (1 + (wave - 20) * steep));
  }

  function makeZombie(type, x, y, wave) {
    var n = Math.max(1, Math.round(wave / 5));
    var late = wave > 20;
    var hp, speed, dmg, r, points, accent, spitRate, slamDmg;
    if (type === 'walker') {
      hp = lateScale(Math.round(20 + (wave - 1) * 4), wave, 0.075);
      speed = Math.min(late ? 98 : 72, 36 + wave * 1.45);
      dmg = 8 + Math.floor((wave - 1) / 2);
      r = 9; points = 8 + wave; accent = '#6fbf57';
    } else if (type === 'runner') {
      hp = lateScale(Math.round(14 + (wave - 1) * 2.6), wave, 0.075);
      speed = Math.min(late ? 170 : 148, 82 + wave * 2.3);
      dmg = 7 + Math.floor((wave - 1) / 3);
      r = 8; points = 14 + wave; accent = '#b6e36a';
    } else if (type === 'brute') {
      hp = lateScale(Math.round(96 + (wave - 1) * 14), wave, 0.09);
      speed = Math.min(late ? 66 : 50, 26 + wave * 0.55);
      dmg = 12 + Math.floor(wave / 3);
      r = 13; points = 28 + wave * 2; accent = '#3f6a34';
    } else if (type === 'spitter') {
      hp = lateScale(Math.round(30 + (wave - 1) * 4.2), wave, 0.075);
      speed = Math.min(late ? 82 : 64, 32 + wave * 0.7);
      dmg = 7 + Math.floor(wave / 4);
      r = 9; points = 20 + wave; accent = '#8d74d6';
      spitRate = Math.max(1.15, 2.55 - wave * 0.035);
    } else if (type === 'mini') {
      hp = lateScale(Math.round(190 + Math.max(0, wave - 11) * 38), wave, 0.09);
      speed = Math.min(late ? 74 : 54, 30 + wave * 0.45);
      dmg = 13 + Math.floor(wave / 2);
      r = 14; points = 70 + wave * 2; accent = '#4e7a3a';
      slamDmg = 10 + Math.floor(wave / 2);
    } else {
      hp = lateScale(Math.round(210 * n + 70 * n * n), wave, 0.07);
      speed = Math.min(late ? 54 : 42, 22 + n * 2);
      dmg = 10 + n * 3;
      r = 17; points = 150 + n * 80; accent = '#2f5228';
      slamDmg = 6 + n * 3;
    }
    return {
      id: ++idSeq, type: type, x: x, y: y,
      hp: hp, maxHp: hp, speed: speed, dmg: dmg, r: r,
      points: points, accent: accent,
      spitRate: spitRate || 0, spitCd: 0.8 + Math.random(),
      windup: 0, slamCd: 1.6 + Math.random(), slamT: 0, slamDur: 1, slamR: 0,
      slamX: x, slamY: y, slamDmg: slamDmg || 0, elite: false,
      strafe: Math.random() < 0.5 ? 1 : -1,
      way: null, planT: Math.random() * 0.2, stuckT: 0,
      flash: 0, burn: 0, walk: Math.random() * 10,
      dead: false, see: false, moved: 1,
      name: type === 'boss' ? bossName(wave) : ''
    };
  }

  function markElite(z) {
    z.elite = true;
    z.hp = Math.round(z.hp * 2.5);
    z.maxHp = z.hp;
    z.dmg = Math.round(z.dmg * 1.4);
    z.speed = Math.min(z.type === 'runner' ? 170 : 100, z.speed * 1.1);
    z.points = Math.round(z.points * 2);
    z.accent = '#d6453d';
  }

  function offscreenAmount(x, y) {
    return Math.max(cam.x - x, x - (cam.x + VIEW_W), cam.y - y, y - (cam.y + VIEW_H));
  }

  function spawnPos() {
    var tries = [
      [28, PLAYER_Y], [WORLD_W - 28, PLAYER_Y], [PLAYER_X, 28], [PLAYER_X, WORLD_H - 28],
      [cam.x - 24, player.y], [cam.x + VIEW_W + 24, player.y],
      [player.x, cam.y - 24], [player.x, cam.y + VIEW_H + 24]
    ];
    for (var i = 0; i < 8; i++) {
      var edge = i % 4;
      if (edge === 0) tries.push([24, 40 + Math.random() * (WORLD_H - 80)]);
      else if (edge === 1) tries.push([WORLD_W - 24, 40 + Math.random() * (WORLD_H - 80)]);
      else if (edge === 2) tries.push([40 + Math.random() * (WORLD_W - 80), 24]);
      else tries.push([40 + Math.random() * (WORLD_W - 80), WORLD_H - 24]);
    }
    var best = null;
    var bestScore = -1e9;
    for (var t = 0; t < tries.length; t++) {
      var x = clamp(tries[t][0], 18, WORLD_W - 18);
      var y = clamp(tries[t][1], 18, WORLD_H - 18);
      if (pointBlocked(x, y, 12)) continue;
      var d = dist(x, y, player.x, player.y);
      if (d < 190) continue;
      var off = offscreenAmount(x, y);
      var score = d * 0.15 + (onRoad(x, y) ? 40 : 0);
      if (off > 8 && off < 140) score += 160;
      else if (off > 0) score += 40;
      if (score > bestScore) { bestScore = score; best = { x: x, y: y }; }
    }
    return best || { x: 36, y: PLAYER_Y };
  }

  function bossSpawn() {
    var options = [
      { x: player.x, y: player.y - 150 },
      { x: player.x, y: player.y + 150 },
      { x: player.x - 170, y: player.y },
      { x: player.x + 170, y: player.y }
    ];
    var best = null;
    var bestD = -1;
    for (var i = 0; i < options.length; i++) {
      var x = clamp(options[i].x, 40, WORLD_W - 40);
      var y = clamp(options[i].y, 40, WORLD_H - 40);
      if (Math.abs(y - PLAYER_Y) < 140) y = PLAYER_Y;
      else if (Math.abs(x - PLAYER_X) < 140) x = PLAYER_X;
      x = clamp(x, 40, WORLD_W - 40);
      y = clamp(y, 40, WORLD_H - 40);
      if (pointBlocked(x, y, 18)) continue;
      var d = dist(x, y, player.x, player.y);
      if (d < 140) continue;
      if (d > bestD) { bestD = d; best = { x: x, y: y }; }
    }
    return best || { x: PLAYER_X, y: 70 };
  }

  function spawnCrates() {
    state.crates = [];
    var count = state.wave < 7 ? 2 : 3;
    for (var i = 0; i < count; i++) {
      for (var t = 0; t < 40; t++) {
        var x = 36 + Math.random() * (WORLD_W - 72);
        var y = 36 + Math.random() * (WORLD_H - 72);
        if (pointBlocked(x, y, 12)) continue;
        if (dist(x, y, player.x, player.y) < 130) continue;
        var close = false;
        for (var c = 0; c < state.crates.length; c++) {
          if (dist(x, y, state.crates[c].x, state.crates[c].y) < 80) close = true;
        }
        if (close) continue;
        var roll = Math.random();
        var kind = roll > 0.88 ? 'upgrade' : roll > 0.55 ? 'ammo' : 'points';
        state.crates.push({ x: x, y: y, kind: kind, bob: Math.random() * 5 });
        break;
      }
    }
  }

  function grantCrate(crate) {
    if (crate.kind === 'upgrade') {
      var options = [];
      for (var i = 0; i < player.weapons.length; i++) {
        var w = player.weapons[i];
        if (!w.owned) continue;
        var tracks = tracksOf(WDEFS[w.idx]);
        for (var s = 0; s < tracks.length; s++) {
          if ((w.lvl[tracks[s].id] || 0) < MAX_UPGRADE) options.push({ w: w, stat: tracks[s].id });
        }
      }
      if (!options.length) {
        var fallback = 30 + state.wave * 4;
        addPoints(fallback);
        floatText(player.x, player.y - 18, '+' + fallback);
      } else {
        var pick = options[(Math.random() * options.length) | 0];
        var oldMag = statsOf(pick.w).mag;
        pick.w.lvl[pick.stat]++;
        if (pick.stat === 'mag') pick.w.magAmmo += statsOf(pick.w).mag - oldMag;
        if (pick.stat === 'reserve') pick.w.reserve += WDEFS[pick.w.idx].reserveUp || 0;
        var label = { dmg: 'DMG UP', rate: 'FASTER', mag: 'MAG UP', rel: 'RELOAD', blast: 'BLAST', reserve: 'AMMO' }[pick.stat] || 'UP';
        floatText(player.x, player.y - 18, label);
      }
    } else if (crate.kind === 'ammo') {
      var guns = player.weapons.filter(function (w) {
        return w.owned && WDEFS[w.idx].id !== 'pistol' && w.reserve < reserveCap(w);
      });
      if (!guns.length) {
        var pts = 24 + state.wave * 3;
        addPoints(pts);
        floatText(player.x, player.y - 18, '+' + pts);
      } else {
        var gun = guns[(Math.random() * guns.length) | 0];
        var def = WDEFS[gun.idx];
        var add = Math.min(def.pack, reserveCap(gun) - gun.reserve);
        gun.reserve += add;
        floatText(player.x, player.y - 18, 'AMMO');
      }
    } else {
      var amount = 18 + state.wave * 3 + ((Math.random() * 16) | 0);
      addPoints(amount);
      floatText(player.x, player.y - 18, '+' + amount);
    }
    SFX.pickup();
  }

  function floatText(x, y, text) {
    state.floats.push({ x: x, y: y, text: String(text), t: 0.75 });
  }

  function splat(x, y, color) {
    for (var i = 0; i < 12; i++) {
      var a = Math.random() * Math.PI * 2;
      var s = 30 + Math.random() * 90;
      state.particles.push({
        kind: 'splat', x: x, y: y,
        vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        life: 0.35 + Math.random() * 0.25, max: 0.6,
        color: color, g: 40
      });
    }
  }

  /* ---------- weapons ---------- */
  function equip(index) {
    if (!player.weapons[index] || !player.weapons[index].owned) return;
    if (player.equipped === index) return;
    player.equipped = index;
    renderHotbar();
    refreshHud();
  }

  function cycleWeapon(dir) {
    var i = player.equipped;
    var count = player.weapons.length;
    for (var n = 0; n < count; n++) {
      i = (i + dir + count) % count;
      if (player.weapons[i].owned) { equip(i); return; }
    }
  }

  function tickWeapons(dt) {
    for (var i = 0; i < player.weapons.length; i++) {
      var w = player.weapons[i];
      if (w.fireT > 0) w.fireT -= dt;
      if (w.reloadT > 0) {
        w.reloadT -= dt;
        if (w.reloadT <= 0) {
          w.reloadT = 0;
          var st = statsOf(w);
          var need = st.mag - w.magAmmo;
          if (need > 0) {
            if (w.reserve === Infinity) w.magAmmo = st.mag;
            else {
              var take = Math.min(need, w.reserve);
              w.reserve -= take;
              w.magAmmo += take;
            }
          }
        }
      }
    }
  }

  function startReload(w) {
    if (!w || w.reloadT > 0) return;
    var st = statsOf(w);
    if (w.magAmmo >= st.mag - 0.01) return;
    if (w.reserve !== Infinity && w.reserve <= 0) {
      pingEmpty();
      return;
    }
    w.reloadT = st.reload;
    SFX.reload();
  }

  function pingEmpty() {
    if (emptyT > 0) return;
    emptyT = 0.35;
    SFX.empty();
  }

  function tryFire() {
    var w = currentWeapon();
    if (!w || !w.owned) return;
    var want = mouseDown || keys.Space || pad.shoot;
    if (w.reloadT > 0) return;
    var st = statsOf(w);
    if (!want || w.fireT > 0) return;
    if (w.magAmmo <= 0) { startReload(w); return; }
    var gunId = WDEFS[w.idx].id;
    if (gunId === 'rocket') fireRocket(w, st);
    else fireBullets(w, st);
    w.magAmmo -= 1;
    w.fireT = gunId === 'rocket' ? 0 : 1 / st.rate;
    if (gunId === 'rocket' && w.magAmmo <= 0) startReload(w);
    SFX.shoot(gunId);
    var kick = gunId === 'rocket' ? 3.2 : gunId === 'shotgun' ? 1.7 : gunId === 'lmg' ? 0.9 : 0.55;
    state.shake = Math.min(7, state.shake + kick);
    player.flash = 0.045;
  }

  var lastDt = 0;

  function fireBullets(w, st) {
    var aim = player.aim;
    var n = st.pellets;
    for (var i = 0; i < n; i++) {
      var a;
      if (n === 1) a = aim + (Math.random() - 0.5) * st.spread;
      else a = aim + ((i / (n - 1)) - 0.5) * st.spread;
      state.bullets.push({
        x: player.x + Math.cos(aim) * 12,
        y: player.y + Math.sin(aim) * 10,
        vx: Math.cos(a) * st.speed,
        vy: Math.sin(a) * st.speed,
        dmg: st.dmg,
        life: st.range / st.speed,
        pierce: st.pierce,
        hit: [],
        r: WDEFS[w.idx].id === 'lmg' ? 3.5 : n > 1 ? 2.5 : 3,
        gun: WDEFS[w.idx].id,
        color: st.color
      });
    }
  }

  function fireRocket(w, st) {
    var aim = player.aim;
    state.rockets.push({
      x: player.x + Math.cos(aim) * 18,
      y: player.y + Math.sin(aim) * 16,
      vx: Math.cos(aim) * st.speed,
      vy: Math.sin(aim) * st.speed,
      dmg: st.dmg,
      blast: st.blast,
      life: st.range / st.speed,
      smoke: 0
    });
  }

  function explodeRocket(rocket) {
    var blast = rocket.blast || 46;
    for (var i = 0; i < state.zombies.length; i++) {
      var z = state.zombies[i];
      if (z.dead) continue;
      var d = dist(rocket.x, rocket.y, z.x, z.y);
      if (d > blast + z.r) continue;
      var edge = blast > 0 ? Math.min(1, d / blast) : 0;
      damageZombie(z, rocket.dmg * (1 - 0.35 * edge), rocket.x, rocket.y);
    }
    state.booms.push({ x: rocket.x, y: rocket.y, blast: blast, t: 0.42, max: 0.42 });
    for (var p = 0; p < 22; p++) {
      var a = Math.random() * Math.PI * 2;
      var sp = 40 + Math.random() * 160;
      state.particles.push({
        kind: 'boom', x: rocket.x, y: rocket.y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life: 0.28 + Math.random() * 0.25, max: 0.5,
        color: Math.random() < 0.5 ? '#ffb703' : '#ff5a1f'
      });
    }
    state.shake = Math.min(10, state.shake + 7);
    SFX.boom();
  }

  function updateRockets(dt) {
    for (var i = state.booms.length - 1; i >= 0; i--) {
      state.booms[i].t -= dt;
      if (state.booms[i].t <= 0) state.booms.splice(i, 1);
    }
    for (var r = state.rockets.length - 1; r >= 0; r--) {
      var rocket = state.rockets[r];
      rocket.smoke -= dt;
      if (rocket.smoke <= 0) {
        rocket.smoke = 0.03;
        state.particles.push({
          kind: 'smoke', x: rocket.x, y: rocket.y,
          vx: (Math.random() - 0.5) * 12, vy: (Math.random() - 0.5) * 12,
          life: 0.45, max: 0.45, color: '#c5c8cc'
        });
      }
      var speed = Math.hypot(rocket.vx, rocket.vy);
      var steps = Math.max(1, Math.ceil(speed * dt / 6));
      var sdt = dt / steps;
      var boom = false;
      for (var step = 0; step < steps && !boom; step++) {
        rocket.x += rocket.vx * sdt;
        rocket.y += rocket.vy * sdt;
        rocket.life -= sdt;
        if (rocket.x < 8 || rocket.y < 8 || rocket.x > WORLD_W - 8 || rocket.y > WORLD_H - 8 || pointBlocked(rocket.x, rocket.y, 0) || rocket.life <= 0) {
          boom = true;
          break;
        }
        for (var z = 0; z < state.zombies.length; z++) {
          var zombie = state.zombies[z];
          if (zombie.dead) continue;
          if (dist(rocket.x, rocket.y, zombie.x, zombie.y) <= zombie.r + 6) {
            boom = true;
            break;
          }
        }
      }
      if (boom) {
        explodeRocket(rocket);
        state.rockets.splice(r, 1);
      }
    }
  }

  function damageZombie(z, dmg, srcX, srcY) {
    if (!z || z.dead) return;
    z.hp -= dmg;
    z.flash = 0.08;
    if (dmg >= 1) {
      state.floats.push({ x: z.x + (Math.random() * 8 - 4), y: z.y - z.r - 8, text: String(Math.round(dmg)), t: 0.5 });
      SFX.hit();
    }
    if (srcX != null && z.type !== 'boss') {
      var dx = z.x - srcX;
      var dy = z.y - srcY;
      var d = Math.hypot(dx, dy) || 1;
      var knock = (z.type === 'brute' || z.type === 'mini') ? 2 : 7;
      moveCircle(z, dx / d * knock, dy / d * knock);
    }
    if (z.hp <= 0) killZombie(z);
  }

  function killZombie(z) {
    if (z.dead) return;
    z.dead = true;
    addPoints(z.points);
    state.kills++;
    splat(z.x, z.y, z.accent);
    SFX.dieZ();
    if (z.type === 'boss') {
      setBanner(z.name + ' is down', 'The road is quieter. For now.', 1.5);
      state.shake = Math.min(8, state.shake + 4);
    }
  }

  function hurt(amount) {
    if (state.mode !== 'play') return;
    if (state.god) return;
    if (player.iframe > 0) return;
    player.hp -= amount;
    player.iframe = 0.7;
    state.shake = Math.min(8, state.shake + 3.2);
    state.hurtFlash = 0.28;
    SFX.hurt();
    if (player.hp <= 0) {
      player.hp = 0;
      die();
    }
  }

  function die() {
    if (state.mode !== 'play') return;
    state.mode = 'over';
    player.hp = 0;
    SFX.down();
    save();
    var left = state.zombies.map(function (z) { return z.type + ':' + Math.round(z.hp); }).join(' ');
    logEvent('died ' + left + ' @' + Math.round(player.x) + ',' + Math.round(player.y));
    openGameOver();
  }

  /* ---------- zombie ai ---------- */
  function planZombie(z) {
    z.planT = 0.28 + Math.random() * 0.12;
    if (hasLOS(z.x, z.y, player.x, player.y, 3)) {
      z.see = true;
      z.way = null;
      return;
    }
    z.see = false;
    var n = navNodes.length;
    var distN = new Array(n);
    var prev = new Array(n);
    for (var i = 0; i < n; i++) { distN[i] = Infinity; prev[i] = -1; }
    for (var s = 0; s < n; s++) {
      if (hasLOS(z.x, z.y, navNodes[s].x, navNodes[s].y, 3)) {
        distN[s] = dist(z.x, z.y, navNodes[s].x, navNodes[s].y);
      }
    }
    var used = new Array(n);
    for (var iter = 0; iter < n; iter++) {
      var u = -1;
      var best = Infinity;
      for (var k = 0; k < n; k++) {
        if (!used[k] && distN[k] < best) { best = distN[k]; u = k; }
      }
      if (u < 0) break;
      used[u] = true;
      var edges = navEdges[u];
      for (var e = 0; e < edges.length; e++) {
        var v = edges[e];
        var w = dist(navNodes[u].x, navNodes[u].y, navNodes[v].x, navNodes[v].y);
        if (distN[u] + w < distN[v]) {
          distN[v] = distN[u] + w;
          prev[v] = u;
        }
      }
    }
    var bestI = -1;
    var bestC = Infinity;
    for (var j = 0; j < n; j++) {
      if (distN[j] === Infinity) continue;
      if (!hasLOS(navNodes[j].x, navNodes[j].y, player.x, player.y, 3)) continue;
      var c = distN[j] + dist(navNodes[j].x, navNodes[j].y, player.x, player.y);
      if (c < bestC) { bestC = c; bestI = j; }
    }
    if (bestI < 0) {
      var near = 0;
      var nd = Infinity;
      for (var q = 0; q < n; q++) {
        var dd = dist(z.x, z.y, navNodes[q].x, navNodes[q].y);
        if (dd < nd) { nd = dd; near = q; }
      }
      z.way = navNodes[near];
      return;
    }
    var chain = [bestI];
    var guard = 0;
    while (prev[chain[chain.length - 1]] !== -1 && guard++ < 30) {
      chain.push(prev[chain[chain.length - 1]]);
    }
    chain.reverse();
    z.way = navNodes[chain[0]];
  }

  function updateZombie(z, dt) {
    z.planT -= dt;
    if (z.planT <= 0) planZombie(z);
    if (z.way && dist(z.x, z.y, z.way.x, z.way.y) < 12) {
      z.way = null;
      z.planT = 0;
    }
    var tx = z.way ? z.way.x : player.x;
    var ty = z.way ? z.way.y : player.y;
    var dx = tx - z.x;
    var dy = ty - z.y;
    var d = Math.hypot(dx, dy) || 1;
    dx /= d; dy /= d;
    if (z.type === 'spitter' && z.see) {
      var pd0 = dist(z.x, z.y, player.x, player.y) || 1;
      var px = (player.x - z.x) / pd0;
      var py = (player.y - z.y) / pd0;
      if (pd0 < 100) { dx = -px; dy = -py; }
      else if (pd0 > 250) {
        dx = px * 0.55 - py * z.strafe;
        dy = py * 0.55 + px * z.strafe;
      } else {
        dx = -py * z.strafe;
        dy = px * z.strafe;
      }
      var m = Math.hypot(dx, dy) || 1;
      dx /= m; dy /= m;
    }
    var ox = z.x;
    var oy = z.y;
    moveCircle(z, dx * z.speed * dt, dy * z.speed * dt);
    z.moved = dist(ox, oy, z.x, z.y);
    z.walk += dt * (z.type === 'runner' ? 14 : 8);
    if (z.moved < 0.35) z.stuckT += dt;
    else z.stuckT = 0;
    if (z.stuckT > 0.7) {
      z.stuckT = 0;
      z.way = navNodes[(Math.random() * navNodes.length) | 0];
      z.planT = 0.6;
      z.strafe *= -1;
    }
    var pd = dist(z.x, z.y, player.x, player.y);
    if (pd < player.r + z.r + 0.5) {
      hurt(z.dmg);
      if (pd > 0.1) moveCircle(player, (player.x - z.x) / pd * 10, (player.y - z.y) / pd * 10);
    }
    if (z.type === 'spitter') {
      z.spitCd -= dt;
      if (z.windup > 0) {
        z.windup -= dt;
        if (z.windup <= 0) {
          z.windup = 0;
          if (z.see && pd < 360 && pd > 60) launchSpit(z);
          z.spitCd = z.spitRate;
        }
      } else if (z.see && z.spitCd <= 0 && pd < 340 && pd > 70) {
        z.windup = 0.38;
      }
    }
    if (z.type === 'boss' || z.type === 'mini') {
      z.slamCd -= dt;
      var reach = z.type === 'boss' ? 230 : 150;
      if (z.slamT <= 0 && z.slamCd <= 0 && pd < reach) {
        z.slamCd = z.type === 'boss' ? 4.8 : 6.2;
        z.slamDur = z.type === 'boss' ? 1.25 : 1.1;
        z.slamT = z.slamDur;
        z.slamR = z.type === 'boss' ? 58 : 40;
        z.slamX = player.x;
        z.slamY = player.y;
        SFX.warn();
      }
      if (z.slamT > 0) {
        z.slamT -= dt;
        if (z.slamT <= 0) {
          z.slamT = 0;
          if (dist(player.x, player.y, z.slamX, z.slamY) < z.slamR + player.r) hurt(z.slamDmg);
          state.shake = Math.min(8, state.shake + (z.type === 'boss' ? 4 : 2));
          splat(z.slamX, z.slamY, '#ff4d4d');
          SFX.slam();
        }
      }
    }
    if (z.flash > 0) z.flash -= dt;
    if (z.burn > 0) z.burn -= dt;
  }

  function launchSpit(z) {
    var d = dist(z.x, z.y, player.x, player.y) || 1;
    state.spits.push({
      x: z.x, y: z.y,
      vx: (player.x - z.x) / d * 130,
      vy: (player.y - z.y) / d * 130,
      r: 5,
      dmg: 6 + Math.floor(state.wave * 0.55),
      life: 3
    });
    SFX.spit();
  }

  function separateZombies() {
    var arr = state.zombies;
    for (var i = 0; i < arr.length; i++) {
      for (var j = i + 1; j < arr.length; j++) {
        var a = arr[i];
        var b = arr[j];
        var dx = b.x - a.x;
        var dy = b.y - a.y;
        var d = Math.hypot(dx, dy);
        var min = a.r + b.r - 1;
        if (d >= min) continue;
        if (d < 0.001) { dx = 1; dy = 0; d = 1; }
        var push = (min - d) * 0.5;
        var ux = dx / d;
        var uy = dy / d;
        var ax = a.x, ay = a.y, bx = b.x, by = b.y;
        a.x -= ux * push; a.y -= uy * push;
        b.x += ux * push; b.y += uy * push;
        if (circleHits(a.x, a.y, a.r)) { a.x = ax; a.y = ay; }
        if (circleHits(b.x, b.y, b.r)) { b.x = bx; b.y = by; }
      }
    }
  }

  /* ---------- sim bot (debug / balance only) ---------- */
  function botTarget() {
    var best = null;
    var bestScore = -1e9;
    for (var i = 0; i < state.zombies.length; i++) {
      var z = state.zombies[i];
      var d = dist(player.x, player.y, z.x, z.y);
      var s = 900 - d;
      if (z.hp < 25) s += 500;
      else if (z.hp < z.maxHp * 0.35) s += 180;
      if (z.type === 'spitter') s += 220;
      if (z.type === 'runner') s += 90;
      if (z.type === 'boss') s += 40;
      if (z.windup > 0) s += 80;
      if (d < 520 && !hasLOS(player.x, player.y, z.x, z.y, 2)) s -= 700;
      if (s > bestScore) { bestScore = s; best = z; }
    }
    return best;
  }

  function botChooseWeapon() {
    var near = 0;
    var nearest = 9999;
    for (var i = 0; i < state.zombies.length; i++) {
      var d = dist(player.x, player.y, state.zombies[i].x, state.zombies[i].y);
      if (d < nearest) nearest = d;
      if (d < 110) near++;
    }
    function usable(id) {
      for (var i = 0; i < player.weapons.length; i++) {
        var w = player.weapons[i];
        if (!w.owned || WDEFS[w.idx].id !== id) continue;
        var ammo = w.magAmmo + (w.reserve === Infinity ? 1 : w.reserve);
        if (ammo > 0) return i;
      }
      return -1;
    }
    var want = 0;
    if (usable('lmg') >= 0) want = usable('lmg');
    else if (usable('rifle') >= 0) want = usable('rifle');
    else if (usable('smg') >= 0) want = usable('smg');
    else if (nearest < 110 && usable('shotgun') >= 0) want = usable('shotgun');
    else want = 0;
    if (player.equipped !== want) equip(want);
  }

  function botPlay() {
    var target = botTarget();
    botChooseWeapon();
    if (target) {
      player.aim = Math.atan2(target.y - player.y, target.x - player.x);
      mouse.x = target.x;
      mouse.y = target.y;
    }
    var mx = 0;
    var my = 0;
    var spitThreat = null;
    for (var i = 0; i < state.spits.length; i++) {
      if (dist(player.x, player.y, state.spits[i].x, state.spits[i].y) < 52) spitThreat = state.spits[i];
    }
    var slam = null;
    for (var s = 0; s < state.zombies.length; s++) {
      var z = state.zombies[s];
      if (z.slamT > 0 && dist(player.x, player.y, z.slamX, z.slamY) < (z.slamR || 50) + 18) slam = z;
    }
    var danger = null;
    var dangerD = Infinity;
    for (var di = 0; di < state.zombies.length; di++) {
      var dz = state.zombies[di];
      var dd = dist(player.x, player.y, dz.x, dz.y);
      var limit = dz.type === 'boss' ? 150 : dz.type === 'brute' ? 120 : dz.type === 'runner' ? 100 : 78;
      if (dd < limit && dd < dangerD) { dangerD = dd; danger = dz; }
    }
    var td = target ? dist(player.x, player.y, target.x, target.y) : 999;
    var comfort = !target ? 100 : target.type === 'runner' ? 130 : target.type === 'spitter' ? 95 : target.type === 'boss' ? 160 : target.type === 'brute' ? 140 : 110;
    if (spitThreat) {
      var sd = dist(player.x, player.y, spitThreat.x, spitThreat.y) || 1;
      mx = (player.x - spitThreat.x) / sd;
      my = (player.y - spitThreat.y) / sd;
    } else if (slam) {
      var ld = dist(player.x, player.y, slam.slamX, slam.slamY) || 1;
      mx = (player.x - slam.slamX) / ld;
      my = (player.y - slam.slamY) / ld;
    } else if (danger) {
      var pd = dangerD || 1;
      mx = (player.x - danger.x) / pd;
      my = (player.y - danger.y) / pd;
    } else if (target) {
      var nx = (target.x - player.x) / td;
      var ny = (target.y - player.y) / td;
      if (td > comfort + 70) { mx = nx; my = ny; }
      else { mx = -ny; my = nx; }
      var crowd = 0;
      for (var ci = 0; ci < state.zombies.length; ci++) {
        if (dist(player.x, player.y, state.zombies[ci].x, state.zombies[ci].y) < 180) crowd++;
      }
      if (state.crates.length && crowd === 0) {
        var crate = state.crates[0];
        var cd = dist(player.x, player.y, crate.x, crate.y) || 1;
        mx = (crate.x - player.x) / cd;
        my = (crate.y - player.y) / cd;
      }
    }
    if (!player._bot) player._bot = { x: player.x, y: player.y, n: 0 };
    if (dist(player.x, player.y, player._bot.x, player._bot.y) < 1.2) player._bot.n++;
    else player._bot.n = 0;
    player._bot.x = player.x;
    player._bot.y = player.y;
    if (player._bot.n > 10) {
      var spin = state.time * 2.2;
      mx = Math.cos(spin);
      my = Math.sin(spin);
      player._bot.n = 0;
    }
    if (player.x < 90) mx += 0.8;
    if (player.x > WORLD_W - 90) mx -= 0.8;
    if (player.y < 90) my += 0.8;
    if (player.y > WORLD_H - 90) my -= 0.8;
    var moveMag = Math.hypot(mx, my);
    if (moveMag > 1) { mx /= moveMag; my /= moveMag; }
    var seeTarget = target && hasLOS(player.x, player.y, target.x, target.y, 2);
    if (target && !seeTarget && !danger && td > 80) {
      var nd = td || 1;
      mx = (target.x - player.x) / nd;
      my = (target.y - player.y) / nd;
    }
    mouseDown = !!(target && seeTarget);
    state.botMove.x = mx;
    state.botMove.y = my;
  }

  function nextUnowned() {
    for (var i = 1; i < player.weapons.length; i++) {
      if (!player.weapons[i].owned) return i;
    }
    return -1;
  }

  function canSpend(cost) {
    var next = nextUnowned();
    if (next < 0) return state.points >= cost;
    var floor = Math.max(0, WDEFS[next].unlock - 130);
    return state.points - cost >= floor;
  }

  function botShop() {
    var guard = 0;
    while (player.hp < 48 && guard++ < 6) {
      if (!buyHeal(Math.min(HEAL_CHUNK, player.maxHp - player.hp), HEAL_COST)) break;
    }
    var wantWave = [0, 1, 4, 7, 11, 14];
    var next = nextUnowned();
    if (next > 0 && state.wave >= wantWave[next] && state.points >= WDEFS[next].unlock) {
      buyWeapon(next);
    }
    if (player.hp < 70 && player.hp < player.maxHp) {
      var urgent = fullHealCost();
      if (urgent && state.points >= urgent) buyHeal(player.maxHp - player.hp, urgent);
    } else if (player.hp < 92 && player.hp < player.maxHp) {
      var fc = fullHealCost();
      if (fc && canSpend(fc)) buyHeal(player.maxHp - player.hp, fc);
    }
    for (var a = 0; a < player.weapons.length; a++) {
      var gun = player.weapons[a];
      var def = WDEFS[gun.idx];
      if (!gun.owned || def.id === 'pistol') continue;
      if (gun.reserve < reserveCap(gun) * 0.35) {
        var portion = Math.min(def.pack, reserveCap(gun) - gun.reserve);
        var pcost = Math.max(1, Math.ceil(portion * (def.packCost / def.pack)));
        if (state.points >= pcost + 10) buyAmmo(gun.idx, pcost, portion);
      }
    }
    var best = 0;
    for (var b = 0; b < player.weapons.length; b++) {
      if (player.weapons[b].owned) best = b;
    }
    var limit = state.wave < 8 ? 1 : 2;
    for (var n = 0; n < limit; n++) {
      var owned = player.weapons[best];
      var bought = false;
      var order = tracksOf(WDEFS[owned.idx]).map(function (track) { return track.id; });
      for (var s = 0; s < order.length; s++) {
        var stat = order[s];
        if (owned.lvl[stat] >= MAX_UPGRADE) continue;
        var cost = upgradeCost(owned.idx, stat, owned.lvl[stat]);
        if (canSpend(cost)) { buyUpgrade(owned.idx, stat); bought = true; break; }
      }
      if (!bought) break;
    }
  }

  /* ---------- waves / shop ---------- */
  function startRun() {
    SFX.unlock();
    SFX.ui();
    state.score = 0;
    state.points = 0;
    state.kills = 0;
    state.wave = 0;
    state.bestAtStartWave = state.bestWave;
    state.bestAtStartScore = state.bestScore;
    state.bullets = [];
    state.rockets = [];
    state.booms = [];
    state.spits = [];
    state.particles = [];
    state.floats = [];
    state.zombies = [];
    state.queue = [];
    state.god = false;
    player = freshPlayer();
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    startWave(1);
  }

  function startWave(n) {
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    state.wave = n;
    state.mode = 'play';
    state.waveT = 0;
    state.spawned = 0;
    state.clearT = 0;
    state.bullets = [];
    state.rockets = [];
    state.booms = [];
    state.spits = [];
    state.zombies = [];
    var comp = composition(n);
    var list = [];
    function pushSpawn(type, count, elite) {
      for (var i = 0; i < count; i++) list.push({ type: type, elite: !!elite });
    }
    pushSpawn('walker', comp.walkers, false);
    pushSpawn('runner', comp.runners, false);
    pushSpawn('brute', comp.brutes, false);
    pushSpawn('spitter', comp.spitters, false);
    pushSpawn('mini', comp.minis, false);
    pushSpawn('walker', Math.ceil((comp.elites || 0) / 2), true);
    pushSpawn('runner', Math.floor((comp.elites || 0) / 2), true);
    shuffle(list);
    state.queue = [];
    if (comp.boss) state.queue.push({ type: 'boss', at: 0.35, boss: true, elite: false });
    var t = comp.boss ? 1.35 : 0.55;
    var gap = Math.max(0.12, 0.46 - n * 0.01);
    for (var q = 0; q < list.length; q++) {
      state.queue.push({ type: list[q].type, elite: list[q].elite, at: t, boss: false });
      t += gap;
    }
    state.expected = state.queue.length;
    spawnCrates();
    setBanner(comp.boss ? 'BOSS WAVE ' + n : 'WAVE ' + n, waveBlurb(n), 2.15);
    state.tipT = n === 1 ? 7 : 0;
    if (n === 1) setTip('Every building has a front door and a back door. Run straight through.');
    SFX.wave(comp.boss);
    noteBestWave();
    logEvent('wave-start');
    hidePlayBlockers();
    renderHotbar();
    refreshHud();
    layout();
  }

  function onWaveCleared() {
    for (var wi = 0; wi < player.weapons.length; wi++) {
      var ww = player.weapons[wi];
      ww.reloadT = 0;
      ww.fireT = 0;
      var st = statsOf(ww);
      var need = st.mag - ww.magAmmo;
      if (need > 0.05) {
        if (ww.reserve === Infinity) ww.magAmmo = st.mag;
        else {
          var take = Math.min(need, ww.reserve);
          ww.reserve -= take;
          ww.magAmmo += take;
        }
      }
    }
    state.lastBonus = clearBonus(state.wave);
    addPoints(state.lastBonus);
    SFX.heal();
    logEvent('wave-clear');
    state.mode = 'shop';
    openShop();
  }

  function debugClear() {
    state.zombies = [];
    state.queue = [];
    state.spits = [];
    state.spawned = state.expected;
  }

  function debugBoss() {
    if (state.mode === 'title' || !player) startRun();
    var w = state.wave % 5 === 0 ? state.wave : state.wave + (5 - (state.wave % 5));
    if (w < 5) w = 5;
    state.zombies = [];
    state.queue = [];
    state.spits = [];
    startWave(w);
  }

  function buyWeapon(idx) {
    var def = WDEFS[idx];
    var w = player.weapons[idx];
    if (w.owned) return false;
    if (!spend(def.unlock)) return false;
    w.owned = true;
    w.magAmmo = def.mag;
    w.reserve = def.startReserve;
    equip(idx);
    SFX.buy();
    renderShopLists();
    refreshHud();
    return true;
  }

  function buyUpgrade(idx, stat) {
    var w = player.weapons[idx];
    if (!w.owned || w.lvl[stat] >= MAX_UPGRADE) return false;
    var cost = upgradeCost(idx, stat, w.lvl[stat]);
    if (!spend(cost)) return false;
    var oldMag = statsOf(w).mag;
    var oldCap = reserveCap(w);
    w.lvl[stat]++;
    if (stat === 'mag') w.magAmmo += statsOf(w).mag - oldMag;
    if (stat === 'reserve') w.reserve += reserveCap(w) - oldCap;
    SFX.buy();
    renderShopLists();
    refreshHud();
    return true;
  }

  function buyAmmo(idx, cost, amount) {
    var w = player.weapons[idx];
    var def = WDEFS[idx];
    if (!spend(cost)) return false;
    w.reserve = Math.min(reserveCap(w), w.reserve + amount);
    SFX.buy();
    renderShopLists();
    refreshHud();
    return true;
  }

  function buyHeal(amount, cost) {
    if (player.hp >= player.maxHp) return false;
    if (!spend(cost)) return false;
    player.hp = Math.min(player.maxHp, player.hp + amount);
    SFX.heal();
    renderShopLists();
    refreshHud();
    return true;
  }

  /* ---------- update / draw ---------- */
  function update(dt) {
    state.time += dt;
    lastDt = dt;
    if (emptyT > 0) emptyT -= dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 9);
    if (state.hurtFlash > 0) state.hurtFlash -= dt;
    if (state.bannerT > 0) state.bannerT -= dt;
    if (state.tipT > 0) state.tipT -= dt;
    updateCam(dt);
    updateBanner();
    if (state.mode === 'title') {
      puffSmoke(dt);
      updateParticles(dt);
      return;
    }
    if (state.mode === 'shop') {
      if (state.sim && !state.shopLatch && !state.holdShop) {
        state.shopLatch = true;
        botShop();
        state.shopLatch = false;
        if (state.mode === 'shop') startWave(state.wave + 1);
      }
      puffSmoke(dt);
      updateParticles(dt);
      refreshHud();
      return;
    }
    if (state.mode !== 'play') return;

    if (state.sim) botPlay();

    var mx = 0;
    var my = 0;
    if (state.sim) {
      mx = state.botMove.x;
      my = state.botMove.y;
    } else {
      if (keys.KeyA || keys.ArrowLeft) mx -= 1;
      if (keys.KeyD || keys.ArrowRight) mx += 1;
      if (keys.KeyW || keys.ArrowUp) my -= 1;
      if (keys.KeyS || keys.ArrowDown) my += 1;
      mx += pad.x;
      my += pad.y;
    }
    var mag = Math.hypot(mx, my);
    player.moving = mag > 0.12;
    if (mag > 1) { mx /= mag; my /= mag; }
    if (player.moving) {
      var moveSpeed = player.speed;
      var held = currentWeapon();
      var spraying = held && WDEFS[held.idx].id === 'lmg' && held.reloadT <= 0 && held.magAmmo > 0 &&
        (mouseDown || keys.Space || pad.shoot);
      if (spraying) moveSpeed *= 0.68;
      moveCircle(player, mx * moveSpeed * dt, my * moveSpeed * dt);
      player.walk += dt * 12;
    }
    if (player.iframe > 0) player.iframe -= dt;
    if (!state.sim) {
      updateMouseWorld();
      if (pad.aim) player.aim = pad.angle;
      else player.aim = Math.atan2(mouse.y - player.y, mouse.x - player.x);
    }
    tickWeapons(dt);
    tryFire();

    state.waveT += dt;
    while (state.queue.length && state.queue[0].at <= state.waveT) {
      var item = state.queue.shift();
      var pos = item.boss ? bossSpawn() : spawnPos();
      var spawned = makeZombie(item.type, pos.x, pos.y, state.wave);
      if (item.elite) markElite(spawned);
      state.zombies.push(spawned);
      state.spawned++;
    }

    for (var i = 0; i < state.zombies.length; i++) updateZombie(state.zombies[i], dt);
    separateZombies();
    state.zombies = state.zombies.filter(function (z) { return !z.dead; });

    for (var b = state.bullets.length - 1; b >= 0; b--) {
      var bullet = state.bullets[b];
      var speed = Math.hypot(bullet.vx, bullet.vy);
      var steps = Math.max(1, Math.ceil(speed * dt / 8));
      var sdt = dt / steps;
      var dead = false;
      for (var step = 0; step < steps && !dead; step++) {
        bullet.x += bullet.vx * sdt;
        bullet.y += bullet.vy * sdt;
        bullet.life -= sdt;
        if (bullet.x < 0 || bullet.y < 0 || bullet.x > WORLD_W || bullet.y > WORLD_H || pointBlocked(bullet.x, bullet.y, 0)) {
          dead = true;
          break;
        }
        for (var z = 0; z < state.zombies.length; z++) {
          var zombie = state.zombies[z];
          if (bullet.hit.indexOf(zombie.id) >= 0) continue;
          if (dist(bullet.x, bullet.y, zombie.x, zombie.y) <= zombie.r + bullet.r) {
            damageZombie(zombie, bullet.dmg, bullet.x, bullet.y);
            bullet.hit.push(zombie.id);
            if (bullet.hit.length > bullet.pierce) { dead = true; break; }
          }
        }
        if (bullet.life <= 0) dead = true;
      }
      if (dead) state.bullets.splice(b, 1);
    }
    updateRockets(dt);
    state.zombies = state.zombies.filter(function (z) { return !z.dead; });

    for (var sp = state.spits.length - 1; sp >= 0; sp--) {
      var glob = state.spits[sp];
      glob.x += glob.vx * dt;
      glob.y += glob.vy * dt;
      glob.life -= dt;
      var gone = glob.life <= 0 || pointBlocked(glob.x, glob.y, 2);
      if (!gone && dist(glob.x, glob.y, player.x, player.y) < player.r + glob.r) {
        hurt(glob.dmg);
        gone = true;
      }
      if (gone) {
        splat(glob.x, glob.y, '#b7e36a');
        state.spits.splice(sp, 1);
      }
    }

    for (var c = state.crates.length - 1; c >= 0; c--) {
      var crate = state.crates[c];
      if (dist(crate.x, crate.y, player.x, player.y) < player.r + 14) {
        grantCrate(crate);
        state.crates.splice(c, 1);
      }
    }

    groanT -= dt;
    if (groanT <= 0 && state.zombies.length) {
      groanT = 2.4 + Math.random() * 2.5;
      SFX.groan();
    }
    puffSmoke(dt);
    updateParticles(dt);
    updateFloats(dt);

    if (state.spawned >= state.expected && state.zombies.length === 0 && state.waveT > 0.4) {
      state.clearT += dt;
      if (state.clearT > 0.65) {
        state.clearT = 0;
        onWaveCleared();
        return;
      }
    } else state.clearT = 0;

    refreshHud();
  }

  function updateParticles(dt) {
    for (var i = state.particles.length - 1; i >= 0; i--) {
      var p = state.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.g) p.vy += p.g * dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
    if (state.particles.length > 240) state.particles.splice(0, state.particles.length - 240);
  }

  function updateFloats(dt) {
    for (var i = state.floats.length - 1; i >= 0; i--) {
      state.floats[i].t -= dt;
      state.floats[i].y -= 18 * dt;
      if (state.floats[i].t <= 0) state.floats.splice(i, 1);
    }
  }

  var smokeT = 0;
  function puffSmoke(dt) {
    smokeT -= dt;
    if (smokeT > 0) return;
    smokeT = 0.28;
    for (var i = 0; i < decor.chimneys.length; i++) {
      var c = decor.chimneys[i];
      state.particles.push({
        kind: 'smoke', x: c.x, y: c.y,
        vx: (Math.random() - 0.5) * 8, vy: -18 - Math.random() * 10,
        life: 0.8, max: 0.8, color: '#d9ddd8'
      });
    }
  }

  function updateCam(dt) {
    var tx, ty;
    if (state.mode === 'title') {
      tx = PLAYER_X + Math.sin(state.time * 0.18) * 36 - VIEW_W / 2;
      ty = PLAYER_Y + Math.cos(state.time * 0.15) * 20 - VIEW_H / 2;
    } else {
      tx = player.x - VIEW_W / 2;
      ty = player.y - VIEW_H / 2;
    }
    tx = clamp(tx, 0, WORLD_W - VIEW_W);
    ty = clamp(ty, 0, WORLD_H - VIEW_H);
    var k = state.mode === 'title' ? Math.min(1, dt * 1.6) : Math.min(1, dt * 5);
    cam.x += (tx - cam.x) * k;
    cam.y += (ty - cam.y) * k;
  }

  function draw() {
    var shake = state.shake;
    var sx = 0;
    var sy = 0;
    if (shake > 0.15) {
      var mul = reduceMotion ? 0.15 : 1;
      sx = (Math.random() - 0.5) * shake * 1.4 * mul;
      sy = (Math.random() - 0.5) * shake * 1.4 * mul;
    }
    var x = clamp(Math.round(cam.x + sx), 0, WORLD_W - VIEW_W);
    var y = clamp(Math.round(cam.y + sy), 0, WORLD_H - VIEW_H);
    view.x = x;
    view.y = y;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#14301c';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    if (mapCanvas) ctx.drawImage(mapCanvas, x, y, VIEW_W, VIEW_H, 0, 0, VIEW_W, VIEW_H);
    ctx.save();
    ctx.translate(-x, -y);
    drawCrates(ctx);
    drawSlams(ctx);
    drawSpits(ctx);
    drawParticles(ctx, 'splat');
    if (state.mode !== 'title') {
      var drawables = state.zombies.slice();
      if (state.mode === 'play' || state.mode === 'pause' || state.mode === 'shop' || state.mode === 'over') {
        drawables.push(player);
      }
      drawables.sort(function (a, b) { return a.y - b.y; });
      for (var i = 0; i < drawables.length; i++) {
        if (drawables[i] === player) drawPlayer(ctx);
        else drawZombie(ctx, drawables[i]);
      }
    }
    drawRockets(ctx);
    drawBullets(ctx);
    drawBooms(ctx);
    drawParticles(ctx, 'boom');
    drawParticles(ctx, 'smoke');
    drawFloats(ctx);
    if (state.mode === 'play' && player && currentWeapon().reloadT > 0) {
      drawGlyphText(ctx, 'RELOAD', player.x - 18, player.y - 28, '#f6f1e4', 1);
    }
    ctx.restore();
    if (state.mode === 'play') drawCrosshair();
    var low = player && player.hp < 40 && (state.mode === 'play' || state.mode === 'pause');
    if (state.hurtFlash > 0 || low) {
      var alpha = Math.min(0.45, Math.max(0, state.hurtFlash) * 1.3 + (low ? (40 - player.hp) / 180 : 0));
      ctx.fillStyle = 'rgba(170, 36, 36, ' + alpha.toFixed(3) + ')';
      ctx.fillRect(0, 0, VIEW_W, 8);
      ctx.fillRect(0, VIEW_H - 8, VIEW_W, 8);
      ctx.fillRect(0, 0, 8, VIEW_H);
      ctx.fillRect(VIEW_W - 8, 0, 8, VIEW_H);
    }
  }

  function drawCrates(g) {
    for (var i = 0; i < state.crates.length; i++) {
      var c = state.crates[i];
      var bob = Math.sin(state.time * 4 + c.bob) * 2;
      var x = Math.round(c.x);
      var y = Math.round(c.y + bob);
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.fillRect(x - 8, y + 8, 16, 4);
      g.fillStyle = '#c4893a';
      g.fillRect(x - 8, y - 8, 16, 14);
      g.fillStyle = c.kind === 'upgrade' ? '#e36ad2' : c.kind === 'ammo' ? '#67d5ef' : '#f0c14a';
      g.fillRect(x - 8, y - 4, 16, 3);
      g.fillStyle = '#f8f1dc';
      g.fillRect(x - 2, y - 7, 4, 2);
      g.fillRect(x - 1, y - 6, 2, 6);
    }
  }

  function drawSlams(g) {
    for (var i = 0; i < state.zombies.length; i++) {
      var z = state.zombies[i];
      if (z.slamT <= 0 || !z.slamR) continue;
      var frac = Math.max(0, z.slamT / z.slamDur);
      var inner = z.slamR * frac;
      var alpha = (0.16 + (1 - frac) * 0.28).toFixed(3);
      fillDisk(g, z.slamX, z.slamY, z.slamR, 'rgba(210, 24, 24, ' + alpha + ')');
      drawRing(g, z.slamX, z.slamY, z.slamR, '#ff1a1a', 4);
      drawRing(g, z.slamX, z.slamY, Math.max(6, z.slamR - 5), '#ffffff', 3);
      if (inner > 3) {
        drawRing(g, z.slamX, z.slamY, inner, '#ffe8e8', 4);
        if (inner > 7) drawRing(g, z.slamX, z.slamY, inner - 4, '#ff2a2a', 3);
      }
    }
  }

  function fillDisk(g, x, y, r, color) {
    g.fillStyle = color;
    var rr = r * r;
    for (var dy = -r; dy <= r; dy += 2) {
      var span = Math.sqrt(Math.max(0, rr - dy * dy));
      g.fillRect(Math.round(x - span), Math.round(y + dy), Math.max(2, Math.round(span * 2)), 2);
    }
  }

  function drawRing(g, x, y, r, color, size) {
    g.fillStyle = color;
    var px = size || 3;
    var steps = Math.max(16, Math.round(r * 0.7));
    var half = Math.floor(px / 2);
    for (var i = 0; i < steps; i++) {
      var a = (i / steps) * Math.PI * 2;
      g.fillRect(Math.round(x + Math.cos(a) * r) - half, Math.round(y + Math.sin(a) * r) - half, px, px);
    }
  }

  function drawSpits(g) {
    for (var i = 0; i < state.spits.length; i++) {
      var s = state.spits[i];
      g.fillStyle = '#b8e86a';
      g.fillRect(Math.round(s.x) - 3, Math.round(s.y) - 3, 6, 6);
      g.fillStyle = '#edffb0';
      g.fillRect(Math.round(s.x) - 1, Math.round(s.y) - 1, 2, 2);
    }
  }

  function drawRockets(g) {
    for (var i = 0; i < state.rockets.length; i++) {
      var rocket = state.rockets[i];
      var ang = Math.atan2(rocket.vy, rocket.vx);
      var cx = Math.cos(ang);
      var cy = Math.sin(ang);
      g.fillStyle = '#6d737c';
      for (var n = 0; n <= 10; n += 2) {
        g.fillRect(Math.round(rocket.x - cx * n) - 1, Math.round(rocket.y - cy * n) - 1, 4, 3);
      }
      g.fillStyle = '#ffb703';
      g.fillRect(Math.round(rocket.x) - 2, Math.round(rocket.y) - 2, 5, 5);
      g.fillStyle = '#fff3c4';
      g.fillRect(Math.round(rocket.x + cx * 3) - 1, Math.round(rocket.y + cy * 3) - 1, 3, 3);
    }
  }

  function drawBooms(g) {
    for (var i = 0; i < state.booms.length; i++) {
      var boom = state.booms[i];
      var p = 1 - boom.t / boom.max;
      var rad = boom.blast * (0.72 + 0.38 * p);
      var alpha = Math.max(0, boom.t / boom.max);
      fillDisk(g, boom.x, boom.y, rad * 0.55, 'rgba(255, 214, 90, ' + (alpha * 0.85).toFixed(3) + ')');
      fillDisk(g, boom.x, boom.y, rad, 'rgba(255, 90, 24, ' + (alpha * 0.45).toFixed(3) + ')');
      drawRing(g, boom.x, boom.y, rad, '#ff3b1f', 4);
      drawRing(g, boom.x, boom.y, Math.max(6, rad * 0.62), '#ffe08a', 3);
    }
  }

  function drawBullets(g) {
    for (var i = 0; i < state.bullets.length; i++) {
      var b = state.bullets[i];
      var bx = Math.round(b.x);
      var by = Math.round(b.y);
      if (b.gun === 'lmg') {
        g.fillStyle = '#ff6a2a';
        g.fillRect(bx - 4, by - 2, 8, 4);
        g.fillStyle = '#ffe08a';
        g.fillRect(bx - 2, by - 1, 4, 2);
      } else if (b.gun === 'shotgun') {
        g.fillStyle = b.color;
        g.fillRect(bx - 1, by - 1, 3, 3);
      } else {
        g.fillStyle = b.color;
        g.fillRect(bx - 2, by - 1, 4, 3);
        g.fillStyle = '#fff';
        g.fillRect(bx - 1, by, 2, 1);
      }
    }
  }

  function drawParticles(g, kind) {
    for (var i = 0; i < state.particles.length; i++) {
      var p = state.particles[i];
      if (p.kind !== kind) continue;
      var alpha = Math.max(0, p.life / (p.max || 0.5));
      g.globalAlpha = kind === 'smoke' ? alpha * 0.45 : alpha;
      g.fillStyle = p.color;
      var size = p.kind === 'boom' ? 4 : 3;
      g.fillRect(Math.round(p.x) - 1, Math.round(p.y) - 1, size, size);
      g.globalAlpha = 1;
    }
  }

  function drawFloats(g) {
    for (var i = 0; i < state.floats.length; i++) {
      var f = state.floats[i];
      drawGlyphText(g, f.text, Math.round(f.x) - f.text.length * 2, Math.round(f.y), '#fff6d8', 1);
    }
  }

  function drawCrosshair() {
    var x = Math.round(mouse.x - view.x);
    var y = Math.round(mouse.y - view.y);
    ctx.fillStyle = '#f7f3e6';
    ctx.fillRect(x - 7, y - 1, 4, 2);
    ctx.fillRect(x + 3, y - 1, 4, 2);
    ctx.fillRect(x - 1, y - 7, 2, 4);
    ctx.fillRect(x - 1, y + 3, 2, 4);
  }

  function shirtOf(type) {
    if (type === 'walker') return '#6d5a45';
    if (type === 'runner') return '#c4473a';
    if (type === 'brute') return '#4a3b30';
    if (type === 'spitter') return '#5a4578';
    if (type === 'mini') return '#7a3030';
    return '#8a3030';
  }

  function drawZombie(g, z) {
    var x = Math.round(z.x);
    var y = Math.round(z.y);
    var bob = Math.round(Math.sin(z.walk) * (z.type === 'brute' || z.type === 'boss' ? 1 : 2));
    var flash = z.flash > 0;
    var s = z.type === 'boss' ? 2 : z.type === 'brute' || z.type === 'mini' ? 1 : 1;
    if (z.type === 'boss') s = 2;
    g.fillStyle = 'rgba(0,0,0,0.28)';
    g.fillRect(x - z.r, y + z.r - 3, z.r * 2, 4);
    var body = flash ? '#f4f7ef' : z.accent;
    var shirt = flash ? '#f4f7ef' : shirtOf(z.type);
    var sc = s;
    g.fillStyle = flash ? '#fff' : '#241c14';
    g.fillRect(x - 4 * sc, y + 3 * sc + bob, 3 * sc, 3 * sc);
    g.fillRect(x + 1 * sc, y + 3 * sc + bob, 3 * sc, 3 * sc);
    g.fillStyle = shirt;
    g.fillRect(x - 5 * sc, y - 4 * sc + bob, 10 * sc, 8 * sc);
    if (z.type === 'boss' || z.type === 'mini') {
      g.fillStyle = flash ? '#fff' : '#6b2a2a';
      g.fillRect(x - 8 * sc, y - 3 * sc + bob, 3 * sc, 8 * sc);
      g.fillRect(x + 5 * sc, y - 3 * sc + bob, 3 * sc, 8 * sc);
    }
    g.fillStyle = body;
    g.fillRect(x - 4 * sc, y - 10 * sc + bob, 8 * sc, 7 * sc);
    if (z.type === 'runner') {
      g.fillStyle = flash ? '#fff' : '#e24b4b';
      g.fillRect(x - 4 * sc, y - 12 * sc + bob, 8 * sc, 2 * sc);
    }
    if (z.type === 'boss') {
      g.fillStyle = flash ? '#fff' : '#e6d08a';
      g.fillRect(x - 6 * sc, y - 14 * sc + bob, 2 * sc, 4 * sc);
      g.fillRect(x + 4 * sc, y - 14 * sc + bob, 2 * sc, 4 * sc);
    }
    if (z.elite) {
      g.fillStyle = flash ? '#fff' : '#ff3030';
      g.fillRect(x - 5 * sc, y - 2 * sc + bob, 10 * sc, 2 * sc);
    }
    if (z.type === 'spitter') {
      g.fillStyle = flash ? '#fff' : '#e1c15a';
      g.fillRect(x - 6 * sc, y - 8 * sc + bob, 2 * sc, 3 * sc);
      g.fillRect(x + 4 * sc, y - 8 * sc + bob, 2 * sc, 3 * sc);
      if (z.windup > 0) {
        g.fillStyle = '#e8ff7a';
        g.fillRect(x - 2, y - 5 + bob, 4, 3);
      }
    }
    var look = Math.cos(Math.atan2(player.y - z.y, player.x - z.x)) >= 0 ? 1 : -1;
    g.fillStyle = '#f4f1dc';
    g.fillRect(x - 3 * sc, y - 8 * sc + bob, 2 * sc, 2 * sc);
    g.fillRect(x + 1 * sc, y - 8 * sc + bob, 2 * sc, 2 * sc);
    g.fillStyle = (z.type === 'boss' || z.type === 'mini') ? '#ffe14a' : '#1b1916';
    g.fillRect(x - 2 * sc + look, y - 8 * sc + bob, sc, 2 * sc);
    g.fillRect(x + 2 * sc + look, y - 8 * sc + bob, sc, 2 * sc);
    if (z.burn > 0) {
      g.fillStyle = '#ffb703';
      g.fillRect(x - 2, y - 2 + bob, 3, 3);
    }
    if (z.hp < z.maxHp) {
      var bw = Math.max(14, z.r * 2);
      g.fillStyle = '#1b1410';
      g.fillRect(x - bw / 2, y - z.r - 12, bw, 3);
      g.fillStyle = z.type === 'boss' ? '#e0b84a' : '#e07a6a';
      g.fillRect(x - bw / 2, y - z.r - 12, Math.max(0, bw * (z.hp / z.maxHp)), 3);
    }
  }

  function drawPlayer(g) {
    if (player.hp <= 0 && state.mode === 'over') return;
    var x = Math.round(player.x);
    var y = Math.round(player.y);
    var bob = player.moving ? Math.round(Math.sin(player.walk) * 1) : 0;
    g.save();
    if (player.iframe > 0) g.globalAlpha = 0.55;
    g.fillStyle = 'rgba(0,0,0,0.28)';
    g.fillRect(x - 7, y + 7, 14, 4);
    g.fillStyle = '#2a2118';
    g.fillRect(x - 4, y + 3 + bob, 3, 4);
    g.fillRect(x + 1, y + 3 + bob, 3, 4);
    g.fillStyle = '#243044';
    g.fillRect(x - 4, y + 1 + bob, 8, 3);
    g.fillStyle = '#2f6fbe';
    g.fillRect(x - 5, y - 5 + bob, 10, 8);
    g.fillStyle = '#f2d56a';
    g.fillRect(x + 1, y - 3 + bob, 2, 2);
    g.fillStyle = '#f0c3a0';
    g.fillRect(x - 3, y - 10 + bob, 6, 6);
    g.fillStyle = '#6b3a22';
    g.fillRect(x - 6, y - 12 + bob, 12, 3);
    g.fillRect(x - 3, y - 15 + bob, 6, 4);
    var gx = Math.cos(player.aim);
    var gy = Math.sin(player.aim);
    var gunName = currentWeapon() ? WDEFS[currentWeapon().idx].id : 'pistol';
    var gunLen = gunName === 'lmg' ? 18 : gunName === 'rocket' ? 14 : gunName === 'rifle' ? 15 : 12;
    var gunThick = gunName === 'lmg' || gunName === 'rocket' ? 4 : 2;
    g.fillStyle = gunName === 'rocket' ? '#5c5348' : gunName === 'lmg' ? '#4a4038' : '#2c2c30';
    for (var i = 4; i <= gunLen; i += 2) {
      g.fillRect(Math.round(x + gx * i), Math.round(y - 1 + gy * i + bob), gunThick, gunThick);
    }
    if (gunName === 'lmg') {
      g.fillStyle = '#2a2420';
      g.fillRect(Math.round(x + gx * 8 - gy * 3), Math.round(y - 1 + gy * 8 + gx * 3 + bob), 4, 5);
    }
    if (player.flash > 0) {
      g.fillStyle = gunName === 'rocket' ? '#ffb703' : gunName === 'lmg' ? '#ffb15a' : '#fff4c4';
      var flashAt = gunLen + 2;
      g.fillRect(Math.round(x + gx * flashAt) - 3, Math.round(y + gy * flashAt) - 3, gunName === 'lmg' ? 8 : 5, gunName === 'lmg' ? 8 : 5);
      player.flash -= 0.016;
    }
    g.restore();
  }

  /* ---------- ui ---------- */
  function setBanner(title, sub, time) {
    state.bannerT = time;
    $('banner-title').textContent = title;
    $('banner-sub').textContent = sub || '';
    banner.classList.toggle('boss', /boss/i.test(title) || /Ned|Bramble|Silo|Tirefire|County|Gulch|Road Boss/i.test(title));
    updateBanner();
  }

  function updateBanner() {
    banner.classList.toggle('hidden', state.bannerT <= 0 || state.mode === 'title' || state.mode === 'shop');
    tip.classList.toggle('hidden', state.tipT <= 0 || state.mode !== 'play');
  }

  function setTip(text) {
    tip.textContent = text;
  }

  function refreshHud() {
    if (!player) return;
    var hpPct = Math.max(0, player.hp / player.maxHp * 100);
    $('hp-fill').style.width = hpPct + '%';
    $('hp-fill').style.background = player.hp > 55 ? '#3dba6a' : player.hp > 28 ? '#e0b84a' : '#e15b4c';
    $('hp-text').textContent = Math.max(0, Math.ceil(player.hp));
    $('wave-text').textContent = state.wave || '–';
    $('points-text').textContent = fmt(state.points);
    $('score-text').textContent = 'Score ' + fmt(state.score);
    var left = state.zombies.length + state.queue.length;
    $('left-text').textContent = state.mode === 'play' ? String(left) : '–';
    var w = currentWeapon();
    var def = WDEFS[w.idx];
    var st = statsOf(w);
    if (w.reloadT > 0) {
      $('ammo-text').textContent = def.name + '  reloading';
    } else {
      var reserve = w.reserve === Infinity ? '∞' : Math.ceil(w.reserve);
      $('ammo-text').textContent = def.name + '  ' + Math.ceil(w.magAmmo) + '/' + st.mag + '  ·  ' + reserve;
    }
    var boss = null;
    for (var i = 0; i < state.zombies.length; i++) {
      if (state.zombies[i].type === 'boss') boss = state.zombies[i];
    }
    var wrap = $('boss-wrap');
    if (boss) {
      wrap.classList.remove('hidden');
      $('boss-name').textContent = boss.name;
      $('boss-fill').style.width = Math.max(0, boss.hp / boss.maxHp * 100) + '%';
    } else wrap.classList.add('hidden');
    $('mute-flag').classList.toggle('hidden', !state.mute);
  }

  function renderHotbar() {
    if (!player) return;
    hotbar.innerHTML = '';
    for (var i = 0; i < player.weapons.length; i++) {
      (function (index) {
        var w = player.weapons[index];
        var def = WDEFS[index];
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'slot' + (index === player.equipped ? ' on' : '') + (w.owned ? '' : ' locked');
        btn.textContent = w.owned ? (def.key + '  ' + def.name) : (def.key + '  ' + def.name + '  ' + def.unlock);
        btn.addEventListener('click', function () {
          if (state.mode === 'shop') {
            state.shopSel = index;
            if (w.owned) equip(index);
            renderShopLists();
          } else if (w.owned && state.mode === 'play') equip(index);
        });
        hotbar.appendChild(btn);
      })(i);
    }
  }

  function syncMuteLabels() {
    var label = state.mute ? 'Unmute' : 'Mute';
    if ($('btn-mute')) $('btn-mute').textContent = label;
    if ($('btn-pause-mute')) $('btn-pause-mute').textContent = label;
    if ($('mute-flag')) $('mute-flag').classList.toggle('hidden', !state.mute);
  }

  function toggleMute() {
    state.mute = !state.mute;
    SFX.setMuted(state.mute);
    save();
    syncMuteLabels();
  }

  function showTitle() {
    state.mode = 'title';
    mouseDown = false;
    $('screen-title').classList.remove('hidden');
    $('screen-shop').classList.add('hidden');
    $('screen-pause').classList.add('hidden');
    $('screen-over').classList.add('hidden');
    hud.classList.add('hidden');
    hintline.classList.add('hidden');
    hotbar.classList.add('hidden');
    banner.classList.add('hidden');
    tip.classList.add('hidden');
    $('best-wave').textContent = state.bestWave ? String(state.bestWave) : '—';
    $('best-score').textContent = state.bestScore ? fmt(state.bestScore) : '—';
    syncMuteLabels();
    layout();
  }

  function hidePlayBlockers() {
    $('screen-title').classList.add('hidden');
    $('screen-shop').classList.add('hidden');
    $('screen-shop').innerHTML = '';
    $('screen-pause').classList.add('hidden');
    $('screen-over').classList.add('hidden');
    hud.classList.remove('hidden');
    hintline.classList.remove('hidden');
    hotbar.classList.remove('hidden');
  }

  function resume() {
    if (state.mode !== 'pause') return;
    state.mode = 'play';
    $('screen-pause').classList.add('hidden');
  }

  function openPause() {
    if (state.mode !== 'play') return;
    state.mode = 'pause';
    mouseDown = false;
    $('screen-pause').classList.remove('hidden');
    syncMuteLabels();
  }

  function openGameOver() {
    hud.classList.remove('hidden');
    hintline.classList.remove('hidden');
    $('screen-over').classList.remove('hidden');
    $('over-wave').textContent = String(state.wave);
    $('over-score').textContent = fmt(state.score);
    $('over-kills').textContent = String(state.kills);
    $('over-best-wave').textContent = String(state.bestWave);
    $('over-best-score').textContent = fmt(state.bestScore);
    var beat = state.bestWave > state.bestAtStartWave || state.bestScore > state.bestAtStartScore;
    $('over-note').textContent = beat
      ? 'New record! It is saved on this computer.'
      : 'Your best is still saved on this computer.';
    var msg = 'You held the crossroads for a while.';
    if (state.wave <= 1) msg = 'Every sheriff has a first night.';
    else if (state.wave < 5) msg = 'You kept the corner for a little while.';
    else if (state.wave < 10) msg = 'The town will remember that stand.';
    else msg = 'That was a long night at the crossroads.';
    $('over-msg').textContent = msg;
    refreshHud();
  }

  function openShop() {
    mouseDown = false;
    var screen = $('screen-shop');
    screen.classList.remove('hidden');
    screen.innerHTML = '';
    var card = document.createElement('div');
    card.className = 'card';
    var bossBit = state.wave % 5 === 0 ? (bossName(state.wave) + ' is down. ') : '';
    card.innerHTML =
      '<h2>Wave ' + state.wave + ' cleared</h2>' +
      '<p class="lead">' + bossBit + 'Clear bonus <b>+' + state.lastBonus + '</b>. You have <b id="shop-points">' + fmt(state.points) + '</b> points.</p>' +
      '<button type="button" class="go" id="shop-go">Start wave ' + (state.wave + 1) + '</button>' +
      '<div class="shop-grid"><div id="shop-weapons"></div><div id="shop-detail"></div></div>' +
      '<p class="hint">The pistol never runs dry. Heal, spend, then start the next wave when you are ready. Enter starts it too.</p>';
    screen.appendChild(card);
    $('shop-go').addEventListener('click', function () {
      if (state.mode === 'shop') startWave(state.wave + 1);
    });
    state.shopSel = player.equipped;
    renderShopLists();
    layout();
  }

  function renderShopLists() {
    var host = $('shop-weapons');
    var detail = $('shop-detail');
    if (!host || !detail || !player) return;
    var pts = $('shop-points');
    if (pts) pts.textContent = fmt(state.points);
    host.innerHTML = '';
    for (var i = 0; i < player.weapons.length; i++) {
      (function (index) {
        var w = player.weapons[index];
        var def = WDEFS[index];
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'wep' + (index === state.shopSel ? ' on' : '');
        var left = document.createElement('span');
        left.textContent = def.key + '. ' + def.name;
        var right = document.createElement('span');
        right.className = 'tag';
        right.textContent = w.owned ? 'Owned' : (def.unlock + ' pts');
        btn.appendChild(left);
        btn.appendChild(right);
        btn.addEventListener('click', function () {
          state.shopSel = index;
          if (w.owned) equip(index);
          renderShopLists();
        });
        host.appendChild(btn);
      })(i);
    }
    detail.innerHTML = '';
    var wsel = player.weapons[state.shopSel];
    var defSel = WDEFS[wsel.idx];
    var h = document.createElement('h3');
    h.textContent = defSel.name;
    detail.appendChild(h);
    var blurb = document.createElement('p');
    blurb.className = 'blurb';
    blurb.textContent = defSel.blurb;
    detail.appendChild(blurb);
    if (!wsel.owned) {
      var buy = document.createElement('button');
      buy.type = 'button';
      buy.className = 'buy';
      buy.textContent = state.points >= defSel.unlock ? ('Buy for ' + defSel.unlock + ' points') : ('Need ' + defSel.unlock + ' points');
      buy.disabled = state.points < defSel.unlock;
      buy.addEventListener('click', function () { buyWeapon(wsel.idx); });
      detail.appendChild(buy);
    } else {
      var stats = tracksOf(defSel);
      for (var s = 0; s < stats.length; s++) {
        var key = stats[s].id;
        var lvl = wsel.lvl[key];
        var pips = '';
        for (var p = 0; p < MAX_UPGRADE; p++) pips += p < lvl ? '●' : '○';
        if (lvl >= MAX_UPGRADE) {
          var done = document.createElement('div');
          done.className = 'hint';
          done.textContent = stats[s].label + '  ' + pips + '  MAX';
          detail.appendChild(done);
        } else {
          var cost = upgradeCost(wsel.idx, key, lvl);
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'upgrade';
          var nameSpan = document.createElement('span');
          nameSpan.textContent = stats[s].label;
          var pipSpan = document.createElement('span');
          pipSpan.className = 'pips';
          pipSpan.textContent = pips;
          var costSpan = document.createElement('span');
          costSpan.textContent = cost + ' pts';
          btn.appendChild(nameSpan);
          btn.appendChild(pipSpan);
          btn.appendChild(costSpan);
          btn.disabled = state.points < cost;
          (function (stat) {
            btn.addEventListener('click', function () { buyUpgrade(wsel.idx, stat); });
          })(key);
          detail.appendChild(btn);
        }
      }
      if (defSel.id !== 'pistol') {
        var missing = reserveCap(wsel) - wsel.reserve;
        var ammoBtn = document.createElement('button');
        ammoBtn.type = 'button';
        if (missing <= 0) {
          ammoBtn.textContent = 'Ammo full';
          ammoBtn.disabled = true;
        } else {
          var costAmmo = Math.max(1, Math.ceil(missing * (defSel.packCost / defSel.pack)));
          ammoBtn.textContent = 'Fill ammo (' + Math.ceil(missing) + ' for ' + costAmmo + ' pts)';
          ammoBtn.disabled = state.points < costAmmo;
          ammoBtn.addEventListener('click', function () { buyAmmo(wsel.idx, costAmmo, missing); });
        }
        detail.appendChild(ammoBtn);
      }
    }
    var heals = document.createElement('div');
    heals.className = 'heals';
    var missingHp = player.maxHp - player.hp;
    var h1 = document.createElement('button');
    h1.type = 'button';
    h1.textContent = 'Heal ' + HEAL_CHUNK + ' (' + HEAL_COST + ' pts)';
    h1.disabled = missingHp <= 0 || state.points < HEAL_COST;
    h1.addEventListener('click', function () { buyHeal(Math.min(HEAL_CHUNK, player.maxHp - player.hp), HEAL_COST); });
    var h2 = document.createElement('button');
    h2.type = 'button';
    var fc = fullHealCost();
    h2.textContent = missingHp <= 0 ? 'Health full' : ('Full heal (' + fc + ' pts)');
    h2.disabled = missingHp <= 0 || state.points < fc;
    h2.addEventListener('click', function () { buyHeal(player.maxHp - player.hp, fullHealCost()); });
    heals.appendChild(h1);
    heals.appendChild(h2);
    detail.appendChild(heals);
    var hpLine = document.createElement('p');
    hpLine.className = 'hint';
    hpLine.textContent = 'Health ' + Math.ceil(player.hp) + ' / ' + player.maxHp;
    detail.appendChild(hpLine);
    renderHotbar();
  }

  function layout() {
    var hudH = hud.classList.contains('hidden') ? 0 : hud.offsetHeight;
    var hintH = hintline.classList.contains('hidden') ? 0 : hintline.offsetHeight;
    var hotH = hotbar.classList.contains('hidden') ? 0 : hotbar.offsetHeight;
    var availW = Math.max(320, window.innerWidth - 24);
    var availH = Math.max(180, window.innerHeight - hudH - hintH - hotH - 20);
    var scale = Math.min(availW / VIEW_W, availH / VIEW_H);
    canvas.style.width = Math.floor(VIEW_W * scale) + 'px';
    canvas.style.height = Math.floor(VIEW_H * scale) + 'px';
  }

  function snapshot() {
    return {
      mode: state.mode,
      wave: state.wave,
      hp: player ? Math.round(player.hp) : 0,
      points: state.points,
      score: state.score,
      kills: state.kills,
      bestWave: state.bestWave,
      bestScore: state.bestScore,
      zombies: state.zombies.length,
      queue: state.queue.length,
      god: state.god,
      weapons: player ? player.weapons.map(function (w) {
        return { id: WDEFS[w.idx].id, owned: w.owned, lvl: w.lvl, reserve: w.reserve === Infinity ? 'inf' : w.reserve };
      }) : [],
      log: state.log,
      map: state.mapReport
    };
  }

  /* ---------- input ---------- */
  function aimFromEvent(e) {
    pointer.cx = e.clientX;
    pointer.cy = e.clientY;
    pointer.valid = true;
    updateMouseWorld();
  }

  function updateMouseWorld() {
    if (!pointer.valid || !canvas) return;
    var rect = canvas.getBoundingClientRect();
    if (rect.width < 2) return;
    var origin = cameraOrigin();
    var sx = (pointer.cx - rect.left) / rect.width * VIEW_W;
    var sy = (pointer.cy - rect.top) / rect.height * VIEW_H;
    mouse.x = origin.x + sx;
    mouse.y = origin.y + sy;
  }

  function cameraOrigin() {
    return {
      x: clamp(Math.round(cam.x), 0, WORLD_W - VIEW_W),
      y: clamp(Math.round(cam.y), 0, WORLD_H - VIEW_H)
    };
  }

  function onKeyDown(e) {
    if (e.code === 'Space' || e.code.indexOf('Arrow') === 0) e.preventDefault();
    keys[e.code] = true;
    if (e.repeat && e.code !== 'Space') return;
    if (e.code === 'KeyM') { toggleMute(); return; }
    if (e.code === 'Enter' || e.code === 'Space' && state.mode !== 'play') {
      e.preventDefault();
      if (state.mode === 'title' || state.mode === 'over') startRun();
      else if (state.mode === 'shop') startWave(state.wave + 1);
      else if (state.mode === 'pause') resume();
      return;
    }
    if (e.code === 'Escape') {
      if (state.mode === 'play') openPause();
      else if (state.mode === 'pause') resume();
      return;
    }
    if (state.mode === 'play' || state.mode === 'shop') {
      var digit = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4, Digit6: 5 }[e.code];
      if (digit !== undefined && player) {
        if (state.mode === 'shop') {
          state.shopSel = digit;
          if (player.weapons[digit].owned) equip(digit);
          renderShopLists();
        } else if (player.weapons[digit].owned) equip(digit);
      }
    }
    if (state.mode === 'play' && e.code === 'KeyR') startReload(currentWeapon());
    if (!state.debug) return;
    if (e.code === 'KeyG') state.god = !state.god;
    if (e.code === 'KeyN' && state.mode === 'play') debugClear();
    if (e.code === 'KeyH' && player) player.hp = player.maxHp;
    if (e.code === 'KeyP') addPoints(500);
    if (e.code === 'KeyK' && state.mode === 'play') { state.god = false; die(); }
    if (e.code === 'KeyB') debugBoss();
  }

  function pollGamepad() {
    if (!navigator.getGamepads) return;
    var pads;
    try { pads = navigator.getGamepads(); } catch (err) { return; }
    if (!pads) return;
    var gp = null;
    for (var i = 0; i < pads.length; i++) {
      if (pads[i] && pads[i].connected) { gp = pads[i]; break; }
    }
    if (!gp) {
      pad.x = 0; pad.y = 0; pad.aim = false; pad.shoot = false;
      return;
    }
    function axis(n) { return gp.axes && gp.axes.length > n ? gp.axes[n] : 0; }
    function pressed(n) { return gp.buttons && gp.buttons.length > n && gp.buttons[n] && gp.buttons[n].pressed; }
    function edge(n) {
      var now = pressed(n);
      var was = !!pad.prev[n];
      pad.prev[n] = now;
      return now && !was;
    }
    var ax = axis(0);
    var ay = axis(1);
    if (Math.hypot(ax, ay) > 0.28) { pad.x = ax; pad.y = ay; }
    else { pad.x = 0; pad.y = 0; }
    var rx = axis(2);
    var ry = axis(3);
    if (Math.hypot(rx, ry) > 0.35) { pad.aim = true; pad.angle = Math.atan2(ry, rx); }
    else pad.aim = false;
    pad.shoot = pressed(7) || pressed(0) && state.mode === 'play' && Math.hypot(rx, ry) > 0.35;
    if (edge(9) || edge(8)) {
      if (state.mode === 'play') openPause();
      else if (state.mode === 'pause') resume();
    }
    if (edge(5) && state.mode === 'play') startReload(currentWeapon());
    if (edge(4) && state.mode === 'play') cycleWeapon(1);
    if (edge(0)) {
      if (state.mode === 'title' || state.mode === 'over') startRun();
      else if (state.mode === 'shop') startWave(state.wave + 1);
      else if (state.mode === 'pause') resume();
    }
  }

  function frame(ts) {
    if (!lastTs) lastTs = ts;
    var dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    pollGamepad();
    if (state.mode === 'pause') {
      draw();
      requestAnimationFrame(frame);
      return;
    }
    update(dt);
    draw();
    requestAnimationFrame(frame);
  }

  function initDebug() {
    if (!state.debug) return;
    var panel = $('debug-panel');
    panel.classList.remove('hidden');
    panel.innerHTML = '<strong>Debug</strong>';
    var actions = [
      ['God', function () { state.god = !state.god; }],
      ['Skip wave', function () { if (state.mode === 'play') debugClear(); }],
      ['Boss wave', function () { debugBoss(); }],
      ['+500', function () { addPoints(500); refreshHud(); }],
      ['Heal', function () { if (player) player.hp = player.maxHp; refreshHud(); }],
      ['Die', function () { if (state.mode === 'play') { state.god = false; die(); } }]
    ];
    for (var i = 0; i < actions.length; i++) {
      (function (action) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = action[0];
        btn.addEventListener('click', action[1]);
        panel.appendChild(btn);
      })(actions[i]);
    }
    var note = document.createElement('div');
    note.id = 'map-note';
    note.textContent = state.mapReport && state.mapReport.ok ? 'Map paths OK' : 'Map path problem';
    panel.appendChild(note);
  }

  function probeDoors() {
    function tryWalk(r, from, to, name) {
      var ent = { x: from.x, y: from.y, r: r };
      if (circleHits(ent.x, ent.y, ent.r)) return 'START BLOCKED ' + name;
      var stuck = 0;
      for (var i = 0; i < 160; i++) {
        var dx = to.x - ent.x;
        var dy = to.y - ent.y;
        var distLeft = Math.hypot(dx, dy);
        if (distLeft < r + 4) return 'OK ' + name;
        var step = Math.min(2.2, distLeft);
        var beforeX = ent.x;
        var beforeY = ent.y;
        moveCircle(ent, dx / distLeft * step, dy / distLeft * step);
        if (Math.hypot(ent.x - beforeX, ent.y - beforeY) < 0.3) stuck++;
        else stuck = 0;
        if (stuck > 4) return 'STUCK ' + name + ' at ' + Math.round(ent.x) + ',' + Math.round(ent.y);
      }
      return 'SHORT ' + name + ' at ' + Math.round(ent.x) + ',' + Math.round(ent.y);
    }
    function approach(b, side, extra) {
      var spot = doorGeom(b, side).outside;
      if (side === 'n') return { x: spot.x, y: b.y - extra };
      return { x: spot.x, y: b.y + b.h + extra };
    }
    var results = [];
    for (var i = 0; i < buildings.length; i++) {
      var b = buildings[i];
      results.push(tryWalk(9, approach(b, 'n', 18), approach(b, 's', 18), b.name + ' player'));
      results.push(tryWalk(17, approach(b, 'n', 24), approach(b, 's', 24), b.name + ' boss'));
    }
    return results;
  }

  function expose() {
    window.__LC = {
      snapshot: snapshot,
      fast: function (seconds) {
        var step = 1 / 60;
        var left = seconds;
        var guard = 0;
        while (left > 0 && state.mode !== 'over' && guard < 20000) {
          update(step);
          left -= step;
          guard++;
        }
        draw();
        return snapshot();
      },
      map: function () { return state.mapReport; },
      doors: probeDoors,
      setSim: function (v) {
        state.sim = !!v;
        if (!v) mouseDown = false;
      },
      holdShop: function (v) { state.holdShop = !!v; },
      actors: function () {
        return {
          player: { x: Math.round(player.x), y: Math.round(player.y), hp: Math.round(player.hp) },
          waveT: Math.round(state.waveT),
          zombies: state.zombies.map(function (z) {
            return {
              type: z.type,
              x: Math.round(z.x),
              y: Math.round(z.y),
              hp: Math.round(z.hp),
              stuck: Math.round(z.stuckT * 10) / 10,
              see: !!z.see,
              slam: z.slamT > 0 ? Math.round(z.slamT * 100) / 100 : 0
            };
          })
        };
      },
      fx: function () { return { rockets: state.rockets.length, booms: state.booms.length }; },
      center: function () {
        player.x = PLAYER_X;
        player.y = PLAYER_Y;
        cam.x = clamp(PLAYER_X - VIEW_W / 2, 0, WORLD_W - VIEW_W);
        cam.y = clamp(PLAYER_Y - VIEW_H / 2, 0, WORLD_H - VIEW_H);
      },
      log: function () { return state.log; },
      composition: composition,
      upgradeCost: upgradeCost,
      weapons: WDEFS
    };
  }

  function init() {
    canvas = $('game');
    ctx = canvas.getContext('2d');
    canvas.width = VIEW_W;
    canvas.height = VIEW_H;
    hud = $('hud');
    hotbar = $('hotbar');
    hintline = $('hintline');
    banner = $('banner');
    tip = $('tip');
    reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var search = window.location.search || '';
    state.debug = /(?:\?|&)debug=1(?:&|$)/.test(search);
    state.sim = /(?:\?|&)sim=1(?:&|$)/.test(search);
    if (state.sim) state.debug = true;
    loadSave();
    SFX.setMuted(state.mute);
    player = freshPlayer();
    buildMap();
    cam.x = clamp(PLAYER_X - VIEW_W / 2, 0, WORLD_W - VIEW_W);
    cam.y = clamp(PLAYER_Y - VIEW_H / 2, 0, WORLD_H - VIEW_H);
    view.x = cam.x;
    view.y = cam.y;

    $('btn-start').addEventListener('click', startRun);
    $('btn-mute').addEventListener('click', function () { SFX.unlock(); toggleMute(); });
    $('btn-resume').addEventListener('click', resume);
    $('btn-pause-mute').addEventListener('click', function () { SFX.unlock(); toggleMute(); });
    $('btn-quit').addEventListener('click', showTitle);
    $('btn-retry').addEventListener('click', startRun);
    $('btn-title').addEventListener('click', showTitle);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', function (e) { keys[e.code] = false; });
    window.addEventListener('mousemove', aimFromEvent);
    canvas.addEventListener('mousedown', function (e) {
      if (e.button !== 0) return;
      mouseDown = true;
      aimFromEvent(e);
    });
    window.addEventListener('mouseup', function () { mouseDown = false; });
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    window.addEventListener('wheel', function (e) {
      if (state.mode !== 'play') return;
      e.preventDefault();
      cycleWeapon(e.deltaY > 0 ? 1 : -1);
    }, { passive: false });
    window.addEventListener('blur', function () {
      mouseDown = false;
      keys = {};
    });
    window.addEventListener('pointerdown', function () { SFX.unlock(); });
    window.addEventListener('resize', layout);

    initDebug();
    if (state.debug || state.sim) expose();
    showTitle();
    syncMuteLabels();
    draw();
    requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
