{
const $ = i => document.getElementById(i), el = (t, c, ...k) => { const e = document.createElement(t); if (c) e.className = c; e.append(...k); return e; };
const still = matchMedia('(prefers-reduced-motion:reduce)').matches, small = Math.min(screen.width, screen.height) < 600;

// ---- Paint jobs go to background workers; if those are unavailable, the page paints for itself.
const jobs = [], busy = new Map(); let hands = [], id = 0, solo = false;
const pump = () => {
  if (solo) { if (solo === 2 || !jobs.length) return; solo = 2; const j = jobs.shift(); setTimeout(async () => { try { const a = paintTo(mk(1, 1), j.p, j.w, j.h, j.s, j.S, j.f); j.ok(j.type ? await new Promise(r => a.toBlob(r, j.type, .93)) : a); } catch (e) { j.no(e); } solo = 1; pump(); }, 20); return; }
  for (const w of hands) if (!w.j && jobs.length) { const j = w.j = jobs.shift(); w.postMessage({ id: j.id, p: j.p, w: j.w, h: j.h, s: j.s, S: j.S, type: j.type, f: j.f }); }
};
const job = (p, w, h, s, S, type, last, f) => new Promise((ok, no) => { const j = { id: ++id, p, w, h, s, S, type, f, ok, no }; last ? jobs.push(j) : jobs.unshift(j); pump(); });
const alone = () => { if (solo) return; for (const w of hands) { if (w.j) jobs.unshift(w.j); w.terminate(); } hands = []; solo = 1; pump(); };
try { if (typeof OffscreenCanvas === 'undefined' || !new OffscreenCanvas(1, 1).getContext('2d')) throw 0; for (let i = 0; i < (small ? 1 : 2); i++) { const w = new Worker('worker.js'); w.onerror = alone; w.onmessage = e => { const j = w.j; w.j = null; if (e.data.err) j.no(new Error(e.data.err)); else j.ok(e.data.blob || e.data.bmp); pump(); }; hands.push(w); } } catch { alone(); }
const put = (cv, b) => { cv.width = b.width; cv.height = b.height; cv.getContext('2d').drawImage(b, 0, 0); b.close?.(); };

// ---- The rooms
const DENS = small ? .62 : 1, END = ROOMS.length - 1; const rows = r => { const k = WORKS.filter(w => w.room === r); return r === END ? [[k[0], k[1]], [k[2]]] : r % 2 ? [[k[0], k[2]], [k[3], k[1]]] : [[k[2], k[0]], [k[1], k[3]]]; };
WORKS.forEach(k => { k.canvas = mk(Math.round(k.w * PX * DENS), Math.round(k.h * PX * DENS)); k.canvas.setAttribute('role', 'img'); k.canvas.setAttribute('aria-label', k.t + '. ' + k.m); });
const door = i => { const e = el('i', 'gap'); e.style.background = ROOMS[i].wall; e.style.setProperty('--n', Math.max(1.5, 8 - (i % 9))); if (i < END) e.append(door(i + 1)); return e; };
ROOMS.forEach((r, i) => {
  const s = el('section', 'room'), b = el('div', 'in'), h = el('header', '', el('h2', '', r.name), el('p', '', r.say)); s.id = r.id; s.style.cssText = `--w:${r.wall};--i:${r.ink}`; b.append(h);
  for (const row of rows(i)) b.append(el('div', 'hang', ...row.map(k => { const f = el('span', 'frame', k.canvas), w = el('button', 'work', f, el('b', '', k.t), el('span', 'c', k.m)); w.style.setProperty('--a', k.w / k.h); w.onclick = () => show(WORKS.indexOf(k), WORKS); return w; })));
  const a = el('a', 'door', door(Math.min(i + 1, END)), el('b', '', i < END ? 'Through to ' + ROOMS[i + 1].name : 'Now ask for one of your own')); a.href = i < END ? '#' + ROOMS[i + 1].id : '#commission'; if (i === END) a.firstChild.style.background = '#fbf6ea'; s.append(b, a); if (r.id === 'allhours') h.after($('clock')); $('rooms').append(s);
});
const store = () => { try { localStorage.setItem('enfilade-seeds', JSON.stringify(Object.fromEntries(WORKS.filter(k => k.s !== k.s0).map(k => [k.p, k.s])))); } catch { } };
const hang = async (k, last) => { const b = await job(k.p, k.w * PX, k.h * PX, k.s, DENS, null, last, k.f); put(k.canvas, b); k.done = true; WALK.changed(k); };
const want = (k, last) => { if (k.asked) return; k.asked = true; hang(k, last).catch(e => { k.asked = false; console.error(e); }); };

// ---- Saving. Sizes are painted afresh, not enlarged.
const SHAPES = { portrait: ['Portrait', 814, 1000], square: ['Square', 925, 925], landscape: ['Landscape', 1332, 888], phone: ['Phone', 700, 1517], desktop: ['Desktop', 1500, 844] };
const sizes = (w, h) => { const o = (n, w, h, S, type) => ({ n, w, h, S, type, px: `${Math.round(w * S).toLocaleString()} × ${Math.round(h * S).toLocaleString()}` }); return { pic: o('Picture', w, h, 2000 / Math.max(w, h), 'image/png'), print: o('Large print', w, h, Math.min(5000 / Math.max(w, h), Math.sqrt(16e6 / (w * h))), 'image/jpeg'), phone: o('Phone wallpaper', 700, 1517, 1290 / 700, 'image/jpeg'), desk: o('Desktop wallpaper', 1500, 843.75, 2560 / 1500, 'image/jpeg') }; };
const saver = window.claude?.use ? window.claude.use('downloads').catch(() => null) : null;
async function save(p, s, z, name, say, btns, f) {
  btns.forEach(b => b.disabled = true); say.textContent = 'Painting it at ' + z.px + ' pixels';
  try {
    const blob = await job(p, z.w, z.h, s, z.S, z.type, false, f), file = (name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'picture') + '-' + z.n.toLowerCase().replace(/ /g, '-') + (z.type === 'image/png' ? '.png' : '.jpg');
    if (saver) { say.textContent = 'Ready. Confirm the download if you are asked.'; const d = await Promise.race([saver, new Promise(r => setTimeout(r, 8000, null))]); if (d) { try { await d.save({ filename: file, data: blob }); say.textContent = 'Saved as ' + file; } catch (e) { console.warn(e); say.textContent = 'The download did not go through. Press the button to try again.'; } } else { const u = URL.createObjectURL(blob); $('ki').src = u; $('keep').onclose = () => URL.revokeObjectURL(u); $('keep').showModal(); say.textContent = ''; } }
    else { const a = el('a'); a.href = URL.createObjectURL(blob); a.download = file; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); say.textContent = 'Saved as ' + file; }
  } catch (e) { console.error(e); say.textContent = 'That size was too much for this device. Try a smaller one.'; }
  btns.forEach(b => b.disabled = false);
}
$('kx').onclick = () => $('keep').close();
const offer = (box, zs, f) => box.replaceChildren(...zs.map(z => { const b = el('button', 'btn', z.n, el('small', '', z.px)); b.onclick = () => f(z, [...box.children]); return b; }));

// ---- One picture, up close
let cur = 0, tick = 0, list = WORKS;
async function sharpen(k, me) { const r = Math.min(devicePixelRatio || 1, 2), S = clamp(Math.min(innerWidth * r / k.w, innerHeight * r / k.h) / PX, .6, small ? 1.4 : 2.2); if (S < DENS * 1.15) return; const b = await job(k.p, k.w * PX, k.h * PX, k.s, S, null, false, k.f); if (me === tick) put($('vc'), b); }
function fit() { const k = list[cur], c = $('vc'); c.style.aspectRatio = k.w + '/' + k.h; const p = $('vp'), one = innerWidth <= 860, W = p.clientWidth - (one ? 32 : innerWidth * .08), H = one ? innerHeight * .62 : innerHeight * .9, w = Math.min(W, H * k.w / k.h); c.style.width = w + 'px'; c.style.height = w * k.h / k.w + 'px'; }
function show(i, l = list) {
  list = l; cur = (i + l.length) % l.length; const k = list[cur], me = ++tick, c = $('vc'); c.width = k.canvas.width; c.height = k.canvas.height; c.getContext('2d').drawImage(k.canvas, 0, 0); $('vp').style.setProperty('--w', ROOMS[k.room].wall); $('vt').textContent = k.t; $('vm').textContent = k.m; $('vd').textContent = k.d; $('vs').textContent = ''; $('vr').hidden = $('vo').hidden = !!k.n; $('vo').disabled = k.s === k.s0; const z = sizes(k.w * PX, k.h * PX);
  offer($('vg'), [z.pic, z.print, z.phone, z.desk], (q, b) => save(k.p, k.s, q, k.t, $('vs'), b, k.f)); if (!$('viewer').open) $('viewer').showModal(); fit(); sharpen(k, me).catch(() => { });
}
async function redo(s) { const k = list[cur], b = $('vr'); b.disabled = $('vo').disabled = true; b.textContent = 'Painting'; k.s = s; store(); try { await hang(k); } finally { b.disabled = false; b.textContent = 'Repaint'; if (list[cur] === k && $('viewer').open) show(cur); } }
$('vr').onclick = () => redo(1 + Math.random() * 99999 | 0); $('vo').onclick = () => redo(list[cur].s0); $('vn').onclick = () => show(cur + 1); $('vb').onclick = () => show(cur - 1); $('vx').onclick = () => $('viewer').close(); $('viewer').onclose = () => tick++;
$('viewer').addEventListener('keydown', e => { if (e.key === 'ArrowRight') show(cur + 1); if (e.key === 'ArrowLeft') show(cur - 1); });
addEventListener('resize', () => { if ($('viewer').open) fit(); });

// ---- Commissions: the word becomes the seed
const seedOf = t => { let h = 2166136261; for (const ch of t.trim().toLowerCase()) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) % 2147483000 + 1; };
let who = 'peacock', shape = 'portrait', wear = 'plain', ask = 0, wait;
const press = () => { [...$('who').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.p === who)); [...$('shape').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.p === shape)); [...$('wear').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.p === wear)); };
async function make() { press(); const me = ++ask, t = $('word').value.trim() || 'Untitled', [, w, h] = SHAPES[shape], s = seedOf(t); $('mades').textContent = ''; const z = sizes(w, h), title = `${t}: ${NAMES[who]}${wear === 'plain' ? '' : ', ' + WORN[wear][0]}`, p = who, f = wear; offer($('madeb'), [z.pic, z.print], (q, b) => save(p, s, q, t + ' ' + NAMES[p], $('mades'), b, f)); $('madet').textContent = title; const b = await job(p, w, h, s, 1.15, null, false, f); if (me === ask) { put($('made'), b); $('made').setAttribute('aria-label', title); } }
WORKS.forEach(k => { k.thumb = mk(120, 120); const b = el('button', '', k.thumb); b.dataset.p = k.p; b.title = NAMES[k.p]; b.setAttribute('aria-label', NAMES[k.p]); b.onclick = () => { who = k.p; make(); }; $('who').append(b); });
for (const [k, v] of Object.entries(FINISH)) { const b = el('button', 'btn', v); b.dataset.p = k; b.onclick = () => { wear = k; make(); }; $('wear').append(b); }
const thumbs = () => WORKS.forEach(k => job(k.p, 500, 500, k.s0, .24, null, true).then(b => k.thumb.getContext('2d').drawImage(b, 0, 0, 120, 120)).catch(console.error));
for (const [k, v] of Object.entries(SHAPES)) { const b = el('button', 'btn', v[0]); b.dataset.p = k; b.onclick = () => { shape = k; make(); }; $('shape').append(b); }
$('word').oninput = () => { clearTimeout(wait); wait = setTimeout(make, 280); };

// ---- The living wall: a picture painted over the last one, by the page and by whoever is passing
const wall = $('wall'), wc = wall.getContext('2d'), LIST = [['hlight', 9], ['wave', 3], ['koi', 3], ['hcanal', 3], ['garden', 5], ['deco', 3], ['tide', 2], ['peacock', 3], ['camp', 3], ['harbour', 3], ['planet', 8], ['hoak', 3], ['rose', 8]];
let li = 0, next = null, pat = null, sweep = null, rest = 0, seen = true, stop = still, lt = 0, gen = 0, title = '';
const R = rng(12); const hairs = n => Array.from({ length: n }, () => [R.r(-.5, .5), R.r(.03, .13), R.r(.55, 1)]);
async function load() { const g = gen, [p, s] = LIST[li % LIST.length], asp = wall.width / wall.height, h = Math.sqrt(1.15e6 / asp), w = h * asp; next = null; const b = await job(p, w, h, s + 13 * (li / LIST.length | 0), wall.width / w); if (g !== gen) return; next = b; title = WORKS.find(k => k.p === p).t; pat = wc.createPattern(b, 'no-repeat'); }
const daub = (a, b, size, hs) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l; wc.strokeStyle = pat; wc.lineCap = 'round'; for (const [o, w, al] of hs) { wc.globalAlpha = al; wc.lineWidth = w * size; wc.beginPath(); wc.moveTo(a[0] + nx * o * size, a[1] + ny * o * size); wc.lineTo(b[0] + nx * o * size, b[1] + ny * o * size); wc.stroke(); } wc.globalAlpha = 1; };
function plan(T) { const W = wall.width, H = wall.height, n = 9, ln = []; for (let i = 0; i < n; i++) { const y = (i + .5) / n * H * 1.25 - H * .12, up = W * .12; const a = [-W * .05, y + up * .5], b = [W * 1.05, y - up * .5]; ln.push({ a: i & 1 ? b : a, b: i & 1 ? a : b, h: hairs(26), t: 0 }); } return { ln, i: 0, T: T / n, size: H / n * 1.7, fade: 0 }; }
function finish() { wc.drawImage(next, 0, 0); next.close?.(); $('nowt').textContent = title; next = pat = sweep = null; li++; rest = 5200; load().catch(console.error); }
function paintLoop(now) {
  requestAnimationFrame(paintLoop); const dt = Math.min(60, now - lt); lt = now; if (!seen || document.hidden || !next || document.body.classList.contains('lock')) return;
  if (li === 0 && still) return finish(); if (stop) return; if (!sweep) { rest -= dt; if (rest > 0) return; sweep = plan(li ? 7500 : 2100); }
  const s = sweep.ln[sweep.i]; if (!s) { wc.globalAlpha = .1; wc.drawImage(next, 0, 0); wc.globalAlpha = 1; if (++sweep.fade > 34) finish(); return; }
  const t0 = s.t; s.t = Math.min(1, s.t + dt / sweep.T); const at = t => [mix(s.a[0], s.b[0], t), mix(s.a[1], s.b[1], t) + Math.sin(t * 7 + sweep.i) * wall.height * .02]; for (let k = 0; k < 4; k++) daub(at(mix(t0, s.t, k / 4)), at(mix(t0, s.t, (k + 1) / 4)), sweep.size, s.h); if (s.t === 1) sweep.i++;
}
let hand = null; const spot = e => { const b = wall.getBoundingClientRect(); return [(e.clientX - b.left) * wall.width / b.width, (e.clientY - b.top) * wall.height / b.height]; };
wall.addEventListener('pointermove', e => { const p = spot(e); if (hand && pat && li) daub(hand.p, p, wall.height * .17, hand.h); hand = { p, h: hand?.h || hairs(20) }; }); for (const x of ['pointerleave', 'pointerup', 'pointercancel']) wall.addEventListener(x, () => hand = null);
$('pause').onclick = () => { stop = !stop; $('pause').textContent = stop ? 'Play' : 'Pause'; }; if (still) $('pause').textContent = 'Play';
const sizeWall = () => { const r = Math.min(1.5, devicePixelRatio || 1), W = Math.round(wall.clientWidth * r), H = Math.round(wall.clientHeight * r); if (!W || (wall.width === W && Math.abs(wall.height - H) < 130 * r)) return; const old = wall.width > 300 ? mk(wall.width, wall.height) : null; old?.getContext('2d').drawImage(wall, 0, 0); wall.width = W; wall.height = H; if (old) wc.drawImage(old, 0, 0, W, H); gen++; sweep = null; load().catch(console.error); };
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(sizeWall, 250); }); const io = new IntersectionObserver(e => seen = e[0].isIntersecting); io.observe(wall);

const enter = () => { WORKS.forEach(k => want(k)); if (WORKS.every(k => k.done)) WALK.open(i => show(i, WORKS)); else { $('walkc').textContent = 'Hanging pictures'; const t = setInterval(() => { if (WORKS.every(k => k.done)) { clearInterval(t); $('walkc').textContent = 'Walk in 3D'; WALK.open(i => show(i, WORKS)); } }, 200); } };
$('walkb').onclick = $('walkc').onclick = enter;

// ---- One new picture a day
let shown = 0, all = false; const past = [];
function today() {
  const now = new Date(), n = dayNumber(now), mins = Math.ceil((new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now) / 6e4); $('until').textContent = `Tomorrow’s picture is unveiled in ${mins > 59 ? Math.floor(mins / 60) + ' h ' : ''}${mins % 60} min.`; if (n === shown) return; shown = n;
  while (past.length < n) past.push(null); const k = past[n - 1] = daily(n); $('dn').textContent = k.when.getUTCDate(); $('dm').textContent = k.when.toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' }); $('dw').textContent = k.when.toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' }); $('dt').textContent = k.t; $('dd').textContent = `No. ${n}. ${k.d}`;
  k.canvas = $('dc'); k.canvas.width = k.w * PX; k.canvas.height = k.h * PX; k.canvas.setAttribute('aria-label', k.t); want(k); $('dopen').onclick = $('dframe').onclick = () => show(n - 1, week()); strip();
}
const week = () => past.map((k, i) => { k = k || (past[i] = daily(i + 1)); if (!k.canvas) k.canvas = mk(Math.round(k.w * PX * .4), Math.round(k.h * PX * .4)); return k; });
function strip() {
  const n = shown, from = all ? 1 : Math.max(1, n - 5), row = []; for (let i = n - 1; i >= from; i--) { const k = past[i - 1] = past[i - 1] || daily(i); if (!k.canvas) { k.canvas = mk(Math.round(k.w * PX * .4), Math.round(k.h * PX * .4)); k.asked = true; job(k.p, k.w * PX, k.h * PX, k.s, .4, null, true, k.f).then(b => { put(k.canvas, b); }).catch(console.error); } const b = el('button', 'day', k.canvas, el('b', '', k.t), el('span', '', k.date)); b.onclick = () => show(i - 1, week()); row.push(b); }
  const soon = [1, 2, 3].slice(0, Math.max(1, 4 - n)).map(j => { const w = new Date(DAY1 + (n - 1 + j) * 864e5); return el('div', 'day', el('i', 'cloth'), el('b', '', j === 1 ? 'Tomorrow' : w.toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' })), el('span', '', w.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' }))); }); $('days').replaceChildren(...soon.reverse(), ...row); $('older').hidden = all || from === 1;
}
$('older').onclick = () => { all = true; strip(); };

// ---- Turn the clock: the idea behind Allhours
const dial = () => { const cv = $('cc'), t = $('hour').value / 1000, one = cv.clientWidth < 620, w = one ? 900 : 1600, h = one ? 720 : 620, m = Math.round((5 + t * 17) * 12) * 5; if (cv.width !== w) { cv.width = w; cv.height = h; } SCENE.light(cv.getContext('2d'), w, h, 9, t); $('time').textContent = `${m / 60 % 12 | 0 || 12}:${String(m % 60).padStart(2, '0')} ${m < 720 ? 'am' : 'pm'}`; };
$('hour').oninput = dial; new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); dial(); } }, { rootMargin: '600px' }).observe($('clock'));

// ---- Lights off: the visitor carries the torch
const dark = $('dark'), beam = e => { dark.style.setProperty('--x', e.clientX + 'px'); dark.style.setProperty('--y', e.clientY + 'px'); };
$('lights').onclick = e => { dark.hidden = !dark.hidden; $('lights').textContent = dark.hidden ? 'Lights off' : 'Lights on'; if (!dark.hidden) beam({ clientX: innerWidth / 2, clientY: innerHeight / 2 }); }; addEventListener('pointermove', beam); addEventListener('pointerdown', beam); addEventListener('touchmove', e => beam(e.touches[0]), { passive: true });

function start(d) {
  let s = d.s; if (!s) try { s = JSON.parse(localStorage.getItem('enfilade-seeds') || '{}'); } catch { } WORKS.forEach(k => { if (s?.[k.p] > 0) k.s = s[k.p]; }); if (typeof d.word === 'string') $('word').value = d.word; if (NAMES[d.who]) who = d.who; if (SHAPES[d.shape]) shape = d.shape; if (FINISH[d.wear]) wear = d.wear;
  sizeWall(); requestAnimationFrame(paintLoop); today(); setInterval(today, 30000); document.addEventListener('visibilitychange', () => document.hidden || today()); press();
  const near = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { near.unobserve(e.target); WORKS.filter(k => ROOMS[k.room].id === e.target.id).forEach(k => want(k, true)); } }), { rootMargin: '1100px' }); document.querySelectorAll('.room').forEach(x => near.observe(x));
  const o = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { o.disconnect(); make(); thumbs(); } }, { rootMargin: '900px' }); o.observe($('commission'));
  window.claude?.hot?.snapshot(() => ({ s: Object.fromEntries(WORKS.map(k => [k.p, k.s])), word: $('word').value, who, shape, wear })); if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
window.claude?.hot?.ready ? window.claude.hot.ready(d => start(d || {})) : start({});
}
