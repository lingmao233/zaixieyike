// Six tactile toppings and interactive 2.5D translucent glass shaker jar (盐罐).
const TOPPING_TYPES = [
 {id:'sesame',name:'黑白芝麻',color:'#2a211b',accent:'#f4e3be'},
 {id:'popboba',name:'爆汁爆珠',color:'#ff7a29',accent:'#ffe29a'},
 {id:'tapioca',name:'黑糖珍珠',color:'#381e12',accent:'#9b5e34'},
 {id:'crumble',name:'脆粉块',color:'#d98b2b',accent:'#fff0bd'},
 {id:'glitter',name:'星闪亮片',color:'#a88bff',accent:'#7ef5ff'},
 {id:'seasalt',name:'海盐碎冰',color:'#8ddff7',accent:'#ffffff'}
];

let activeTopping = null;
let toppingItems = [];
let toppingSplatters = [];
let shakerState = {
 x: 326, y: 92, tx: 326, ty: 92,
 active: false, tilt: 0, shakePhase: 0,
 lastEmit: 0, burstUntil: 0, burstType: null
};

let _topSeed = 0;
let _topLastShake = 0, _topLastClink = 0, _topLastPop = 0, _topLastCrumble = 0;
let _topLastPopBleed = 0, _topLastCaramelBleed = 0;
const _emptyFingers = [];
const _topSprites = Object.create(null);
const _isMiniTop = typeof mini !== 'undefined' && mini;
const MAX_TOPPINGS = _isMiniTop ? 90 : 150;
const MAX_SPLATTERS = _isMiniTop ? 28 : 48;

function parseHexRgb(hex) {
 if (!hex) return null;
 let s = String(hex).trim().replace(/^#/, '');
 if (/^[0-9a-fA-F]{3}$/.test(s)) {
  s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
 }
 if (!/^[0-9a-fA-F]{6}$/.test(s)) return null;
 return [
  parseInt(s.slice(0, 2), 16),
  parseInt(s.slice(2, 4), 16),
  parseInt(s.slice(4, 6), 16)
 ];
}

const _popbobaPalette = [
 ['#ff7a29', '#ffe29a'],
 ['#ffb020', '#fff2ae'],
 ['#ff5e8c', '#ffd6e4'],
 ['#f2d9c8', '#ffffff']
];

function _topMeta(id) {
 for (let i = 0; i < TOPPING_TYPES.length; i++) {
  if (TOPPING_TYPES[i].id === id) return TOPPING_TYPES[i];
 }
 return TOPPING_TYPES[0];
}

function _topWake() {
 if (typeof wake === 'function') wake();
}

function _topSfx(name, vol) {
 if (typeof sfx === 'function') {
  try { sfx(name, vol); } catch (_) {}
 }
}

function _topBuzz(str) {
 if (typeof buzz === 'function') {
  try { buzz(str); } catch (_) {}
 }
}

function _topShakeSound(typeId, now) {
 if (now - _topLastShake < 160) return;
 _topLastShake = now;
 if (typeof synthShake === 'function') {
  try { synthShake(typeId); } catch (_) {}
 }
}

function _topClinkSound(now) {
 if (now - _topLastClink < 135) return;
 _topLastClink = now;
 if (typeof synthClink === 'function') {
  try { synthClink(0.28); } catch (_) {}
 }
}

function _topPopSound(now) {
 if (now - _topLastPop < 68) return;
 _topLastPop = now;
 _topSfx('pop', 0.42);
 _topBuzz(0.34);
}

function _topCrumbleSound(now) {
 if (now - _topLastCrumble < 78) return;
 _topLastCrumble = now;
 _topSfx('snap', 0.38);
 _topBuzz(0.3);
}

function _shakerNozzle(x, y, tilt) {
 return {
  x: x + 34 * sin(tilt),
  y: y - 34 * cos(tilt)
 };
}

function _pushTopping(item) {
 if (toppingItems.length >= MAX_TOPPINGS) {
  let dropIdx = 0;
  for (let i = 0; i < toppingItems.length; i++) {
   if (!toppingItems[i].intact && toppingItems[i].z <= 0.1) { dropIdx = i; break; }
  }
  toppingItems.splice(dropIdx, 1);
 }
 toppingItems.push(item);
}

function _pushSplatter(sp) {
 if (toppingSplatters.length >= MAX_SPLATTERS) toppingSplatters.shift();
 toppingSplatters.push(sp);
}

function _makePoly(sides, r, ySquash) {
 const poly = [];
 for (let i = 0; i < sides; i++) {
  const a = TAU * i / sides + range(-0.24, 0.24);
  const rr = r * range(0.68, 1.18);
  poly.push(rr * cos(a), rr * sin(a) * ySquash);
 }
 return poly;
}

function _makeTopping(typeId, x, y, z, vx, vy, vz, scale = 1, intact = true) {
 const meta = _topMeta(typeId);
 let r = 5, color = meta.color, accent = meta.accent, hue = range(0, 360), poly = null, palIdx = -1;
 let vrot = range(-0.14, 0.14);

 if (typeId === 'sesame') {
  const dark = (_topSeed++ % 2 === 0);
  palIdx = dark ? 0 : 1;
  color = dark ? '#261e19' : '#f3e0b8';
  accent = dark ? '#7e6e60' : '#fffaf0';
  r = range(3.3, 4.5) * scale;
  vrot = range(-0.18, 0.18);
 } else if (typeId === 'popboba') {
  palIdx = floor(rand() * _popbobaPalette.length);
  const pair = _popbobaPalette[palIdx];
  color = pair[0];
  accent = pair[1];
  r = range(6.6, 9.0) * scale;
  vrot = range(-0.04, 0.04);
 } else if (typeId === 'tapioca') {
  color = pick(['#341a0f', '#432212', '#2b140b']);
  accent = '#a66838';
  r = range(7.0, 9.4) * scale;
  vrot = range(-0.03, 0.03);
 } else if (typeId === 'crumble') {
  color = pick(['#d98b2b', '#e7a43a', '#c4721a', '#f0be5e']);
  accent = '#fff0bd';
  r = range(6.0, 9.6) * scale;
  poly = _makePoly(5 + floor(rand() * 2), r, 0.86);
  vrot = range(-0.16, 0.16);
 } else if (typeId === 'glitter') {
  color = '#a88bff';
  accent = '#7ef5ff';
  r = range(4.8, 7.6) * scale;
  poly = rand() < 0.62 ? null : _makePoly(6, r, 0.96);
  vrot = range(-0.1, 0.1);
 } else if (typeId === 'seasalt') {
  color = pick(['#8ddff7', '#bceeff', '#eefcff', '#d4f5ff']);
  accent = '#ffffff';
  r = range(4.3, 6.9) * scale;
  poly = _makePoly(4 + floor(rand() * 2), r, 0.82);
  vrot = range(-0.15, 0.15);
 }

 return {
  type: typeId,
  x, y, z,
  vx, vy, vz,
  r,
  rot: rand() * TAU,
  vrot,
  sx: 1, sy: 1, vsx: 0, vsy: 0,
  color, accent, hue,
  age: 0,
  intact,
  poly,
  palIdx,
  phase: rand() * TAU
 };
}

function _getToppingSprite(key) {
 if (typeof makeCanvas !== 'function') return null;
 if (_topSprites[key]) return _topSprites[key];
 try {
  const sz = 52, half = 26, unit = 20;
  const el = makeCanvas(sz, sz);
  el.width = sz;
  el.height = sz;
  const sc = el.getContext('2d');
  sc.translate(half, half);
  sc.scale(unit, unit);
  if (key === 'sesame_0' || key === 'sesame_1') {
   const dark = key === 'sesame_0';
   const seedPath = [-1.2, 0, 'Q', -0.12, -0.78, 1.05, 0, 'Q', -0.12, 0.78, -1.2, 0, 'Z'];
   shape(sc, seedPath, dark ? '#261e19' : '#f3e0b8', 'rgba(20,10,4,0.28)', 0.075);
   oval(sc, -0.18, -0.22, 0.44, 0.14, dark ? '#7e6e60' : '#fffaf0');
  } else if (key.startsWith('popboba_')) {
   const idx = parseInt(key.slice(8), 10);
   const pair = _popbobaPalette[idx];
   if (!pair) return null;
   oval(sc, 0, 0, 1, 1, radial(sc, -0.3, -0.32, 1.28, pair[1], pair[0], pair[0]), 'rgba(255,255,255,0.45)', 0.085);
   oval(sc, 0.24, 0.28, 0.46, 0.28, radial(sc, 0.24, 0.28, 0.48, 'rgba(255,255,240,0.68)', 'rgba(255,255,240,0)'));
   oval(sc, -0.34, -0.36, 0.3, 0.16, 'rgba(255,255,255,0.92)', null, 0, -0.58);
  } else if (key === 'tapioca') {
   oval(sc, 0, 0, 1, 1, radial(sc, -0.28, -0.32, 1.32, '#8b4e28', '#341a0f', '#160804'), 'rgba(130,72,34,0.42)', 0.078);
   oval(sc, 0.22, 0.3, 0.45, 0.24, radial(sc, 0.22, 0.3, 0.46, 'rgba(182,112,56,0.44)', 'rgba(182,112,56,0)'));
   oval(sc, -0.33, -0.35, 0.28, 0.15, 'rgba(255,242,226,0.88)', null, 0, -0.58);
   oval(sc, 0.44, -0.18, 0.11, 0.11, 'rgba(255,232,202,0.52)');
  } else {
   return null;
  }
  _topSprites[key] = el;
  return el;
 } catch (_) {
  return null;
 }
}

function setActiveTopping(id) {
 activeTopping = id || null;
 shakerState.active = false;
 shakerState.burstUntil = 0;
 if (id) {
  shakerState.tx = 320;
  shakerState.ty = 96;
 }
 _topWake();
}

function clearToppings() {
 toppingItems = [];
 toppingSplatters = [];
 shakerState.burstUntil = 0;
 _topWake();
}

function moveShaker(x, y, pouring) {
 shakerState.tx = clamp(x, 60, 380);
 shakerState.ty = clamp(y, 58, 360);
 shakerState.active = !!pouring;
 _topWake();
}

function sprinkleBurst(typeId, cx = 216, cy = 205, count = 14) {
 const now = Date.now();
 const type = typeId || activeTopping || 'sesame';
 shakerState.tx = clamp(cx + 68, 60, 380);
 shakerState.ty = clamp(cy - 86, 58, 360);
 shakerState.burstType = type;
 shakerState.burstUntil = now + 560;
 const n = _shakerNozzle(shakerState.tx, shakerState.ty, -2.18);
 const airy = type === 'glitter' || type === 'sesame';
 const spread = type === 'glitter' ? 68 : type === 'sesame' ? 58 : 48;
 for (let i = 0; i < count; i++) {
  const tx = clamp(cx + range(-spread, spread), 64, 368);
  const ty = clamp(cy + range(-spread * 0.85, spread * 0.85), 72, 356);
  const flight = airy ? range(20, 32) : range(13, 21);
  const sx = n.x + range(-7, 7);
  const sy = n.y + range(-6, 6);
  const vx = (tx - sx) / flight + range(-0.4, 0.4);
  const vy = (ty - sy) / flight + range(-0.35, 0.35);
  const z = range(28, 46);
  const vz = airy ? range(-0.6, 0.35) : range(-1.1, 0.45);
  _pushTopping(_makeTopping(type, sx, sy, z, vx, vy, vz, 1, true));
 }
 _topShakeSound(type, now);
 _topBuzz(0.25);
 _topWake();
}

function hasActiveToppings() {
 if (shakerState.burstUntil > Date.now()) return true;
 if (activeTopping && (shakerState.active || abs(shakerState.x - shakerState.tx) > .1 ||
     abs(shakerState.y - shakerState.ty) > .1 || abs(shakerState.tilt - .12) > .003)) return true;
 for (let i = 0; i < toppingItems.length; i++) {
  const a = toppingItems[i];
  if (a.z > 0.2 || abs(a.vx) + abs(a.vy) > 0.08 || abs(a.vsx) + abs(a.vsy) > 0.03) return true;
  if (abs(1 - a.sx) + abs(1 - a.sy) > 0.03) return true;
 }
 return false;
}

function _confineTopping(a, bagged) {
 const pad = max(3, a.r * 0.72);
 if (!bagged) {
  const lo = 24 + pad, hi = 408 - pad;
  if (a.x < lo) { a.x = lo; if (a.vx < 0) a.vx *= -0.22; }
  else if (a.x > hi) { a.x = hi; if (a.vx > 0) a.vx *= -0.22; }
  if (a.y < lo) { a.y = lo; if (a.vy < 0) a.vy *= -0.22; }
  else if (a.y > hi) { a.y = hi; if (a.vy > 0) a.vy *= -0.22; }
  return;
 }
 if (typeof bounds === 'undefined' || typeof limitX !== 'function') return;
 const top = bounds[0][limitX(a.x)] + pad;
 const right = bounds[1][limitX(a.y)] - pad;
 const bottom = bounds[2][limitX(a.x)] - pad;
 const left = bounds[3][limitX(a.y)] + pad;
 if (a.y < top) { a.y = top; if (a.vy < 0) a.vy *= -0.2; }
 else if (a.y > bottom) { a.y = bottom; if (a.vy > 0) a.vy *= -0.2; }
 if (a.x < left) { a.x = left; if (a.vx < 0) a.vx *= -0.2; }
 else if (a.x > right) { a.x = right; if (a.vx > 0) a.vx *= -0.2; }
}

function updateToppings(now, dt, bagged, pts, sampleSlimeVel) {
 const h = clamp(dt / 16.67, 0.2, 2.2);
 // Direct tracking while pouring, a short time-based ease on approach.
 const ease = shakerState.active ? 1 : 1 - Math.exp(-dt / 38);
 shakerState.x += (shakerState.tx - shakerState.x) * ease;
 shakerState.y += (shakerState.ty - shakerState.y) * ease;

 const pouring = !!(shakerState.active || now < shakerState.burstUntil);
 const targetTilt = pouring ? -2.18 : 0.12;
 shakerState.tilt += (targetTilt - shakerState.tilt) * min(1, 0.22 * h);
 if (pouring) shakerState.shakePhase += dt * 0.045;
 else shakerState.shakePhase *= 0.86 ** h;

 // Live continuous pouring from the tilted cap nozzle.
 if (shakerState.active && activeTopping) {
  const gaps = { sesame: 70, glitter: 82, seasalt: 84, crumble: 112, popboba: 122, tapioca: 132 };
  const counts = { sesame: 2, glitter: 2, seasalt: 2, crumble: 1, popboba: 1, tapioca: 1 };
  const gap = gaps[activeTopping] || 90;
  if (now - shakerState.lastEmit >= gap) {
   shakerState.lastEmit = now;
   const n = _shakerNozzle(shakerState.x, shakerState.y, shakerState.tilt);
   const dirX = sin(shakerState.tilt);
   const dirY = -cos(shakerState.tilt);
   const cnt = counts[activeTopping] || 1;
   for (let i = 0; i < cnt; i++) {
    const spd = range(1.1, 2.7);
    const vx = dirX * spd + range(-0.95, 0.95);
    const vy = dirY * spd + range(-0.85, 0.85) + 0.5;
    const z = range(26, 42);
    const vz = activeTopping === 'glitter' ? range(-0.2, 0.45) : range(0.1, 1.15);
    _pushTopping(_makeTopping(activeTopping, n.x + range(-6, 6), n.y + range(-5, 5), z, vx, vy, vz, 1, true));
   }
   _topShakeSound(activeTopping, now);
  }
 }

 if (!toppingItems.length && !toppingSplatters.length) return;

 for (let i = 0; i < toppingSplatters.length; i++) {
  toppingSplatters[i].age += dt;
 }

 const fingersArr = Array.isArray(pts)
  ? pts
  : (pts && pts.size ? [...pts.values()] : _emptyFingers);

 const spawned = [];
 let anyDead = false;

 for (let i = 0; i < toppingItems.length; i++) {
  const a = toppingItems[i];
  a.age += dt;

  if (a.z > 0) {
   let grav = 0.14, drag = 0.96;
   if (a.type === 'sesame') {
    grav = 0.068; drag = 0.94;
    a.vx += sin(a.age * 0.015 + a.phase) * 0.095 * h;
   } else if (a.type === 'glitter') {
    grav = 0.036; drag = 0.915;
    a.vx += sin(a.age * 0.0088 + a.phase) * 0.165 * h;
    a.vy += cos(a.age * 0.0072 + a.phase) * 0.045 * h;
   } else if (a.type === 'popboba') {
    grav = 0.148; drag = 0.972;
   } else if (a.type === 'tapioca') {
    grav = 0.188; drag = 0.976;
   } else if (a.type === 'crumble') {
    grav = 0.158; drag = 0.96;
   } else if (a.type === 'seasalt') {
    grav = 0.145; drag = 0.966;
   }

   const df = drag ** h;
   a.vx *= df;
   a.vy *= df;
   a.vz += grav * h;
   a.x += a.vx * h;
   a.y += a.vy * h;
   a.z -= a.vz * h;
   a.rot += a.vrot * h;

   if (a.z <= 0) {
    a.z = 0;
    if (a.type === 'popboba') {
     if (a.vz > 2.2) {
      a.z = 0.4;
      a.vz = -a.vz * 0.34;
      a.sx = 1.28; a.sy = 0.72;
      a.vx *= 0.68; a.vy *= 0.68;
     } else {
      a.vz = 0;
      a.sx = 1.2; a.sy = 0.82;
      a.vx *= 0.42; a.vy *= 0.42;
     }
    } else if (a.type === 'tapioca') {
     a.vz = 0;
     a.sx = 1.26; a.sy = 0.74;
     a.vx *= 0.38; a.vy *= 0.38;
     a.vrot *= 0.25;
    } else if (a.type === 'crumble') {
     if (a.vz > 3.1) {
      a.z = 0.3;
      a.vz = -a.vz * 0.16;
      a.vx *= 0.56; a.vy *= 0.56;
     } else {
      a.vz = 0;
      a.vx *= 0.34; a.vy *= 0.34;
      a.vrot *= 0.22;
     }
    } else if (a.type === 'seasalt') {
     a.vz = 0;
     a.vx *= 0.36; a.vy *= 0.36;
     a.vrot *= 0.28;
     _topClinkSound(now);
    } else {
     // sesame & glitter settle softly and adhere directly to slime.
     a.vz = 0;
     a.vx *= 0.32; a.vy *= 0.32;
     a.vrot *= 0.2;
    }
   }
   _confineTopping(a, bagged);
   continue;
  }

  // Landed toppings ride & swirl smoothly along underlying slime flow.
  if (typeof sampleSlimeVel === 'function') {
   const sv = sampleSlimeVel(a.x, a.y);
   if (sv) {
    const couple = (a.type === 'sesame' || a.type === 'glitter') ? 0.42
     : (a.type === 'crumble' || a.type === 'seasalt') ? 0.34 : 0.30;
    a.vx += (sv.vx - a.vx) * couple * h;
    a.vy += (sv.vy - a.vy) * couple * h;
    a.vrot += (sv.vx * 0.015 - sv.vy * 0.012) * h;
   }
  }

  const damp = (a.type === 'sesame' || a.type === 'glitter') ? 0.84 : 0.80;
  a.vx *= damp ** h;
  a.vy *= damp ** h;

  // Kneading / popping / shattering under active fingers.
  for (let fi = 0; fi < fingersArr.length; fi++) {
   const p = fingersArr[fi];
   const dx = a.x - p.x;
   const dy = a.y - p.y;
   const d = hypot(dx, dy) + 0.01;
   if (d > 68) continue;
   const fvx = p.speedX || 0;
   const fvy = p.speedY || 0;
   const fsp = hypot(fvx, fvy);
   const q = clamp(1 - d / 68);
   const dragMul = (a.type === 'sesame' || a.type === 'glitter') ? 0.42 : 0.32;
   a.vx += fvx * q * q * dragMul;
   a.vy += fvy * q * q * dragMul;
   if (d < 34) {
    const push = (1 - d / 34) * (p.depth || 0.4) * 0.55 * h;
    a.vx += (dx / d) * push;
    a.vy += (dy / d) * push;
   }
   a.vrot += (dx * fvy - dy * fvx) * 0.00018 * q;

   if (a.type === 'popboba' && a.intact && d < a.r + 18 && ((p.depth || 0) > 0.34 || fsp > 2.2)) {
    a._dead = true;
    anyDead = true;
    _pushSplatter({
     kind: 'juice',
     x: a.x, y: a.y,
     r: a.r * range(2.15, 2.85),
     rot: rand() * TAU,
     color: a.color,
     accent: a.accent,
     age: 0
    });
    const drops = 3 + floor(rand() * 2);
    for (let k = 0; k < drops; k++) {
     const ang = rand() * TAU;
     const sp = range(1.6, 3.8);
     const dItem = _makeTopping('popboba', a.x + cos(ang) * 4, a.y + sin(ang) * 4, range(2, 5), cos(ang) * sp, sin(ang) * sp, -range(0.4, 1.3), range(0.28, 0.44), false);
     dItem.color = a.color;
     dItem.accent = a.accent;
     dItem.palIdx = a.palIdx;
     spawned.push(dItem);
    }
    _topPopSound(now);
    if (typeof injectColorDrops === 'function' && now - _topLastPopBleed >= 60) {
     const rgb = parseHexRgb(a.color);
     if (rgb) {
      _topLastPopBleed = now;
      try { injectColorDrops(a.x, a.y, rgb, 4, 18); } catch (_) {}
     }
    }
    break;
   }

   if (a.type === 'tapioca' && d < a.r + 22 && ((p.depth || 0) > 0.24 || fsp > 1.2)) {
    // Chewy caramel pearl flattens & streaks glaze — never pops!
    a.sx = max(a.sx, 1.34);
    a.sy = min(a.sy, 0.68);
    if (fsp > 0.8 && rand() < 0.095) {
     _pushSplatter({
      kind: 'caramel',
      x: a.x, y: a.y,
      r: a.r * range(1.25, 1.7),
      rot: Math.atan2(fvy, fvx),
      color: '#4b2410',
      accent: '#b46f38',
      age: 0
     });
     if (typeof injectColorDrops === 'function' && now - _topLastCaramelBleed >= 220) {
      _topLastCaramelBleed = now;
      try { injectColorDrops(a.x, a.y, [96, 46, 20], 2, 14); } catch (_) {}
     }
    }
   }

   if (a.type === 'crumble' && a.intact && d < a.r + 18 && ((p.depth || 0) > 0.36 || fsp > 2.4)) {
    a._dead = true;
    anyDead = true;
    const crumbs = 3 + floor(rand() * 2);
    for (let k = 0; k < crumbs; k++) {
     const ang = rand() * TAU;
     const sp = range(1.2, 3.3);
     const piece = _makeTopping('crumble', a.x + cos(ang) * 3, a.y + sin(ang) * 3, range(1, 3.5), cos(ang) * sp, sin(ang) * sp, -range(0.2, 0.9), range(0.36, 0.54), false);
     piece.color = a.color;
     spawned.push(piece);
    }
    _topCrumbleSound(now);
    break;
   }

   if (a.type === 'seasalt' && a.intact && d < a.r + 16 && ((p.depth || 0) > 0.42 || fsp > 2.8)) {
    a._dead = true;
    anyDead = true;
    const flecks = 3 + floor(rand() * 2);
    for (let k = 0; k < flecks; k++) {
     const ang = rand() * TAU;
     const sp = range(1.1, 2.9);
     const speck = _makeTopping('seasalt', a.x + cos(ang) * 3, a.y + sin(ang) * 3, range(1, 3), cos(ang) * sp, sin(ang) * sp, -range(0.2, 0.7), range(0.32, 0.5), false);
     spawned.push(speck);
    }
    _topClinkSound(now);
    _topBuzz(0.18);
    break;
   }
  }

  if (a._dead) continue;

  // Elastic squash-stretch recovery spring.
  const kSpring = a.type === 'tapioca' ? 0.16 : 0.22;
  const kDamp = a.type === 'tapioca' ? 0.72 : 0.76;
  a.vsx += (1 - a.sx) * kSpring * h;
  a.vsy += (1 - a.sy) * kSpring * h;
  a.vsx *= kDamp ** h;
  a.vsy *= kDamp ** h;
  a.sx = clamp(a.sx + a.vsx * h, 0.55, 1.55);
  a.sy = clamp(a.sy + a.vsy * h, 0.55, 1.55);

  a.x += a.vx * h;
  a.y += a.vy * h;
  a.rot += a.vrot * h;
  a.vrot *= 0.88 ** h;
  _confineTopping(a, bagged);
 }

 if (anyDead) {
  toppingItems = toppingItems.filter(x => !x._dead);
 }
 for (let i = 0; i < spawned.length; i++) _pushTopping(spawned[i]);
}

function _drawToppingItem(c, a, now) {
 const r = a.r;
 const zLift = clamp(a.z, 0, 54);
 const scaleZ = 1 + zLift * 0.0046;
 const shX = 1.6 + zLift * 0.22;
 const shY = 2.2 + zLift * 0.34;
 const shAlpha = clamp(0.32 - zLift * 0.004, 0.12, 0.32);

 c.save();
 c.translate(a.x, a.y);

 // 2.5D contact shadow beneath each particle.
 c.save();
 c.translate(shX, shY);
 c.rotate(a.rot);
 c.scale(a.sx * scaleZ, a.sy * scaleZ);
 c.globalAlpha = a.type === 'glitter' ? shAlpha * 0.55 : shAlpha;
 if (a.type === 'sesame') {
  oval(c, 0, 0, r * 1.15, r * 0.64, 'rgba(34,16,6,0.9)');
 } else if (a.poly) {
  shape(c, a.poly, 'rgba(34,16,6,0.88)');
 } else {
  oval(c, 0, 0, r * 0.94, r * 0.84, 'rgba(34,16,6,0.88)');
 }
 c.restore();

 // Main particle body with elastic squash-stretch & airborne lift scale.
 c.rotate(a.rot);
 c.scale(a.sx * scaleZ, a.sy * scaleZ);

 if (a.type === 'sesame') {
  const spKey = _isMiniTop ? null : (a.color === '#261e19' ? 'sesame_0' : (a.color === '#f3e0b8' ? 'sesame_1' : null));
  const sp = spKey ? _getToppingSprite(spKey) : null;
  if (sp) {
   c.drawImage(sp, -r * 1.3, -r * 1.3, r * 2.6, r * 2.6);
  } else {
   const seedPath = [-r * 1.2, 0, 'Q', -r * 0.12, -r * 0.78, r * 1.05, 0, 'Q', -r * 0.12, r * 0.78, -r * 1.2, 0, 'Z'];
   shape(c, seedPath, a.color, 'rgba(20,10,4,0.28)', 0.5);
   oval(c, -r * 0.18, -r * 0.22, r * 0.44, r * 0.14, a.accent);
  }
 } else if (a.type === 'popboba') {
  c.globalAlpha = a.intact ? 0.92 : 0.84;
  if (_isMiniTop) {
   oval(c, 0, 0, r, r, a.color, 'rgba(255,255,255,0.45)', 0.7);
   oval(c, r * 0.22, r * 0.26, r * 0.42, r * 0.26, a.accent);
   oval(c, -r * 0.34, -r * 0.36, r * 0.3, r * 0.16, 'rgba(255,255,255,0.92)', null, 0, -0.58);
  } else {
   const canSprite = typeof a.palIdx === 'number' && a.palIdx >= 0 && _popbobaPalette[a.palIdx] && _popbobaPalette[a.palIdx][0] === a.color;
   const sp = canSprite ? _getToppingSprite('popboba_' + a.palIdx) : null;
   if (sp) {
    c.drawImage(sp, -r * 1.3, -r * 1.3, r * 2.6, r * 2.6);
   } else {
    oval(c, 0, 0, r, r, radial(c, -r * 0.3, -r * 0.32, r * 1.28, a.accent, a.color, a.color), 'rgba(255,255,255,0.45)', 0.7);
    // Warm internal caustic glow opposite the light source.
    oval(c, r * 0.24, r * 0.28, r * 0.46, r * 0.28, radial(c, r * 0.24, r * 0.28, r * 0.48, 'rgba(255,255,240,0.68)', 'rgba(255,255,240,0)'));
    oval(c, -r * 0.34, -r * 0.36, r * 0.3, r * 0.16, 'rgba(255,255,255,0.92)', null, 0, -0.58);
   }
  }
 } else if (a.type === 'tapioca') {
  if (_isMiniTop) {
   oval(c, 0, 0, r, r, a.color, 'rgba(130,72,34,0.48)', 0.65);
   oval(c, r * 0.2, r * 0.26, r * 0.42, r * 0.22, 'rgba(182,112,56,0.42)');
   oval(c, -r * 0.33, -r * 0.35, r * 0.28, r * 0.15, 'rgba(255,242,226,0.88)', null, 0, -0.58);
   oval(c, r * 0.44, -r * 0.18, r * 0.11, r * 0.11, 'rgba(255,232,202,0.52)');
  } else {
   const sp = _getToppingSprite('tapioca');
   if (sp) {
    c.drawImage(sp, -r * 1.3, -r * 1.3, r * 2.6, r * 2.6);
   } else {
    oval(c, 0, 0, r, r, radial(c, -r * 0.28, -r * 0.32, r * 1.32, '#8b4e28', a.color, '#160804'), 'rgba(130,72,34,0.42)', 0.65);
    oval(c, r * 0.22, r * 0.3, r * 0.45, r * 0.24, radial(c, r * 0.22, r * 0.3, r * 0.46, 'rgba(182,112,56,0.44)', 'rgba(182,112,56,0)'));
    oval(c, -r * 0.33, -r * 0.35, r * 0.28, r * 0.15, 'rgba(255,242,226,0.88)', null, 0, -0.58);
    oval(c, r * 0.44, -r * 0.18, r * 0.11, r * 0.11, 'rgba(255,232,202,0.52)');
   }
  }
 } else if (a.type === 'crumble') {
  shape(c, a.poly, _isMiniTop ? a.color : lin(c, -r, -r, r, r, a.accent, a.color, '#7a410b'), 'rgba(72,36,8,0.45)', 0.7);
  if (a.poly.length >= 6) {
   shape(c, [a.poly[0], a.poly[1], a.poly[2], a.poly[3], a.poly[4], a.poly[5]], null, 'rgba(255,246,204,0.82)', 1.1);
  }
 } else if (a.type === 'glitter') {
  const hue = (a.hue + now * 0.085 + a.rot * 48) % 360;
  const colA = 'hsl(' + Math.round(hue) + ',92%,78%)';
  const colB = 'hsl(' + Math.round((hue + 74) % 360) + ',95%,72%)';
  const glint = 0.68 + 0.32 * sin(now * 0.011 + a.phase * 4);
  c.globalAlpha = glint;
  if (a.poly) {
   shape(c, a.poly, _isMiniTop ? colA : lin(c, -r, -r, r, r, colA, '#ffffff', colB), 'rgba(255,255,255,0.75)', 0.55);
  } else {
   const s = r * 1.12;
   shape(c, [0, -s, s * 0.28, -s * 0.28, s, 0, s * 0.28, s * 0.28, 0, s, -s * 0.28, s * 0.28, -s, 0, -s * 0.28, -s * 0.28, 'Z'], _isMiniTop ? colA : lin(c, -s, -s, s, s, colA, '#ffffff', colB));
  }
  oval(c, 0, 0, r * 0.22, r * 0.22, '#ffffff');
 } else if (a.type === 'seasalt') {
  c.globalAlpha = 0.88;
  shape(c, a.poly, _isMiniTop ? a.color : lin(c, -r, -r, r, r, '#ffffff', a.color, '#5bb9db'), 'rgba(235,253,255,0.9)', 0.75);
  if (a.poly.length >= 6) {
   shape(c, [a.poly[0], a.poly[1], 0, 0, a.poly[4], a.poly[5]], null, 'rgba(255,255,255,0.72)', 0.75);
   shape(c, [a.poly[0], a.poly[1], a.poly[2], a.poly[3]], null, 'rgba(255,255,255,0.95)', 1.1);
  }
 }

 c.restore();
}

function drawToppings(c, now) {
 if (!toppingSplatters.length && !toppingItems.length) return;

 // Layer 1: glossy juice puddles and caramelized glaze trails.
 for (let i = 0; i < toppingSplatters.length; i++) {
  const s = toppingSplatters[i];
  const fade = clamp(s.age / 120);
  c.save();
  c.translate(s.x, s.y);
  c.rotate(s.rot);
  if (s.kind === 'caramel') {
   c.globalAlpha = 0.26 * fade;
   oval(c, 0, 0, s.r * 1.45, s.r * 0.56, '#441f0c');
   c.globalAlpha = 0.42 * fade;
   oval(c, -s.r * 0.14, -s.r * 0.06, s.r * 0.96, s.r * 0.36, '#8d4c20');
   c.globalAlpha = 0.48 * fade;
   oval(c, -s.r * 0.28, -s.r * 0.14, s.r * 0.48, s.r * 0.14, 'rgba(255,228,188,0.8)');
  } else {
   c.globalAlpha = 0.42 * fade;
   oval(c, 0, 0, s.r, s.r * 0.88, s.color);
   c.globalAlpha = 0.36 * fade;
   oval(c, -s.r * 0.14, -s.r * 0.14, s.r * 0.66, s.r * 0.58, s.accent);
   c.globalAlpha = 0.68 * fade;
   oval(c, s.r * 0.72, s.r * 0.18, s.r * 0.2, s.r * 0.16, s.color);
   oval(c, -s.r * 0.64, -s.r * 0.34, s.r * 0.16, s.r * 0.14, s.color);
   oval(c, -s.r * 0.28, -s.r * 0.3, s.r * 0.32, s.r * 0.14, 'rgba(255,255,255,0.72)', null, 0, -0.5);
  }
  c.restore();
 }

 // Layer 2: settled items adhered to slime, then airborne pieces above them.
 for (let pass = 0; pass < 2; pass++) {
  for (let i = 0; i < toppingItems.length; i++) {
   const a = toppingItems[i];
   const air = a.z > 0.2;
   if ((pass === 0 && air) || (pass === 1 && !air)) continue;
   _drawToppingItem(c, a, now);
  }
 }
}

function _drawShakerContents(t, typeId, now) {
 // Deterministic grid-jittered miniature particles filling ~65% of the bottle.
 const count = typeId === 'sesame' ? 42 : (typeId === 'glitter' || typeId === 'seasalt') ? 28 : 18;
 for (let i = 0; i < count; i++) {
  const u = ((i * 53 + 17) % 100) / 100;
  const v = ((i * 37 + 11) % 100) / 100;
  const px = -16 + u * 32;
  const py = -1 + v * 28;
  const rot = (i * 1.7) % TAU;
  if (typeId === 'sesame') {
   oval(t, px, py, 2.3, 1.35, i % 2 === 0 ? '#261e19' : '#f4e3be', null, 0, rot);
  } else if (typeId === 'popboba') {
   const pair = _popbobaPalette[i % _popbobaPalette.length];
   oval(t, px, py, 4.3, 4.3, radial(t, px - 1.3, py - 1.4, 5, pair[1], pair[0]));
   oval(t, px - 1.5, py - 1.5, 1.1, 0.7, 'rgba(255,255,255,0.86)');
  } else if (typeId === 'tapioca') {
   oval(t, px, py, 4.5, 4.5, radial(t, px - 1.4, py - 1.4, 5.2, '#8b4e28', '#33190d', '#160804'));
   oval(t, px - 1.5, py - 1.5, 1.1, 0.65, 'rgba(255,240,220,0.75)');
  } else if (typeId === 'crumble') {
   rect(t, px - 3.2, py - 2.6, 6.4, 5.2, 1.4, i % 2 ? '#e39a32' : '#c6741c', 'rgba(92,46,10,0.35)', 0.5);
  } else if (typeId === 'glitter') {
   const hue = Math.round((i * 41 + now * 0.06) % 360);
   const s = 3.2;
   local(t, px, py, rot, () => {
    shape(t, [0, -s, s * 0.3, -s * 0.3, s, 0, s * 0.3, s * 0.3, 0, s, -s * 0.3, s * 0.3, -s, 0, -s * 0.3, -s * 0.3, 'Z'], 'hsl(' + hue + ',92%,76%)');
   });
  } else if (typeId === 'seasalt') {
   local(t, px, py, rot, () => {
    rect(t, -2.8, -2.2, 5.6, 4.4, 0.9, i % 2 ? '#d7f6ff' : '#96e4fa', 'rgba(255,255,255,0.85)', 0.55);
   });
  }
 }
}

function drawShaker(t, now) {
 if (!activeTopping && now >= shakerState.burstUntil) return;
 const typeId = (now < shakerState.burstUntil && shakerState.burstType) ? shakerState.burstType : activeTopping;
 const meta = _topMeta(typeId);
 const pouring = !!(shakerState.active || now < shakerState.burstUntil);
 const jX = pouring ? sin(shakerState.shakePhase * 1.9) * 3.8 : 0;
 const jY = pouring ? cos(shakerState.shakePhase * 2.5) * 4.6 : 0;
 const drawTilt = shakerState.tilt + (pouring ? sin(shakerState.shakePhase * 2.2) * 0.09 : 0);

 // Soft cast shadow onto the squishy / pouch below the floating shaker.
 t.save();
 oval(
  t,
  shakerState.x + jX + 12,
  shakerState.y + jY + 34,
  24, 10,
  radial(t, shakerState.x + jX + 12, shakerState.y + jY + 34, 24, 'rgba(34,16,6,0.28)', 'rgba(34,16,6,0)')
 );

 t.translate(shakerState.x + jX, shakerState.y + jY);
 t.rotate(drawTilt);

 // Rounded 2.5D glass jar body (offset shadow rect avoids expensive shadowBlur per frame).
 rect(t, -20, -10, 46, 52, 11, 'rgba(28,16,10,0.16)');
 rect(t, -23, -17, 46, 52, 11, lin(t, -23, -17, 23, 35, 'rgba(245,252,255,0.68)', 'rgba(214,234,244,0.32)', 'rgba(242,250,255,0.58)'));

 // Fill visible topping particles inside bottle cavity (~65% height).
 t.save();
 t.beginPath();
 t.moveTo(-12, -14);
 t.lineTo(12, -14);
 t.quadraticCurveTo(20, -14, 20, -6);
 t.lineTo(20, 24);
 t.quadraticCurveTo(20, 32, 12, 32);
 t.lineTo(-12, 32);
 t.quadraticCurveTo(-20, 32, -20, 24);
 t.lineTo(-20, -6);
 t.quadraticCurveTo(-20, -14, -12, -14);
 t.closePath();
 t.clip();
 _drawShakerContents(t, typeId, now);
 // Thick bottom glass refraction base.
 rect(t, -23, 25, 46, 10, 4, lin(t, 0, 25, 0, 35, 'rgba(255,255,255,0.22)', 'rgba(182,216,232,0.58)', 'rgba(255,255,255,0.72)'));
 t.restore();

 // Cute ivory paper label band with Chinese topping name.
 rect(t, -21, -2, 42, 17, 2.5, lin(t, -21, -2, 21, 15, '#fffdf5', '#f2e6cf'), 'rgba(156,120,76,0.55)', 0.75);
 rect(t, -18.5, 0.2, 37, 12.6, 1.4, null, 'rgba(196,158,108,0.42)', 0.55);
 t.save();
 t.fillStyle = '#3d281c';
 t.font = 'bold 8px "PingFang SC","Microsoft YaHei",sans-serif';
 t.textAlign = 'center';
 t.textBaseline = 'middle';
 t.fillText(meta.name, 0, 6.8);
 t.restore();

 // Glass wall specular highlights & subtle outline.
 rect(t, -23, -17, 46, 52, 11, null, 'rgba(255,255,255,0.82)', 1.25);
 rect(t, -19.5, -13, 6.5, 41, 3.2, lin(t, -19.5, 0, -13, 0, 'rgba(255,255,255,0.68)', 'rgba(255,255,255,0.12)'));
 rect(t, 13.5, -11, 3.2, 38, 1.6, lin(t, 13.5, 0, 16.7, 0, 'rgba(255,255,255,0.06)', 'rgba(255,255,255,0.48)'));

 // Brushed silver dome cap & knurled collar ring (top holes align with y=-34 nozzle).
 rect(t, -16.5, -24, 33, 8.5, 2.5, lin(t, -16.5, -24, 16.5, -24, '#8d9299', '#eff3f6', '#b8bec5', '#6e737a'), 'rgba(62,68,74,0.45)', 0.7);
 for (let x = -13; x <= 13; x += 3.25) {
  shape(t, [x, -23, x, -16.5], null, 'rgba(72,78,86,0.28)', 0.65);
 }
 oval(t, 0, -24.5, 16.2, 10.2, lin(t, -14, -34, 14, -20, '#f7fafc', '#c7cdd4', '#7f868e'), 'rgba(255,255,255,0.8)', 0.8);
 // Flat brushed top perforation disc with 7 shaker holes.
 oval(t, 0, -32.2, 12.2, 4.6, lin(t, -12, -32.2, 12, -32.2, '#b9c0c8', '#eef2f5', '#9ba2ab'), 'rgba(78,84,92,0.4)', 0.6);
 const holePts = [[0, 0], [-5, -1.3], [5, -1.3], [-5.8, 1.4], [5.8, 1.4], [-1.8, -2.2], [2.1, 2.1]];
 for (let i = 0; i < holePts.length; i++) {
  oval(t, holePts[i][0], -32.2 + holePts[i][1], 1.15, 0.85, '#3b4046');
 }

 // Pouring feedback: crisp radial shake lines and falling highlight arc.
 if (pouring) {
  const pulse = 0.55 + 0.45 * sin(now * 0.028);
  t.save();
  t.strokeStyle = 'rgba(255,248,224,' + (0.65 + pulse * 0.25) + ')';
  t.lineWidth = 1.8;
  t.lineCap = 'round';
  for (let side of [-1, 1]) {
   for (let k = 0; k < 2; k++) {
    const off = 29 + k * 5 + pulse * 2.5;
    t.beginPath();
    t.arc(0, 8, off, side > 0 ? -0.35 : Math.PI - 0.15, side > 0 ? 0.15 : Math.PI + 0.35);
    t.stroke();
   }
  }
  t.strokeStyle = 'rgba(255,255,255,0.52)';
  t.lineWidth = 1.4;
  if (typeof t.setLineDash === 'function') t.setLineDash([3, 4]);
  for (let i = -1; i <= 1; i++) {
   t.beginPath();
   t.moveTo(i * 4.5, -35);
   t.quadraticCurveTo(i * 8, -47 - pulse * 5, i * 11, -59 - pulse * 7);
   t.stroke();
  }
  t.restore();
 }

 t.restore();
}
