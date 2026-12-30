// The painters. Each takes (ctx, w, h, seed) and fills the canvas. w and h are drawing units:
// the canvas itself may hold more pixels, so one picture can be painted at any resolution.
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const ramp = (stops, t) => { t = clamp(t) * (stops.length - 1); const i = Math.min(stops.length - 2, t | 0), f = t - i; return stops[i].map((v, k) => mix(v, stops[i + 1][k], f)); };
const mk = (w, h) => { if (typeof document === 'undefined') return new OffscreenCanvas(w, h); const a = document.createElement('canvas'); a.width = w; a.height = h; return a; };
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

function rng(seed) { let s = seed * 2654435761 >>> 0; const f = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.r = (a, b) => a + (b - a) * f(); f.pick = a => a[f() * a.length | 0]; return f; }

function noiseOf(R) {
  const g = new Float32Array(65536); for (let i = 0; i < 65536; i++) g[i] = R();
  const n = (x, y) => { const X = Math.floor(x), Y = Math.floor(y); let u = x - X, v = y - Y; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    const a = (X & 255) + (Y & 255) * 256, b = (X + 1 & 255) + (Y & 255) * 256, c = (X & 255) + (Y + 1 & 255) * 256, d = (X + 1 & 255) + (Y + 1 & 255) * 256;
    return mix(mix(g[a], g[b], u), mix(g[c], g[d], u), v); };
  n.fbm = (x, y, o = 4) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * n(x, y); x = x * 2.03 + 17; y = y * 2.03 + 9; a *= .5; } return s / (1 - Math.pow(.5, o)); };
  return n;
}
const fillG = (c, x0, y0, x1, y1, stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; };
const disc = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
function grain(c, w, h, R, amt) { w = c.canvas.width; h = c.canvas.height; const d = c.getImageData(0, 0, w, h), p = d.data; for (let i = 0; i < p.length; i += 4) { const n = (R() - .5) * amt; p[i] += n; p[i + 1] += n; p[i + 2] += n; } c.putImageData(d, 0, 0); }

// Repaint an underpainting as brush strokes, big to small, small only where there is detail.
function brush(c, w, h, R, angle, k = 1) {
  const W = c.canvas.width, H = c.canvas.height, Q = W / w, src = c.getImageData(0, 0, W, H).data, area = w * h / 860000;
  const at = (x, y) => { const i = (clamp(y * Q | 0, 0, H - 1) * W + clamp(x * Q | 0, 0, W - 1)) * 4; return [src[i], src[i + 1], src[i + 2]]; };
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (const [size, count, len, need] of [[40, 1300, 5, 0], [20, 5200, 5, 0], [10, 13000, 5, 14], [5, 15000, 4, 40]]) {
    const s = size * k;
    for (let i = 0; i < count * area; i++) {
      let x = R() * w, y = R() * h; const col = at(x, y);
      if (need) { const a = at(x + s, y), b = at(x, y + s), e = Math.abs(a[0] - col[0]) + Math.abs(a[1] - col[1]) + Math.abs(a[2] - col[2]) + Math.abs(b[0] - col[0]) + Math.abs(b[1] - col[1]) + Math.abs(b[2] - col[2]); if (e < need && R() > .12) continue; }
      const j = R.r(-15, 15), jr = R.r(-7, 7), pts = [[x, y]];
      for (let q = 0; q < len; q++) { const a = angle(x, y) + R.r(-.12, .12); x += Math.cos(a) * s * .62; y += Math.sin(a) * s * .62; const n = at(x, y); if (Math.abs(n[0] - col[0]) + Math.abs(n[1] - col[1]) + Math.abs(n[2] - col[2]) > 95) break; pts.push([x, y]); }
      const line = (o, lw, st) => { c.lineWidth = lw; c.strokeStyle = st; c.beginPath(); pts.forEach((p, n) => n ? c.lineTo(p[0] + o, p[1] + o) : c.moveTo(p[0] + o, p[1] + o)); if (pts.length < 2) c.lineTo(pts[0][0] + o + .1, pts[0][1] + o); c.stroke(); };
      const cc = [col[0] + j + jr, col[1] + j, col[2] + j - jr];
      line(0, s * R.r(.7, 1.1), css(cc, .9));
      line(-s * .22, s * .16, css(cc.map(v => v + 24), .5)); line(s * .24, s * .14, css(cc.map(v => v - 26), .4));
    }
  }
}

const P = {};

P.orchard = (c, w, h, seed) => {
  const R = rng(seed), N = noiseOf(R), hz = h * .56, U = Math.min(w, h * .82);
  c.fillStyle = fillG(c, 0, 0, 0, hz, ['#4f9fc4', '#a5d3d6', '#fbe3b8']); c.fillRect(0, 0, w, hz);
  for (let i = 0; i < 26; i++) { c.fillStyle = 'rgba(255,246,230,.35)'; c.beginPath(); c.ellipse(R() * w, R.r(.05, .4) * h, R.r(40, 150), R.r(8, 26), 0, 0, TAU); c.fill(); }
  ['#7aa7b0', '#5d8f86'].forEach((f, k) => { c.fillStyle = f; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 8) c.lineTo(x, hz - 60 + k * 34 - N(x / 190 + k * 9, k * 5) * 62); c.lineTo(w, h); c.fill(); });
  c.fillStyle = fillG(c, 0, hz, 0, h, ['#a9bf52', '#5f9440', '#2c5a35']); c.fillRect(0, hz - 8, w, h);
  const blossom = ['#fff3ee', '#ffd3d9', '#f8a9bb', '#ee7f9c', '#ffe9dc'], shade = ['#c65f86', '#a94f7e', '#d97c98'];
  const tree = (x, y, s) => {
    c.fillStyle = 'rgba(24,58,60,.5)'; c.beginPath(); c.ellipse(x + s * .22, y, s * .62, s * .09, 0, 0, TAU); c.fill();
    const tips = [];
    const limb = (x, y, a, l, t, d) => { const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; c.strokeStyle = d < 2 ? '#3b2a33' : '#58404a'; c.lineWidth = t; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(mix(x, x2, .5) + R.r(-.12, .12) * l, mix(y, y2, .5), x2, y2); c.stroke();
      if (d > 1) tips.push([x2, y2]); if (d < 5) for (let i = 0; i < (d ? 2 : 3); i++) limb(x2, y2, a + R.r(-.75, .75) + (i - .5) * .35, l * R.r(.66, .84), t * .62, d + 1); };
    limb(x, y, -Math.PI / 2 + R.r(-.12, .12), s * .36, s * .085, 0);
    for (const [pal, dy, n] of [[shade, .03, 3], [blossom, -.02, 6]]) for (const [tx, ty] of tips) for (let i = 0; i < n; i++) if (R() < .6) disc(c, tx + R.r(-.1, .1) * s, ty + (dy + R.r(-.08, .08)) * s, s * R.r(.012, .036), R.pick(pal));
  };
  [[.08, .6, .16], [.3, .6, .14], [.52, .595, .13], [.72, .6, .15], [.94, .61, .17], [.9, .72, .34], [.1, .75, .36]].forEach(t => tree((t[0] + R.r(-.03, .03)) * w, t[1] * h, t[2] * U));
  tree(R.r(.46, .56) * w, h * .88, U * .74);
  for (let i = 0; i < 900; i++) { const t = Math.sqrt(R()); disc(c, R() * w, mix(hz + 20, h, t), 1 + t * 5, R.pick(blossom)); }
  brush(c, w, h, R, (x, y) => y < hz ? N(x / 260, y / 260) * 5 : -.1 + N(x / 150, y / 90) * .9, .8);
};

P.moon = (c, w, h, seed) => {
  const R = rng(seed), N = noiseOf(R), hz = h * .6, mx = w * R.r(.36, .66), my = h * R.r(.2, .3), mr = Math.min(w, h * .82) * .105;
  c.fillStyle = fillG(c, 0, 0, 0, hz, ['#06283a', '#0d4c5c', '#2b8580']); c.fillRect(0, 0, w, hz);
  for (let i = 9; i > 0; i--) disc(c, mx, my, mr * (1 + i * .42), `rgba(${190 + i * 2},${225 - i * 2},${170},.085)`);
  disc(c, mx, my, mr, '#fff4b8'); disc(c, mx - mr * .25, my + mr * .1, mr * .22, '#f0dc93'); disc(c, mx + mr * .35, my - mr * .3, mr * .15, '#f3e19c');
  for (let i = 0; i < 24; i++) disc(c, R() * w, R() * hz * .75, R.r(2, 6), '#e9f3c6');
  c.fillStyle = fillG(c, 0, hz, 0, h, ['#2f8f88', '#0c4a59', '#042230']); c.fillRect(0, hz, w, h);
  for (let i = 0; i < 130; i++) { const t = i / 130, y = mix(hz + 6, h, t), ww = mr * (.35 + t * 1.5) * R.r(.4, 1.2); c.fillStyle = `rgba(255,240,170,${.9 - t * .45})`; c.beginPath(); c.ellipse(mx + R.r(-.5, .5) * mr * (1 + t * 1.8), y, ww, 2 + t * 5, 0, 0, TAU); c.fill(); }
  for (const [f, amp, off] of [['#0f4650', 55, 28], ['#05202a', 95, 6]]) for (let x = -10; x < w + 10; x += 7) { const e = Math.abs(x - mx) / w, H = off + amp * (.25 + e * 1.3) * (.4 + N(x / 34, off) * .9); c.fillStyle = f; c.beginPath(); c.moveTo(x - 9, hz + 4); c.lineTo(x, hz - H); c.lineTo(x + 9, hz + 4); c.fill(); c.globalAlpha = .5; c.beginPath(); c.moveTo(x - 9, hz); c.lineTo(x, hz + H * .8); c.lineTo(x + 9, hz); c.fill(); c.globalAlpha = 1; }
  const bx = mx + (mx < w / 2 ? 1 : -1) * w * .26, by = h * .8; c.fillStyle = '#031820'; c.beginPath(); c.moveTo(bx - 70, by); c.quadraticCurveTo(bx, by + 46, bx + 74, by - 5); c.lineTo(bx + 52, by + 20); c.quadraticCurveTo(bx, by + 36, bx - 50, by + 20); c.fill(); c.fillRect(bx - 9, by - 34, 16, 42); disc(c, bx - 1, by - 42, 10, '#031820'); disc(c, bx + 34, by - 5, 7, '#ff8a3c');
  brush(c, w, h, R, (x, y) => y > hz ? R.r(-.06, .06) : Math.atan2(y - my, x - mx) + Math.PI / 2 + (N(x / 160, y / 160) - .5) * .9, .72);
};

P.dunes = (c, w, h, seed) => {
  const R = rng(seed), N = noiseOf(R);
  c.fillStyle = fillG(c, 0, 0, 0, h * .7, ['#f2b89b', '#f8d6ad', '#fdeccb']); c.fillRect(0, 0, w, h);
  const sx = w * R.r(.55, .76), sy = h * .3; disc(c, sx, sy, h * .185, '#e8432b');
  const lit = ['#f0b183', '#ea9462', '#dd7445', '#c4552f', '#8f3425'], dark = ['#d08e74', '#b96a57', '#97473f', '#6f2b32', '#3f1826'];
  for (let k = 0; k < 5; k++) {
    const base = h * (.44 + k * .115), amp = h * (.09 + k * .025), f = w * (.34 + k * .07), o = R() * 90;
    const Y = x => base - amp * (Math.pow(1 - Math.abs(2 * N(x / f + o, k * 7) - 1), 1.5) * 1.5 - .6);
    const path = () => { c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 3) c.lineTo(x, Y(x)); c.lineTo(w, h); c.closePath(); };
    path(); c.fillStyle = fillG(c, 0, base - amp, 0, base + h * .3, [lit[k], dark[k]]); c.fill();
    c.save(); path(); c.clip();
    let peak = 0, py = 1e9; for (let x = w * .1; x < w * .9; x += 3) if (Y(x) < py) { py = Y(x); peak = x; }
    c.fillStyle = dark[k]; c.beginPath(); c.moveTo(peak, py - 2); for (let x = peak; x >= -10; x -= 3) c.lineTo(x, Y(x) - 2); c.lineTo(-10, h); c.bezierCurveTo(peak - 60, h, peak + 130, mix(py, h, .55), peak, py - 2); c.fill();
    c.strokeStyle = 'rgba(255,225,190,.16)'; c.lineWidth = 1.4; for (let i = 1; i < 26; i++) { c.beginPath(); for (let x = 0; x <= w; x += 6) c.lineTo(x, Y(x) + i * i * .75 + 5 * i + Math.sin(x / 40 + i * .5) * 3); c.stroke(); }
    c.restore();
  }
  const px = w * R.r(.2, .36), py = h * .81; for (let i = 0; i < 4; i++) { const x = px + i * 44, y = py + Math.sin(i * 1.4) * 4; c.fillStyle = '#21101c'; c.beginPath(); c.moveTo(x - 7, y); c.lineTo(x - 3, y - 26); c.lineTo(x + 3, y - 26); c.lineTo(x + 8, y); c.fill(); disc(c, x, y - 31, 5, '#21101c'); }
  grain(c, w, h, R, 26);
};

P.tide = (c, w, h, seed) => {
  const R = rng(seed), N = noiseOf(R); c.fillStyle = '#062b52'; c.fillRect(0, 0, w, h);
  const eyes = Array.from({ length: 5 }, () => [R() * w, R() * h, R.r(.16, .34) * h, R() < .5 ? 1 : -1]);
  const ang = (x, y) => { let vx = 1, vy = (N(x / 330, y / 330) - .5) * 2.4; for (const [ex, ey, er, s] of eyes) { const dx = x - ex, dy = y - ey, d = Math.hypot(dx, dy) + 1, f = Math.exp(-d * d / (er * er)) * 4.5; vx += -dy / d * f * s; vy += dx / d * f * s; } return Math.atan2(vy, vx); };
  const pal = ['#0a3f7a', '#0f5fa8', '#1d86c4', '#58b8d4', '#a8dfe0', '#f4f7ea', '#0a3f7a', '#127aa8']; c.lineCap = 'round';
  for (let i = 0; i < 6200; i++) {
    let x = R.r(-60, w), y = R() * h; const t = i / 6200, q = N(x / 210 + 40, y / 210), hot = R() < .035 && t > .5;
    c.strokeStyle = hot ? '#ff6a4d' : pal[clamp((q * 1.5 - .3 + R.r(-.12, .12)) * 6 | 0, 0, 7)]; c.lineWidth = mix(9, 1.3, t) * R.r(.5, 1.2); c.globalAlpha = .88;
    c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 24; k++) { const a = ang(x, y); x += Math.cos(a) * 6; y += Math.sin(a) * 6; c.lineTo(x, y); } c.stroke();
    if (R() < .12) disc(c, x, y, R.r(1, 3.4), '#fdfdf2');
  }
  c.globalAlpha = 1;
};

P.swarm = (c, w, h, seed) => {
  const R = rng(seed), S = [[-1.4, 1.6, 1, .7], [1.7, 1.7, .6, 1.2], [-1.7, 1.3, -.1, -1.21], [1.5, -1.8, 1.6, .9], [-1.8, -2, -.5, -.9]], b0 = S[seed % S.length], p = b0.map(v => v + R.r(-.05, .05));
  const Q = c.canvas.width / w; w = c.canvas.width; h = c.canvas.height; const A = new Float32Array(w * h), B = new Float32Array(w * h), rx = 1 + Math.abs(p[2]), ry = 1 + Math.abs(p[3]), sc = Math.min(w / rx, h / ry) * .44; let x = .1, y = .1;
  for (let i = 0; i < 2600000 * Q * Q; i++) { const nx = Math.sin(p[0] * y) + p[2] * Math.cos(p[0] * x), ny = Math.sin(p[1] * x) + p[3] * Math.cos(p[1] * y), v = Math.hypot(nx - x, ny - y); x = nx; y = ny; const k = (h / 2 + y * sc | 0) * w + (w / 2 + x * sc | 0); if (k >= 0 && k < A.length) { A[k]++; B[k] += v; } }
  const im = c.createImageData(w, h), d = im.data, ink = [hex('#d92b1c'), hex('#7a1550'), hex('#10204f'), hex('#0b6f86')], paper = hex('#f6efdf');
  for (let i = 0; i < A.length; i++) { const a = A[i], t = a ? clamp(Math.log(1 + a) / 4.1) : 0, col = ramp(ink, a ? B[i] / a / 3.1 : 0), n = R.r(-5, 5); for (let k = 0; k < 3; k++) d[i * 4 + k] = mix(paper[k], col[k], t) + n; d[i * 4 + 3] = 255; }
  c.putImageData(im, 0, 0);
};

P.tiles = (c, w, h, seed) => {
  const R = rng(seed), m = Math.min(w, h) * .06, nx = Math.max(3, Math.round(6 * Math.sqrt(w / h))), s = (w - 2 * m) / nx, ny = Math.floor((h - 1.2 * m) / s), top = (h - ny * s) / 2, pal = ['#e5322d', '#f5b81c', '#174ea6', '#141414', '#f08fa8', '#12806a']; c.fillStyle = '#f3ecdc'; c.fillRect(0, 0, w, h);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = R.pick(pal); let b = R.pick(pal); if (b === a) b = '#f3ecdc'; c.save(); c.translate(m + (i + .5) * s, top + (j + .5) * s); c.rotate((R() * 4 | 0) * Math.PI / 2); c.beginPath(); c.rect(-s / 2, -s / 2, s + .6, s + .6); c.clip();
    c.fillStyle = R() < .5 ? '#f3ecdc' : b; const bg = c.fillStyle; c.fillRect(-s, -s, 2 * s, 2 * s); c.fillStyle = a === bg ? '#141414' : a; const f = c.fillStyle, k = R() * 7 | 0;
    if (k === 0) disc(c, -s / 2, -s / 2, s, f); else if (k === 1) { disc(c, -s / 2, -s / 2, s, f); disc(c, -s / 2, -s / 2, s * .66, bg); disc(c, -s / 2, -s / 2, s * .33, f); } else if (k === 2) { disc(c, 0, -s / 2, s / 2, f); disc(c, 0, s / 2, s / 2, f); } else if (k === 3) { c.beginPath(); c.moveTo(-s / 2, -s / 2); c.lineTo(s / 2 + 1, -s / 2); c.lineTo(-s / 2, s / 2 + 1); c.fill(); } else if (k === 4) for (let q = 0; q < 3; q++) c.fillRect(-s / 2, -s / 2 + q * s / 3, s + 1, s / 6); else if (k === 5) { disc(c, 0, 0, s * .4, f); disc(c, 0, 0, s * .16, bg); } else { c.beginPath(); c.moveTo(-s / 2, s / 2); c.arc(-s / 2, s / 2, s, -Math.PI / 2, 0); c.fill(); disc(c, s / 4, -s / 4, s * .13, f); }
    c.restore();
  }
  grain(c, w, h, R, 16);
};

P.nobody = (c, w, h, seed) => {
  const R = rng(seed), N = noiseOf(R); c.fillStyle = '#141013'; c.fillRect(0, 0, w, h);
  const G = (x, y, a, b, s, t) => Math.exp(-(((x - a) / s) ** 2) - (((y - b) / t) ** 2)), fw = R.r(.94, 1.07), nl = R.r(.9, 1.15), tilt = R.r(-.12, .12);
  const H = (x, y) => { // x,y in head units; returns relief height
    const X = x + y * tilt; let v = 0; const jaw = y > .1 ? 1 - (y - .1) * .36 : 1, e = 1 - (X / (.62 * fw * jaw)) ** 2 - (y / .9) ** 2;
    if (e > 0) { v = Math.sqrt(e) * .62; v += .36 * nl * G(X, y, 0, .16, .085, .13) + .17 * G(X, y, 0, -.08, .06, .22); v += .1 * (G(X, y, -.24, -.24, .17, .06) + G(X, y, .24, -.24, .17, .06)); v -= .24 * (G(X, y, -.24, -.08, .13, .075) + G(X, y, .24, -.08, .13, .075)); v += .1 * (G(X, y, -.24, -.07, .06, .04) + G(X, y, .24, -.07, .06, .04)); v += .13 * (G(X, y, 0, .42, .16, .035) + G(X, y, 0, .52, .13, .04)) - .1 * G(X, y, 0, .47, .19, .018); v += .1 * G(X, y, 0, .74, .14, .08); }
    if (y > .55) { const n = 1 - (x / .34) ** 2; if (n > 0) v = Math.max(v, Math.sqrt(n) * .2); }
    if (y > 1.02) { const s = 1 - (x / (.4 + Math.sqrt(y - 1.02) * 1.35)) ** 2; if (s > 0) v = Math.max(v, Math.sqrt(s) * .3); }
    return v; };
  const L = 104, S = Math.min(w, h * .8) * .52; c.lineWidth = 2.1;
  for (let i = 0; i < L; i++) { const y0 = mix(h * .1, h * 1.04, i / L), hy = (y0 - h * .52) / S; c.beginPath(); const pts = []; for (let x = w * .05; x <= w * .95; x += 3) { const hx = (x - w / 2) / S, v = H(hx, hy); pts.push([x, y0 - v * S * .305 - N(x / 26, i * 3.1) * 4.5, v]); }
    pts.forEach((p, k) => k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.lineTo(w * .95, y0 + 60); c.lineTo(w * .05, y0 + 60); c.fillStyle = '#141013'; c.fill();
    for (let k = 1; k < pts.length; k++) { const p = pts[k - 1], q = pts[k], slope = (q[1] - p[1]) / 3; c.strokeStyle = css(ramp([hex('#5c4a4c'), hex('#ff7a59'), hex('#fff0dc')], .12 + (q[2] > 0 ? .3 : 0) + q[2] * .5 - slope * .35)); c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0] + .4, q[1]); c.stroke(); } }
};

P.bulge = (c, w, h, seed) => {
  w = c.canvas.width; h = c.canvas.height; const U = Math.min(w, h), ww = w / U, hh = h / U, R = rng(seed), im = c.createImageData(w, h), d = im.data, n = R.r(17, 23), B = [[R.r(.32, .42), R.r(.32, .44), .3], [R.r(.68, .8), R.r(.66, .78), .2], [R.r(.16, .26), R.r(.8, .86), .12]], a = hex('#f7f0e2'), b = hex('#15110f'), r = hex('#ec3a22'), tw = R.r(-.25, .25);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let x = i / U, y = j / U, l = 1, z = 0; for (const [bX, bY, br] of B) { const bx = bX * ww, by = bY * hh; const dx = x - bx, dy = y - by, q = Math.hypot(dx, dy) / br; if (q < 1) { const k = Math.asin(q) / (Math.PI / 2) / (q || 1); x = bx + dx * k; y = by + dy * k; z = 1; l = .55 + .5 * Math.sqrt(1 - q * q) - (dx + dy) / br * .16; } }
    const u = x + Math.sin(y * 5) * .03 * tw * 4, v = y + Math.sin(x * 6) * .05 * tw * 4, k = clamp(Math.sin(u * n * Math.PI) * Math.sin(v * n * Math.PI) * 9 / (z ? 1.3 : 1), -1, 1) * .5 + .5, o = (j * w + i) * 4, f = z ? r : b; for (let q = 0; q < 3; q++) d[o + q] = mix(f[q], a[q], k) * Math.min(1.05, l); d[o + 3] = 255; }
  c.putImageData(im, 0, 0); grain(c, w, h, R, 10);
};

P.strata = (c, w, h, seed) => {
  const R = rng(seed), N = noiseOf(R), Q = c.canvas.width / w, W = w * .62 * Q | 0, H = h * .62 * Q | 0, G = Math.min(H, W), t = mk(W, H), x = t.getContext('2d'), im = x.createImageData(W, H), d = im.data;
  const pal = ['#0c2b33', '#0f5a5e', '#3f9c8c', '#c9dcb6', '#f7efd8', '#ee9f7a', '#c8412f', '#5a1431', '#1b1026'].map(hex), gold = hex('#f3cf6b');
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const u = i / G * 2.3, v = j / G * 2.3, a = N.fbm(u, v, 3), b = N.fbm(u + 5.2, v + 1.3, 3), q = N.fbm(u + 3.6 * a + 1.7, v + 3.6 * b + 9.2, 4), T = clamp((q - .2) * 1.7), e = Math.abs((T * 15) % 1 - .5) * 2; const col = ramp(pal, T), g = e > .93 ? .75 : 0, s = 1 - .3 * (1 - e), o = (j * W + i) * 4; for (let k = 0; k < 3; k++) d[o + k] = mix(col[k] * s + 10, gold[k], g); d[o + 3] = 255; }
  x.putImageData(im, 0, 0); c.imageSmoothingQuality = 'high'; c.drawImage(t, 0, 0, w, h); grain(c, w, h, R, 12);
};

P.vessels = (c, w, h, seed) => {
  const R = rng(seed), N = noiseOf(R), ty = h * .66, U = Math.min(w, h * .83), V = Math.min(h, w * 1.25), X = f => w / 2 + (f - .5) * U, Y = f => h * .66 + (f - .66) * V; c.fillStyle = fillG(c, 0, 0, w, ty, ['#e9b7a6', '#c6707a', '#7e3a5e']); c.fillRect(0, 0, w, ty); c.fillStyle = fillG(c, 0, ty, w, h, ['#f4e3c4', '#d7ab88', '#8c5560']); c.fillRect(0, ty, w, h);
  const pals = R() < .5 ? [['#d8f0ea', '#2f9a96', '#0b3b4c'], ['#ffe9a6', '#eda31f', '#8a3b12'], ['#ffffff', '#d9d2dc', '#6b5a78']] : [['#ffffff', '#d5dbe0', '#5b617e'], ['#ffc3a6', '#e0492f', '#6d1429'], ['#cfe5ff', '#2f62b5', '#101f4d']];
  const pot = (x, y, s, H, prof, pal) => { c.fillStyle = 'rgba(70,20,50,.45)'; c.beginPath(); c.ellipse(x + s * .9, y + 6, s * 1.5, s * .24, .06, 0, TAU); c.fill(); const n = 60, E = i => { const t = i / n, k = t * (prof.length - 1), a = Math.min(prof.length - 2, k | 0), f = k - a, q = f * f * (3 - 2 * f); return mix(prof[a], prof[a + 1], q) * s; }; c.beginPath(); for (let i = 0; i <= n; i++) c.lineTo(x - E(i), y - i / n * H); for (let i = n; i >= 0; i--) c.lineTo(x + E(i), y - i / n * H); c.closePath(); const g = c.createLinearGradient(x - s, 0, x + s, 0); [[0, 1], [.24, 0], [.55, 1], [1, 2]].forEach(q => g.addColorStop(q[0], pal[q[1]])); c.fillStyle = g; c.fill(); c.fillStyle = pal[2]; c.beginPath(); c.ellipse(x, y - H, E(n) * .97, E(n) * .22, 0, 0, TAU); c.fill(); };
  const sx = X(.56), sy = Y(.73), SH = V * .36;
  c.lineCap = 'round'; for (let i = 0; i < 11; i++) { const a = -Math.PI / 2 + (i - 5) * .15 + R.r(-.06, .06), l = V * R.r(.15, .31), x2 = sx + Math.cos(a) * l * 1.25, y2 = sy - SH + Math.sin(a) * l; c.strokeStyle = '#2d5a3c'; c.lineWidth = 6; c.beginPath(); c.moveTo(sx, sy - SH + 6); c.quadraticCurveTo(sx + (x2 - sx) * .2, mix(sy - SH, y2, .7), x2, y2); c.stroke(); c.fillStyle = '#4b8a4c'; c.beginPath(); c.ellipse(mix(sx, x2, .6), mix(sy - SH, y2, .62), 34, 11, a, 0, TAU); c.fill(); const f = R.pick([['#fff7e8', '#f4c9b5'], ['#ff7b54', '#c42f2b'], ['#ffd34e', '#e18a1c']]), r = R.r(28, 46); for (let k = 0; k < 9; k++) disc(c, x2 + Math.cos(k * .7) * r * .62, y2 + Math.sin(k * .7) * r * .58, r * .42, f[k % 2]); disc(c, x2, y2, r * .3, '#5c2333'); }
  pot(sx, sy, U * .125, SH, [.55, .95, 1, .72, .4, .42, .55], pals[0]); pot(X(.25), Y(.79), U * .14, V * .2, [.5, .95, 1.05, .9, .7, .74], pals[1]); pot(X(.81), Y(.83), U * .1, V * .25, [.7, .95, .9, .45, .3, .36], pals[2]);
  for (const [x, y] of [[X(.42), Y(.87)], [X(.54), Y(.9)], [X(.47), Y(.93)]]) { const r = U * .055; c.fillStyle = 'rgba(70,20,50,.45)'; c.beginPath(); c.ellipse(x + r * .6, y + r * .85, r * 1.2, r * .3, 0, 0, TAU); c.fill(); const g = c.createRadialGradient(x - r * .4, y - r * .4, 2, x, y, r * 1.05); g.addColorStop(0, '#ffe2a0'); g.addColorStop(.45, '#f08a2c'); g.addColorStop(1, '#a03320'); disc(c, x, y, r, g); }
  brush(c, w, h, R, (x, y) => y > ty ? .05 : 1.1 + N(x / 200, y / 200) * 2, .74);
};

P.garden = (c, w, h, seed) => {
  const R = rng(seed), N = noiseOf(R), hz = h * .36; c.fillStyle = fillG(c, 0, 0, 0, hz, ['#3e8fce', '#9fd2e4', '#fdf0d0']); c.fillRect(0, 0, w, hz + 9);
  for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(255,250,238,.4)'; const x = R() * w, y = R.r(.02, .24) * h; c.beginPath(); c.ellipse(x, y, R.r(50, 190), R.r(10, 30), 0, 0, TAU); c.fill(); }
  ['#5f9fa8', '#2f7467', '#174b43'].forEach((f, k) => { c.fillStyle = f; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 6) c.lineTo(x, hz + 6 - (k === 2 ? 12 : 26) - N(x / (190 - k * 65) + k * 40, 3) * (96 - k * 12) * (.35 + Math.abs(x / w - .5) * 1.5)); c.lineTo(w, h); c.fill(); });
  c.fillStyle = fillG(c, 0, hz, 0, h, ['#a3c25c', '#4c9246', '#15492f']); c.fillRect(0, hz, w, h);
  const px = t => w * (.5 + Math.sin(t * 4.2) * .09 * t), pw = t => 8 + t * t * Math.min(w, h * 1.6) * .16; c.fillStyle = '#f0cf9c'; c.beginPath(); for (let t = 0; t <= 1.01; t += .02) c.lineTo(px(t) - pw(t), hz + t * (h - hz)); for (let t = 1; t >= 0; t -= .02) c.lineTo(px(t) + pw(t), hz + t * (h - hz)); c.fill();
  const pals = [['#e5262b', '#ff5a3c', '#a90f2c'], ['#ffffff', '#ffe5ef', '#f5b8d2'], ['#ffd21f', '#ffae12', '#fff0a0'], ['#6a4bd0', '#9a7cf0', '#3f2c9a'], ['#f0549a', '#ff93bd', '#b9246c']];
  const bloom = (n, a, b, R) => { n = n * w * h / 2150000; const L = []; for (let i = 0; i < n; i++) L.push(Math.pow(R.r(a, b), 1.25)); L.sort((p, q) => p - q); for (const t of L) { const x = R() * w, y = hz + 8 + t * (h - hz), s = 2 + t * 19; if (Math.abs(x - px(t)) < pw(t) + s * .6) continue; const pal = pals[clamp(N((x - w / 2) / (90 + t * 330) + 60, t * 5 + 9) * 7 - 1 | 0, 0, 4)], z = R.r(.65, 1.2) * s; c.strokeStyle = R() < .5 ? '#1d5b33' : '#5fa047'; c.lineWidth = s * .22; c.beginPath(); c.moveTo(x, y); c.lineTo(x + R.r(-.5, .5) * s, y + s * 2); c.stroke(); for (let k = 0; k < 5; k++) { const A = k * 1.257 + x; c.fillStyle = pal[k % 3]; c.beginPath(); c.ellipse(x + Math.cos(A) * z * .5, y + Math.sin(A) * z * .4, z * .52, z * .36, A, 0, TAU); c.fill(); } if (t > .15) disc(c, x, y, z * .2, '#3a1c1c'); } };
  bloom(5200, 0, 1, R); brush(c, w, h, R, (x, y) => y < hz ? N(x / 300, y / 200) * 3 : -1.2 + N(x / 160, y / 130) * 1.6, .6); bloom(2600, .1, 1, rng(seed + 77));
};


function paintTo(a, p, w, h, seed, S) { a.width = Math.round(w * S); a.height = Math.round(h * S); const c = a.getContext('2d', { willReadFrequently: true }); c.setTransform(a.width / w, 0, 0, a.height / h, 0, 0); P[p](c, w, h, seed); return a; }
