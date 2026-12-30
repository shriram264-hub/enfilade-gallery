// The 3D walk through all the rooms
const WALK = (() => {
const $ = i => document.getElementById(i), view = $('view'), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const HW = 6, HT = 5, DW = 1.8, DH = 3.7, EYE = 1.65, MID = 2.15, THICK = .4, Z = [4, ...ROOMS.map((_, i) => -10 * (i + 1))], END = Z[ROOMS.length], DOORS = ROOMS.slice(1).map((_, i) => i + 1); // room edges along z
let gl = null, scene, cam, dirty = true, focus = -1, last = 0, path = null, live = false, look3 = null;
const me = { x: 0, z: 3, y: EYE, yaw: 0, pitch: .02 }, look = { yaw: 0, pitch: .02 }, off = { x: 0, y: 0 }, arts = [], keys = new Set();

const tex = a => { const t = new THREE.CanvasTexture(a); t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy()); return t; };
const plane = (g, w, h, mat, x, y, z, ry = 0, rx = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); g.add(m); return m; };

// A wall with its lighting painted in: pools of light and frame shadows for the works that hang on it.
function wall(g, w, x, z, ry, color, door) {
  const K = 80, a = mk(w * K, HT * K), c = a.getContext('2d'), W = a.width, H = a.height, base = hex(color), ax = [Math.cos(ry), -Math.sin(ry)];
  c.fillStyle = color; c.fillRect(0, 0, W, H); c.fillStyle = fillG(c, 0, 0, 0, H, base[0] > 200 ? ['rgba(150,60,0,.42)', 'rgba(170,80,0,.12)', 'rgba(150,60,0,.3)'] : ['rgba(20,0,20,.5)', 'rgba(20,0,20,.2)', 'rgba(20,0,20,.42)']); c.fillRect(0, 0, W, H);
  const here = WORKS.filter(k => Math.abs(k.r - ry) < .01 && (ry ? Math.abs(k.x - x) < .1 && Math.abs(k.z - z) < w / 2 : Math.abs(k.z - z) < .1));
  for (const k of here) {
    const u = (w / 2 + (k.x - x) * ax[0] + (k.z - z) * ax[1]) * K, y = (HT - MID) * K, rx = (k.w * .5 + 1.35) * K, ryy = 2.5 * K;
    c.save(); c.translate(u, y - .25 * K); c.scale(rx, ryy); const q = c.createRadialGradient(0, -.1, 0, 0, 0, 1), L = base.map(v => v * .85 + 62); q.addColorStop(0, css(L, .95)); q.addColorStop(.5, css(L, .6)); q.addColorStop(1, css(L, 0)); c.fillStyle = q; c.fillRect(-1, -1, 2, 2); c.restore();
    c.save(); c.shadowColor = 'rgba(15,0,10,.75)'; c.shadowBlur = 20; c.shadowOffsetY = 15; c.fillStyle = '#200'; c.fillRect(u - k.w * K / 2, y - k.h * K / 2, k.w * K, k.h * K); c.restore();
  }
  if (x === 0 && z === Z[0]) { c.fillStyle = '#fbeee4'; c.textAlign = 'center'; c.font = '110px Caprasimo,Georgia,serif'; c.fillText('Enfilade gallery', W / 2, H * .5); }
  c.fillStyle = 'rgba(25,8,14,.75)'; c.fillRect(0, H - 14, W, 14);
  if (door) { c.fillStyle = '#efe6d8'; const q = 9; c.fillRect((w / 2 - DW) * K - q, (HT - DH) * K - q, DW * 2 * K + 2 * q, H); c.clearRect((w / 2 - DW) * K, (HT - DH) * K, DW * 2 * K, H); }
  plane(g, w, HT, new THREE.MeshBasicMaterial({ map: tex(a), alphaTest: door ? .5 : 0 }), x, HT / 2, z, ry);
}

function build() {
  gl = new THREE.WebGLRenderer({ canvas: view, antialias: true }); gl.setPixelRatio(Math.min(2, devicePixelRatio)); scene = new THREE.Scene(); scene.background = new THREE.Color('#2a1218'); cam = new THREE.PerspectiveCamera(60, 1, .05, 120); cam.rotation.order = 'YXZ';
  const g = new THREE.Group(), flat = c => new THREE.MeshBasicMaterial({ color: c });
  ROOMS.forEach((r, i) => {
    const a = Z[i] - (i ? THICK : 0), b = Z[i + 1], len = a - b, mid = (a + b) / 2;
    wall(g, len, -HW, mid, r90, r.wall); wall(g, len, HW, mid, -r90, r.wall); wall(g, HW * 2, 0, b, 0, r.wall, i < ROOMS.length - 1); wall(g, HW * 2, 0, a, Math.PI, r.wall, i > 0);
    const cc = mk(256, 256), c = cc.getContext('2d'); c.fillStyle = fillG(c, 0, 0, 256, 0, ['#8d8078', '#d9cfc2', '#8d8078']); c.fillRect(0, 0, 256, 256); c.fillStyle = '#fffaf0'; c.fillRect(76, 30, 104, 196); c.strokeStyle = '#a89c90'; c.lineWidth = 2; for (let k = 1; k < 5; k++) { c.beginPath(); c.moveTo(76, 30 + k * 39); c.lineTo(180, 30 + k * 39); c.stroke(); } c.strokeRect(76, 30, 104, 196);
    plane(g, HW * 2, len, new THREE.MeshBasicMaterial({ map: tex(cc) }), 0, HT, mid, 0, r90);
    // bench, set off the centre line so the view stays open
    const bz = mid + (i ? 0 : -1), bx = i % 2 ? -2.6 : 2.6, top = new THREE.MeshBasicMaterial({ color: '#c98f5a' }), side = flat('#7d4c2c'); const box = (w, h, d, x, y, z, ms) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), ms); m.position.set(x, y, z); g.add(m); };
    box(.55, .09, 2.2, bx, .45, bz, [side, side, top, side, side, side]); box(.45, .4, .08, bx, .2, bz - .85, flat('#4a2a1a')); box(.45, .4, .08, bx, .2, bz + .85, flat('#4a2a1a'));
    if (i < ROOMS.length - 1) { const jm = flat('#cfc3b2'); plane(g, THICK, DH, jm, -DW, DH / 2, b - THICK / 2, r90); plane(g, THICK, DH, jm, DW, DH / 2, b - THICK / 2, -r90); plane(g, DW * 2, THICK, flat('#a89c8c'), 0, DH, b - THICK / 2, 0, r90); }
  });
  WORKS.forEach((k, i) => {
    const n = [Math.sin(k.r), Math.cos(k.r)], a = new THREE.Group(); a.position.set(k.x, MID, k.z); a.rotation.y = k.r; g.add(a);
    const f = .06, dark = i % 3 === 1; const s = c => flat(c), M = dark ? ['#1a1212', '#1a1212', '#4a3a36', '#0c0808', '#2a1e1c', '#000'] : ['#a87a3a', '#a87a3a', '#f3d28c', '#6b4517', '#d3a556', '#000'];
    const fr = new THREE.Mesh(new THREE.BoxGeometry(k.w + f * 2, k.h + f * 2, .09), M.map(s)); fr.position.z = .046; a.add(fr);
    k.tex = tex(k.canvas); const m = new THREE.Mesh(new THREE.PlaneGeometry(k.w, k.h), new THREE.MeshBasicMaterial({ map: k.tex })); m.position.z = .096; m.userData.i = i; a.add(m); arts.push(m);
    const lc = mk(260, 150), c = lc.getContext('2d'); c.fillStyle = '#f7f2e8'; c.fillRect(0, 0, 260, 150); c.fillStyle = '#2a1c1e'; c.font = '600 21px "Instrument Sans",sans-serif'; c.fillText(k.t, 14, 40, 232); c.fillStyle = '#9a898a'; for (let q = 0; q < 4; q++) c.fillRect(14, 62 + q * 18, 226 - q * 23, 5); const lp = new THREE.Mesh(new THREE.PlaneGeometry(.36, .21), new THREE.MeshBasicMaterial({ map: tex(lc) })); lp.position.set(k.w / 2 + .38, -k.h / 2 + .3, .012); a.add(lp);
  });
  scene.add(g); const mir = g.clone(); mir.scale.y = -1; scene.add(mir); // polished floor: a mirrored room under a translucent one
  const L = Z[0] - END, fc = mk(768, 2048), c = fc.getContext('2d'), R = rng(3), bw = 768 / 32; for (let i = 0; i < 32; i++) { let y = -R() * 300; while (y < 2048) { const l = R.r(130, 330), t = R(); c.fillStyle = css(ramp([hex('#8a5a3a'), hex('#a87048'), hex('#bd8658')], t)); c.fillRect(i * bw, y, bw, l); c.fillStyle = '#4a2a1a90'; c.fillRect(i * bw, y, bw, 1.5); c.fillRect(i * bw, y, 1, l); y += l; } }
  c.fillStyle = fillG(c, 0, 0, 768, 0, ['rgba(30,8,10,.55)', 'rgba(30,8,10,0)', 'rgba(30,8,10,0)', 'rgba(30,8,10,.55)']); c.fillRect(0, 0, 768, 2048);
  plane(scene, HW * 2, L, new THREE.MeshBasicMaterial({ map: tex(fc), transparent: true, opacity: .8 }), 0, 0, (Z[0] + END) / 2, 0, -r90);
  }

function size() { if (!gl) return; const w = innerWidth, h = innerHeight; if (!w || !h) return; gl.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 74 : 60; if (focus >= 0) { const s = stand(focus); path = null; me.x = s.x; me.z = s.z; } dirty = true; }
// The part of the screen the label leaves free
function free() { const w = innerWidth, h = innerHeight, b = $('plate').getBoundingClientRect(); return w <= 600 || w < h ? { x: w / 2, y: (b.top + 62) / 2, w: w - 24, h: Math.max(120, b.top - 86) } : { x: (b.right + w) / 2, y: h / 2, w: w - b.right - 60, h: h - 100 }; }
function stand(i) { const k = WORKS[i], f = free(), T = Math.tan(cam.fov * Math.PI / 360) * 2, d = clamp(Math.max((k.h + .2) / T * innerHeight / f.h, (k.w + .2) / T * innerHeight / f.w), 1.6, k.r ? 10.8 : 9); return { x: k.x + Math.sin(k.r) * d, z: k.z + Math.cos(k.r) * d, yaw: k.r, ox: innerWidth / 2 - f.x, oy: innerHeight / 2 - f.y, pitch: 0 }; }
const roomOf = z => { const i = DOORS.findIndex(i => z > Z[i] - .2); return i < 0 ? ROOMS.length - 1 : i; };

function walk(x, z, yaw, pitch) {
  if (still) { me.x = x; me.z = z; look.yaw = me.yaw = yaw ?? look.yaw; look.pitch = me.pitch = pitch ?? 0; path = null; dirty = true; return; }
  const p = [new THREE.Vector3(me.x, 0, me.z)], a = roomOf(me.z), b = roomOf(z), s = Math.sign(b - a);
  for (let r = a; r !== b; r += s) { const d = Z[Math.max(r, r + s)] - THICK / 2; p.push(new THREE.Vector3(0, 0, d + s * .9), new THREE.Vector3(0, 0, d - s * .9)); }
  p.push(new THREE.Vector3(x, 0, z)); const len = p.reduce((q, v, i) => i ? q + v.distanceTo(p[i - 1]) : 0, 0); if (len < .02) { path = null; if (yaw != null) { look.yaw = near(yaw); look.pitch = pitch; } return; }
  path = { c: new THREE.CatmullRomCurve3(p, false, 'centripetal'), t: 0, T: clamp(.7 + len * .16, .9, 6.5), yaw, pitch: pitch ?? 0, far: a !== b };
}
const near = y => y + Math.round((me.yaw - y) / TAU) * TAU;

function visit(i) {
  focus = (i + WORKS.length) % WORKS.length; const k = WORKS[focus]; $('hello').hidden = true; $('label').hidden = false; $('lt').textContent = k.t; $('lm').textContent = k.m; if (!gl) return; const s = stand(focus); walk(s.x, s.z, s.yaw, s.pitch); dirty = true;
}
function leave(stay) { if (focus < 0) return; const k = WORKS[focus]; focus = -1; $('hello').hidden = false; $('label').hidden = true; dirty = true; if (!stay && gl) { const a = roomOf(k.z + Math.cos(k.r)); walk(0, k.r ? k.z + 3 : Math.min(Z[a] - 1.5, k.z + 9), 0, .02); } }

function tick(now) {
  if (!live) return; requestAnimationFrame(tick); const dt = Math.min(.05, (now - last) / 1000); last = now; if ($('viewer').open) return;
  if (path) { path.t = Math.min(1, path.t + dt / path.T); const e = path.t * path.t * (3 - 2 * path.t), p = path.c.getPointAt(e); if (path.yaw != null) { if (path.far && path.t < .62) { const d = path.c.getTangentAt(e); look.yaw = near(Math.atan2(-d.x, -d.z)); look.pitch = 0; } else { look.yaw = near(path.yaw); look.pitch = path.pitch; } } me.x = p.x; me.z = p.z; if (path.t === 1) path = null; dirty = true; }
  const on = (...k) => k.some(q => keys.has(q)) ? 1 : 0, f = on('ArrowUp', 'w') - on('ArrowDown', 's'), s = on('d') - on('a'), r = on('ArrowLeft') - on('ArrowRight');
  if (f || s || r) { if (focus >= 0) leave(true); path = null; look.yaw += r * dt * 1.7; const v = 3.4 * dt; step(-Math.sin(me.yaw) * f * v + Math.cos(me.yaw) * s * v, -Math.cos(me.yaw) * f * v - Math.sin(me.yaw) * s * v); dirty = true; }
  const q = still ? 1 : 1 - Math.exp(-dt * 6), T = focus >= 0 ? stand(focus) : { ox: innerWidth > 600 && innerWidth < 1300 && innerWidth > innerHeight ? innerWidth / 2 - free().x : 0, oy: 0 }, m = [look.yaw - me.yaw, look.pitch - me.pitch, (T.ox - off.x) / 400, (T.oy - off.y) / 400, (focus >= 0 ? MID : EYE) - me.y];
  if (m.some(v => Math.abs(v) > .0004)) { me.yaw += m[0] * q; me.pitch += m[1] * q; me.y += m[4] * q; off.x += (T.ox - off.x) * q; off.y += (T.oy - off.y) * q; dirty = true; }
  if (!dirty) return; dirty = false; cam.position.set(me.x, me.y, me.z); cam.rotation.set(me.pitch, me.yaw, 0); cam.setViewOffset(innerWidth, innerHeight, off.x, off.y, innerWidth, innerHeight); gl.render(scene, cam);
}
function step(dx, dz) { const wallAt = z => DOORS.some(i => z < Z[i] + .5 && z > Z[i] - THICK - .5); const x = clamp(me.x + dx, -HW + .6, HW - .6); if (!wallAt(me.z) || Math.abs(x) < DW - .3) me.x = x; const z = clamp(me.z + dz, END + .8, Z[0] - .6); if (!wallAt(z) || Math.abs(me.x) < DW - .3) me.z = z; }

// Pointing: which picture or patch of floor is under the cursor, if no wall is in the way
function pick(e) {
  const rc = new THREE.Raycaster(); rc.setFromCamera({ x: e.clientX / innerWidth * 2 - 1, y: 1 - e.clientY / innerHeight * 2 }, cam); const o = rc.ray.origin, d = rc.ray.direction;
  const open = p => { for (const i of DOORS) for (const z of [Z[i], Z[i] - THICK]) { const t = (z - o.z) / d.z, D = p.distanceTo(o); if (t > 0 && t < D - .15) { const x = o.x + d.x * t, y = o.y + d.y * t; if (Math.abs(x) > DW || y > DH) return false; } } return true; };
  const h = rc.intersectObjects(arts)[0]; if (h && open(h.point)) return { i: h.object.userData.i };
  if (d.y < 0) { const p = o.clone().addScaledVector(d, -o.y / d.y); if (Math.abs(p.x) < HW && p.z < Z[0] && p.z > END && open(p)) return { p }; } return null;
}
let drag = null;
view.addEventListener('pointerdown', e => { if (!gl) return; view.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, yaw: look.yaw, pitch: look.pitch, far: false }; });
view.addEventListener('pointermove', e => { if (!gl) return; if (!drag) { if (e.pointerType === 'mouse') view.classList.toggle('over', pick(e)?.i != null); return; } const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.far && Math.hypot(dx, dy) < 7) return; if (!drag.far) { drag.far = true; view.classList.add('drag'); path = null; } look.yaw = drag.yaw + dx * .0042; look.pitch = clamp(drag.pitch + dy * .0036, -.7, .7); });
const drop = e => { view.classList.remove('drag'); const d = drag; drag = null; if (!d || d.far || e.type !== 'pointerup') return; const h = pick(e); if (!h) return; if (h.i != null) return h.i === focus ? null : visit(h.i); leave(true); let x = clamp(h.p.x, -HW + .8, HW - .8), z = clamp(h.p.z, END + 1, Z[0] - .8); if (DOORS.some(i => Math.abs(z - Z[i] + .2) < .9)) x = clamp(x, -1.2, 1.2); walk(x, z); };
view.addEventListener('pointerup', drop); view.addEventListener('pointercancel', drop);
addEventListener('keydown', e => { if (!live || $('viewer').open || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (k === 'Escape') return focus >= 0 ? leave() : close(); if (focus >= 0 && (k === 'ArrowLeft' || k === 'ArrowRight')) { e.preventDefault(); return visit(focus + (k === 'ArrowRight' ? 1 : -1)); } if (/^(Arrow.*|[wasd])$/.test(k)) { keys.add(k); e.preventDefault(); } });
addEventListener('keyup', e => keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key)); addEventListener('blur', () => keys.clear()); addEventListener('resize', size);


$('tour').onclick = () => visit(0); $('next').onclick = () => visit(focus + 1); $('prev').onclick = () => visit(focus - 1); $('leave').onclick = () => leave(); $('open').onclick = () => look3(focus); $('out').onclick = () => close();
function close() { live = false; keys.clear(); $('walk').hidden = true; document.body.classList.remove('lock'); }
function open(show) {
  look3 = show; $('walk').hidden = false; document.body.classList.add('lock');
  const go = () => { if ($('walk').hidden) return; try { if (!gl) build(); } catch (e) { console.error(e); gl = null; $('hint').textContent = 'This browser cannot draw the 3D rooms. Every picture is on the main page.'; $('tour').hidden = true; return; } live = true; dirty = true; last = performance.now(); size(); requestAnimationFrame(tick); view.focus({ preventScroll: true }); };
  Promise.race([document.fonts.load('110px Caprasimo'), new Promise(r => setTimeout(r, 1500))]).then(go, go);
}
const changed = k => { if (k.tex) { k.tex.needsUpdate = true; dirty = true; } };
return { open, changed };
})();
