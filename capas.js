// Drawing helpers and the animated covers. A cover is (g, w, h, t, touch):
// canvas context, size, seconds, and 0 to 1 while a finger or pointer is on it. The words sit at the bottom left.
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), rgb = c => `rgb(${c.map(Math.round)})`;
const RED = [[204, 24, 54], [242, 92, 108]], GOLD = [[232, 166, 52], [255, 218, 138]]; // satin, front and back

// Catmull-Rom curve through hand-placed points
const curve = (p, k = 14) => {
  const o = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
    for (let j = 0; j < k; j++) { const t = j / k; o.push([0, 1].map(n => .5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t))) }
  }
  o.push(p[p.length - 1]); return o;
};
// the same line with a point every `gap` pixels
const evenly = (p, gap) => {
  const o = [p[0]]; let left = gap;
  for (let i = 1; i < p.length; i++) {
    let [x, y] = p[i - 1]; const [X, Y] = p[i]; let d = Math.hypot(X - x, Y - y);
    while (d >= left) { x += (X - x) * left / d; y += (Y - y) * left / d; o.push([x, y]); d -= left; left = gap }
    left -= d;
  }
  return o;
};
// satin ribbon along evenly spaced points, from index a to b
const satin = (g, p, a, b, size, [front, back], t, sway = 1) => {
  const q = [], at = i => { const s = p[i]; return [s[0] + sway * size * .12 * Math.sin(t * 1.3 + i * .06), s[1] + sway * size * .12 * Math.cos(t * 1.1 + i * .05)] };
  const pen = i => { const h = -.86 + sway * (.14 * Math.sin(t * .7) + .2 * Math.sin(i * .045 + t * .6)); return [Math.cos(h) * size / 2, Math.sin(h) * size / 2] };
  for (let i = Math.max(0, a); i < Math.min(b, p.length - 1); i++) {
    const s = at(i), e = at(i + 1), m = pen(i), n = pen(i + 1), x = e[0] - s[0], y = e[1] - s[1];
    q.push([i, (x * m[1] - y * m[0]) / (Math.hypot(x, y) || 1) / (size / 2), s[0] - m[0], s[1] - m[1], s[0] + m[0], s[1] + m[1], e[0] + n[0], e[1] + n[1], e[0] - n[0], e[1] - n[1]]);
  }
  const X = size * .16, Y = size * .36; g.fillStyle = 'rgba(60,8,30,.15)'; g.beginPath();
  for (const k of q) { const o = k[1] > 0 ? [2, 4, 6, 8] : [2, 8, 6, 4]; o.forEach((n, j) => j ? g.lineTo(k[n] + X, k[n + 1] + Y) : g.moveTo(k[n] + X, k[n + 1] + Y)); g.closePath() }
  g.fill(); g.lineJoin = 'round';
  for (const k of q) {
    const f = Math.abs(k[1]), c = mixc(mixc(k[1] > 0 ? front : back, [70, 6, 24], (1 - f) * .34), [255, 240, 220], f * .2 * (.5 + .5 * Math.sin(k[0] * .11 - t * 1.2)));
    g.fillStyle = g.strokeStyle = rgb(c); g.lineWidth = 1.2; g.beginPath(); g.moveTo(k[2], k[3]); g.lineTo(k[4], k[5]); g.lineTo(k[6], k[7]); g.lineTo(k[8], k[9]); g.closePath(); g.fill(); g.stroke();
  }
};
const halo = (() => { // one soft glow, drawn once and reused
  const s = document.createElement('canvas'); s.width = s.height = 128; const k = s.getContext('2d'), a = k.createRadialGradient(64, 64, 0, 64, 64, 64);
  [[0, 'rgba(255,244,205,1)'], [.16, 'rgba(255,226,150,.8)'], [.45, 'rgba(255,206,120,.25)'], [1, 'rgba(255,196,110,0)']].forEach(q => a.addColorStop(...q)); k.fillStyle = a; k.fillRect(0, 0, 128, 128);
  return (g, x, y, r, o = 1) => { g.globalAlpha = o; g.drawImage(s, x - r, y - r, r * 2, r * 2); g.globalAlpha = 1 };
})();
const coracao = (g, x, y, r, a = 0) => {
  const c = Math.cos(a), s = Math.sin(a), P = (u, v) => [x + (u * c - v * s) * r, y + (u * s + v * c) * r];
  g.moveTo(...P(0, 1)); g.bezierCurveTo(...P(-1.5, 0), ...P(-.9, -1.2), ...P(0, -.4)); g.bezierCurveTo(...P(.9, -1.2), ...P(1.5, 0), ...P(0, 1));
};
const pseudo = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5; return s - Math.floor(s) };
const palco = (w, h) => w > h * 1.15 ? { x: w * .69, y: h * .41, r: Math.min(w * .24, h * .36) } : { x: w / 2, y: h * .33, r: Math.min(w * .4, h * .24) };

const CAPAS = {
  // night by the sea: a small light goes out over the water and the house waits for it
  luz: { fundo: '#101c42', tinta: '#fff3dc', fonte: 'Averia', desenho(g, w, h, t, touch) {
    const b = palco(w, h), wide = w > h * 1.15, hor = b.y + b.r * (wide ? .24 : .62), sky = g.createLinearGradient(0, 0, 0, hor);
    [[0, '#0d1740'], [.55, '#3a3f86'], [.85, '#a0649c'], [1, '#f0a58a']].forEach(q => sky.addColorStop(...q)); g.fillStyle = sky; g.fillRect(0, 0, w, hor + 1);
    g.fillStyle = '#fff3dc'; for (let i = 0; i < 70; i++) { const y = pseudo(i + 90) * hor * .8; g.globalAlpha = (1 - y / hor) * (.55 + .45 * Math.sin(t * 1.4 + i * 2)); g.beginPath(); g.arc(pseudo(i) * w, y, .7 + pseudo(i + 40) * 1.3, 0, TAU); g.fill() } g.globalAlpha = 1;
    const sea = g.createLinearGradient(0, hor, 0, h); [[0, '#8d5f98'], [.18, '#3c4488'], [.55, '#18265c'], [1, '#101c42']].forEach(q => sea.addColorStop(...q)); g.fillStyle = sea; g.fillRect(0, hor, w, h - hor);
    const lx = b.x - b.r * .3 + Math.sin(t * .5) * b.r * .55, ly = b.y - b.r * (wide ? .45 : .28) + Math.sin(t * 1.0) * b.r * .16;
    g.strokeStyle = '#ffe0a0'; g.lineCap = 'round'; g.lineWidth = 2; for (let i = 0; i < (wide ? 9 : 5); i++) { const y = hor + 7 + i * i * b.r * .011 + i * 4, l = b.r * (.05 + .022 * i) * (.7 + .3 * Math.sin(t * 2 + i * 1.7)); g.globalAlpha = .75 - i * .075; g.beginPath(); g.moveTo(lx - l + Math.sin(t + i) * 5, y); g.lineTo(lx + l + Math.sin(t + i) * 5, y); g.stroke() } g.globalAlpha = 1;
    // headland and house
    const u = b.r / 100, hx = b.x + b.r * .62, hy = hor + 3 * u;
    g.fillStyle = '#1b2257'; g.beginPath(); g.moveTo(hx - 105 * u, hy + 10 * u); g.quadraticCurveTo(hx - 40 * u, hy - 15 * u, hx + 40 * u, hy - 11 * u); g.quadraticCurveTo(hx + 130 * u, hy - 16 * u, w + 40, hy - 4 * u); g.lineTo(w + 40, hy + 15 * u); g.quadraticCurveTo(hx + 20 * u, hy + 22 * u, hx - 105 * u, hy + 10 * u); g.fill();
    g.fillStyle = '#4c4590'; g.fillRect(hx - 24 * u, hy - 50 * u, 34 * u, 40 * u); g.fillStyle = '#39347a'; g.fillRect(hx + 10 * u, hy - 50 * u, 16 * u, 40 * u);
    g.fillStyle = '#272562'; g.beginPath(); g.moveTo(hx - 31 * u, hy - 49 * u); g.lineTo(hx - 1 * u, hy - 73 * u); g.lineTo(hx + 33 * u, hy - 49 * u); g.fill(); g.fillRect(hx + 13 * u, hy - 70 * u, 6 * u, 14 * u);
    const lit = .8 + .2 * touch; halo(g, hx - 9 * u, hy - 32 * u, 26 * u * (1 + touch), lit * .7); g.fillStyle = '#ffd98f'; g.fillRect(hx - 15 * u, hy - 39 * u, 12 * u, 14 * u); g.strokeStyle = '#39347a'; g.lineWidth = 1.4 * u; g.beginPath(); g.moveTo(hx - 9 * u, hy - 39 * u); g.lineTo(hx - 9 * u, hy - 25 * u); g.moveTo(hx - 15 * u, hy - 32 * u); g.lineTo(hx - 3 * u, hy - 32 * u); g.stroke();
    halo(g, lx, ly, b.r * (.62 + .05 * Math.sin(t * 2.1) + .2 * touch)); g.fillStyle = '#fffbe9'; g.beginPath(); g.arc(lx, ly, b.r * .065, 0, TAU); g.fill();
    // sunflowers on the near bank turn towards the light
    const flor = (x, y, s, i) => {
      const a = Math.atan2(ly - y + s, lx - x), k = Math.sin(t * 1.2 + i) * s * .03, X = x + k + Math.cos(a) * s * .1, Y = y - s, r = s * .19;
      g.strokeStyle = '#3f8f62'; g.lineWidth = s * .05; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - s * .05, y - s * .5, X, Y); g.stroke();
      g.fillStyle = '#4ea873'; for (const m of [-1, 1]) { g.beginPath(); g.ellipse(x + m * s * .13, y - s * (m > 0 ? .34 : .5), s * .14, s * .055, -m * .5, 0, TAU); g.fill() }
      for (let q = 0; q < 2; q++) { g.fillStyle = q ? '#ffce45' : '#f29f27'; for (let j = 0; j < 12; j++) { const z = (j + q * .5) * TAU / 12 + k * .01; g.beginPath(); g.ellipse(X + Math.cos(z) * r * 1.05, Y + Math.sin(z) * r * 1.05, r * .55, r * .22, z, 0, TAU); g.fill() } }
      g.fillStyle = '#6b3524'; g.beginPath(); g.arc(X, Y, r * .72, 0, TAU); g.fill(); g.fillStyle = '#8f4c2b'; g.beginPath(); g.arc(X + Math.cos(a) * r * .15, Y + Math.sin(a) * r * .15, r * .42, 0, TAU); g.fill();
    };
    const y = h + 6, s = b.r * .62;
    if (wide) [[.56, .8], [.64, 1.05], [.88, .72], [.95, 1.1]].forEach(([x, k], i) => flor(w * x, y, s * k, i));
    else [[.73, .56], [.84, .84], [.95, .62]].forEach(([x, k], i) => flor(w * x, y, s * k, i));
  } },

  // a wrapped present; the bow loosens under a finger
  laco: { fundo: '#0f4a3c', tinta: '#fff6e6', fonte: 'Rosarivo', desenho(g, w, h, t, touch) {
    const b = palco(w, h), L = b.r * 1.05, k = 1 - .35 * touch + .02 * Math.sin(t * 1.3);
    g.fillStyle = '#0f4a3c'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b5f4e'; g.beginPath();
    for (let y = 0, i = 0; y < h + 40; y += 46, i++) for (let x = (i % 2) * 32; x < w + 40; x += 64) coracao(g, x, y, 7, i % 2 ? .25 : -.25); g.fill();
    const laco = (a, len, spread) => Array.from({ length: 25 }, (_, i) => { const s = i / 24, m = 3 * (1 - s) ** 2 * s, n = 3 * (1 - s) * s * s, R = len * 1.33; return [b.x + R * (Math.cos(a - spread) * m + Math.cos(a + spread) * n), b.y + R * (Math.sin(a - spread) * m + Math.sin(a + spread) * n)] });
    const size = clamp(b.r * .2, 18, 44), fita = (p, c, i) => { const e = evenly(p, 6); satin(g, e, 0, e.length, size, c, t + i) };
    fita(curve([[-60, b.y - b.r * .3], [b.x - b.r * 1.3, b.y - b.r * .12], [b.x, b.y], [b.x + b.r * .8, b.y - b.r * .03], [w + 60, b.y - b.r * .12]]), GOLD, 2);
    fita([[b.x, -40], [b.x, b.y]], RED, 0);
    fita([...laco(Math.PI * 1.3, L * .74 * k, .5), ...laco(-Math.PI * .3, L * .74 * k, .5)], GOLD, 1);
    fita([...laco(Math.PI + .16, L * k, .52), ...laco(-.16, L * k, .52)], RED, 0);
    fita(curve([[b.x, b.y], [b.x - b.r * .2, b.y + b.r * .42], [b.x - b.r * .5, b.y + b.r * .5], [b.x - b.r * .55, b.y + b.r * .86]]), RED, 3);
    fita(curve([[b.x, b.y], [b.x + b.r * .16, b.y + b.r * .45], [b.x + b.r * .48, b.y + b.r * .5], [b.x + b.r * .5, b.y + b.r * .92]]), RED, 4);
    g.fillStyle = '#a8122c'; g.beginPath(); g.roundRect(b.x - size * .6, b.y - size * .55, size * 1.2, size * 1.1, size * .35); g.fill(); g.fillStyle = '#d92c49'; g.beginPath(); g.roundRect(b.x - size * .42, b.y - size * .45, size * .5, size * .9, size * .22); g.fill();
    g.fillStyle = '#fff6e6'; for (let i = 0; i < 46; i++) { const s = 1 + pseudo(i) * 2.2, y = (pseudo(i + 60) + t * (.02 + s * .011)) % 1, x = pseudo(i + 20) + Math.sin(t * .5 + i) * .02; g.globalAlpha = .85 * clamp((.66 - y) * 6); g.beginPath(); g.arc(x * w, y * h, s, 0, TAU); g.fill() } g.globalAlpha = 1;
  } },

  // Duda's snow globe; it shakes a little under a finger. The shapes come from her card.
  globo: { fundo: '#a9d8f2', tinta: '#14305f', fonte: 'Bellota', desenho(g, w, h, t, touch) {
    const wide = w > h * 1.15, u = wide ? Math.min(h * .84 / 418, w * .3 / 316) : Math.min((h - (w < 310 ? 324 : 292)) / 418, w * .8 / 356), b = { x: w * (wide ? .8 : .5), y: (wide ? (h - 418 * u) / 2 : 22) + 178 * u }, P = (d, c) => { g.fillStyle = c; g.fill(new Path2D(d)) };
    const at = (x, y, s, f) => { g.save(); g.translate(x, y); g.scale(s, s); f(); g.restore() };
    const pine = () => { P('M0-78 26-40H14L36-8H-36L-14-40H-26Z', '#2f8f6b'); P('M0-78 13-59Q4-64-2-57T-13-59Z', '#fff'); P('M-5-8h10V4H-5Z', '#7a4a35') };
    g.fillStyle = '#a9d8f2'; g.fillRect(0, 0, w, h); g.fillStyle = '#d3edfa';
    for (let i = 0; i < 40; i++) { const y = (pseudo(i + 60) + t * (.01 + pseudo(i) * .012)) % 1; g.beginPath(); g.arc((pseudo(i + 20) + Math.sin(t * .4 + i) * .01) * w, y * h, 2 + pseudo(i + 7) * 4, 0, TAU); g.fill() }
    g.save(); g.translate(b.x, b.y); g.rotate(Math.sin(t * 9) * .035 * touch); g.scale(u, u);
    P('M-128 128H128L158 226Q160 240 146 240H-146Q-160 240-158 226Z', '#d8354e'); P('M92 128H128L158 226Q160 240 146 240H112Z', '#b51f38'); P('M-146 178H-143L143 178 145 185H-145Z', '#ffd257');
    g.fillStyle = '#fff'; g.font = '700 42px Bellota,Georgia,serif'; g.textAlign = 'center'; g.fillText('Duda', 0, 224);
    g.save(); g.beginPath(); g.arc(0, 0, 178, 0, TAU); g.clip(); g.translate(-200, -200);
    g.fillStyle = '#2b5596'; g.fillRect(0, 0, 400, 400); P('M0 268Q80 214 160 256T310 238Q370 226 410 262V400H0Z', 'rgba(255,255,255,.28)');
    P('M0 306Q100 284 205 294T400 300V400H0Z', '#fff'); P('M0 344Q140 316 260 332T400 326V400H0Z', '#dcebf7');
    at(78, 300, 1, pine); at(330, 302, 1.25, pine); at(292, 304, .8, pine);
    at(192, 302, 1.12, () => {
      for (let i = 0; i < 3; i++) { const k = (t * .22 + i / 3) % 1; g.globalAlpha = .75 * (1 - k); g.fillStyle = '#fff'; g.beginPath(); g.arc(46 + Math.sin(k * 5) * 8, -160 - k * 34, 6 + k * 8, 0, TAU); g.fill() } g.globalAlpha = 1;
      P('M34-150h24v52H34Z', '#a83246'); P('M30-154h32v11H30Z', '#fff'); P('M-66-92H66V0H-66Z', '#ffe9c9'); P('M-84-84 0-160 84-84Z', '#d8354e');
      P('M-92-80Q-86-92-78-96L-10-160Q0-170 10-160L78-96Q86-92 92-80 84-72 74-80 64-88 56-94 46-90 40-104 30-104 24-120 10-122 0-138-14-124-26-118-32-102-44-100-50-86-64-88-72-72-82-76-88-74-92-80Z', '#fff');
      P('M-15 0v-40a15 15 0 0 1 30 0V0Z', '#1f7f73'); halo(g, -41, -46, 34, .7); halo(g, 41, -46, 34, .7); P('M-54-60h26v28h-26ZM28-60h26v28H28Z', '#ffd257');
      g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(new Path2D('M-41-60v28M-54-46h26M41-60v28M28-46h26'));
    });
    g.fillStyle = '#fff'; for (let i = 0; i < 60; i++) { const y = (pseudo(i + 3) + t * (.05 + pseudo(i) * .05)) % 1, x = pseudo(i + 50) + Math.sin(t * .8 + i) * .02 + touch * .05 * Math.sin(t * 5 + i * 2); g.beginPath(); g.arc(x * 400, y * 400, 2 + pseudo(i + 9) * 3, 0, TAU); g.fill() }
    g.restore();
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 178, 0, TAU); g.stroke(); g.lineCap = 'round'; g.lineWidth = 11; g.globalAlpha = .55; g.beginPath(); g.arc(0, 0, 152, 3.45, 4.2); g.stroke(); g.globalAlpha = 1;
    g.restore();
  } },

  // Ju's paper card for Marcelo: waves under a drifting light, and the round seal with their initials
  ondas: { fundo: '#0c2f45', tinta: '#f2fbf9', fonte: 'Caveat', desenho(g, w, h, t, touch) {
    const b = palco(w, h), r = clamp(Math.min(w, h) / 8, 40, 76), gx = .5 - .4 * Math.cos(t * .35), gy = .42 + .2 * Math.sin(t * .5);
    for (let k = 0; k * r / 2 < h + r * 1.5; k++) for (let x = (k % 2) * r - r; x < w + r * 2; x += 2 * r) {
      const y = k * r / 2 + Math.sin(t * 1.1 + x / r * .55 + k * .5) * r * (.09 + .07 * touch), glow = Math.exp(-(((x / w - gx) / .5) ** 2 + ((y / h - gy) / .28) ** 2));
      const base = mixc(mixc(mixc([52, 68, 112], [24, 92, 112], clamp(y / h * 1.6)), [28, 160, 140], glow), [12, 47, 69], clamp((y / h - .5) / .28)), line = mixc(base, [190, 245, 232], (.2 + .38 * glow) * (1 - .8 * clamp((y / h - .5) / .3)));
      for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(x, y, r * (1 - i * .25), 0, TAU); g.fillStyle = rgb(mixc(base, [6, 24, 48], .1 * i)); g.fill(); g.lineWidth = r * .045; g.strokeStyle = rgb(line); g.stroke() }
    }
    const R = b.r * .82; if (w <= h * 1.15) b.y -= b.r * .22; g.fillStyle = 'rgba(4,24,38,.35)'; g.beginPath(); g.arc(b.x, b.y + R * .07, R * 1.02, 0, TAU); g.fill(); g.fillStyle = '#fbfcfa'; g.beginPath(); g.arc(b.x, b.y, R, 0, TAU); g.fill();
    g.strokeStyle = '#14807f'; g.lineWidth = 2; g.beginPath(); g.arc(b.x, b.y, R * .93, 0, TAU); g.stroke();
    g.fillStyle = '#1c2547'; g.font = `400 ${R * .5}px "Great Vibes",cursive`; g.textAlign = 'center'; g.fillText('J', b.x - R * .36, b.y + R * .16); g.fillText('M', b.x + R * .4, b.y + R * .16);
    const p = (t % 1.6) / 1.6, pulso = 1 + .22 * Math.exp(-(((p - .12) / .07) ** 2)) + .08 * Math.exp(-(((p - .3) / .06) ** 2)); g.fillStyle = '#d92f5c'; g.beginPath(); coracao(g, b.x + R * .02, b.y + R * .02, R * .085 * pulso * (1 + .3 * touch)); g.fill();
  } }
};
