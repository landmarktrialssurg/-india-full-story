// Kaz-Studio-inspired scene clips (map route, motion cards, flat Kurzgesagt-style globe) in the series' dark-and-gold look.
// Slow, calm timing (Ujjwal, 2 Jan 2027: "slow down the motions"). window.SPEC is set before frame(t) is called.
const W = 1920, H = 1080, LB = 110;
const GOLD = '#e3b45f', CREAM = '#f3e6cc', OCHRE = '#c8643a', HIC = 'rgba(243,230,204,0.85)';
const mapC = document.getElementById('map'), ov = document.getElementById('ov');
const MW = 3000, MH = 2200; mapC.width = MW; mapC.height = MH;
mapC.style.left = (W - MW) / 2 + 'px'; mapC.style.top = (H - MH) / 2 + 'px';
const m = mapC.getContext('2d'), o = ov.getContext('2d');
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const prog = (t, a, b) => clamp((t - a) / (b - a));
const eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const eout = x => 1 - Math.pow(1 - x, 3);
const soft = x => { const c1 = 0.9, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }; // gentle overshoot
const lerp = (a, b, x) => a + (b - a) * x;
function txt(g, s, x, y, font, col, al = 'center', a = 1, glow) { if (a <= 0 || !s) return; g.save(); g.globalAlpha *= a; g.font = font; g.fillStyle = col; g.textAlign = al; g.textBaseline = 'middle'; if (glow) { g.shadowColor = glow; g.shadowBlur = 24; } g.fillText(s, x, y); g.restore(); }
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const STARS = (() => { const r = rng(7); return Array.from({ length: 160 }, () => ({ x: r() * W, y: r() * H, s: r() * 2 + .5, p: r() * 6.28 })); })();
const K0 = Math.cos(28 * Math.PI / 180);
const wp = ll => [(ll[0] - 72) * K0, -(ll[1] - 30)];
const LANDW = [...LAND.main, ...LAND.lanka].map(r => r.map(wp));

// ---------------- map route ----------------
function route(t, S) {
  const D = S.dur, RW = S.stops.map(s => wp(s.ll));
  const SEGL = RW.slice(1).map((p, i) => Math.hypot(p[0] - RW[i][0], p[1] - RW[i][1])), TOTL = SEGL.reduce((a, b) => a + b, 0);
  const along = p => { let d = p * TOTL; for (let i = 0; i < SEGL.length; i++) { if (d <= SEGL[i] || i === SEGL.length - 1) { const f = clamp(d / SEGL[i]); return { i, f, pt: [lerp(RW[i][0], RW[i + 1][0], f), lerp(RW[i][1], RW[i + 1][1], f)] }; } d -= SEGL[i]; } };
  const tA = 1.0, tB = Math.max(tA + 3, D - 3.2), tP = tB + .2, tQ = Math.min(D - .4, tB + 2.4);
  const p = eio(prog(t, tA, tB)), a = along(p), pull = eio(prog(t, tP, tQ));
  const xs = RW.map(q => q[0]), ys = RW.map(q => q[1]); const mid = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  const span = Math.max(Math.max(...xs) - Math.min(...xs), (Math.max(...ys) - Math.min(...ys)) * 1.7, 4);
  const zf = Math.min(90, 880 / span), zn = S.zoom || 110;
  const c = [lerp(a.pt[0], mid[0], pull), lerp(a.pt[1], mid[1], pull)], z = lerp(zn, zf, pull);
  mapC.style.transform = `rotateX(${lerp(40, 30, pull)}deg) translateY(${lerp(50, 20, pull)}px)`;
  const P = q => [MW / 2 + (q[0] - c[0]) * z, MH / 2 + lerp(130, -20, pull) + (q[1] - c[1]) * z];
  const bg = m.createRadialGradient(MW / 2, MH / 2, 100, MW / 2, MH / 2, 1600); bg.addColorStop(0, '#1d1208'); bg.addColorStop(1, '#070302'); m.fillStyle = bg; m.fillRect(0, 0, MW, MH);
  m.strokeStyle = 'rgba(227,180,95,0.07)'; m.lineWidth = 1.5;
  for (let lo = 56; lo <= 100; lo += 2) { m.beginPath(); m.moveTo(...P(wp([lo, 5]))); m.lineTo(...P(wp([lo, 45]))); m.stroke(); }
  for (let la = 4; la <= 46; la += 2) { m.beginPath(); m.moveTo(...P(wp([55, la]))); m.lineTo(...P(wp([101, la]))); m.stroke(); }
  for (const [dy, col] of [[14, '#050201'], [0, '#22160a']]) { m.fillStyle = col; for (const r of LANDW) { m.beginPath(); r.forEach((q, i) => { const s = P(q); i ? m.lineTo(s[0], s[1] + dy) : m.moveTo(s[0], s[1] + dy); }); m.closePath(); m.fill(); } }
  m.save(); m.shadowColor = 'rgba(227,180,95,0.55)'; m.shadowBlur = 18; m.strokeStyle = 'rgba(227,180,95,0.8)'; m.lineWidth = 3;
  for (const r of LANDW) { m.beginPath(); r.forEach((q, i) => { const s = P(q); i ? m.lineTo(...s) : m.moveTo(...s); }); m.closePath(); m.stroke(); } m.restore();
  for (const [n, h, ll] of (S.regions || [])) { const s = P(wp(ll)); txt(m, n, s[0], s[1], '600 30px InterB', 'rgba(227,180,95,0.38)'); txt(m, h, s[0], s[1] + 36, '26px Dev', 'rgba(227,180,95,0.32)'); }
  const pts = [RW[0]]; for (let i = 0; i < a.i; i++) pts.push(RW[i + 1]); pts.push(a.pt); const sp = pts.map(P);
  m.save(); m.lineCap = 'round'; m.lineJoin = 'round';
  m.strokeStyle = 'rgba(0,0,0,0.6)'; m.lineWidth = 20; m.beginPath(); sp.forEach((s, i) => i ? m.lineTo(s[0], s[1] + 10) : m.moveTo(s[0], s[1] + 10)); m.stroke();
  m.shadowColor = 'rgba(255,200,110,0.9)'; m.shadowBlur = 30; m.strokeStyle = GOLD; m.lineWidth = 13; m.beginPath(); sp.forEach((s, i) => i ? m.lineTo(...s) : m.moveTo(...s)); m.stroke();
  m.shadowBlur = 0; m.strokeStyle = '#fff3d6'; m.lineWidth = 4; m.stroke(); m.restore();
  const last = RW.length - 1;
  S.stops.forEach((r, i) => {
    const at = i === 0 ? 0 : SEGL.slice(0, i).reduce((x, y) => x + y, 0);
    const reached = i === 0 ? prog(t, .4, 1.2) : Math.max(clamp((p * TOTL - at) / .5 + .35), i === last ? prog(t, tB - .2, tB + .6) : 0);
    if (reached <= 0) return; const s = P(RW[i]); const e = soft(reached);
    m.save(); m.globalAlpha = clamp(reached * 2); m.fillStyle = i === last ? OCHRE : GOLD; m.beginPath(); m.arc(s[0], s[1], 13 * e, 0, 7); m.fill(); m.strokeStyle = '#0a0502'; m.lineWidth = 4; m.stroke(); m.restore();
    const side = r.side || (i === last ? 1 : (i % 2 ? -1 : 1)), dy = r.dy || 0, lx = s[0] + side * (i === last ? 80 : 36), al = side > 0 ? 'left' : 'right';
    txt(m, r.n, lx, s[1] - 14 + dy, '700 40px Playfair', CREAM, al, clamp(reached * 2), 'rgba(0,0,0,0.9)'); txt(m, r.h, lx, s[1] + 30 + dy, '32px Dev', GOLD, al, clamp(reached * 2), 'rgba(0,0,0,0.9)');
  });
  if (p < 1) { const s = P(a.pt); m.save(); m.shadowColor = '#ffd27a'; m.shadowBlur = 40; m.fillStyle = '#fff3d6'; m.beginPath(); m.arc(s[0], s[1], 15 + 2 * Math.sin(t * 5), 0, 7); m.fill(); m.restore(); }
  const pd = prog(t, tB - .1, tB + 1.0); if (pd > 0) {
    const s = P(RW[last]); const y = s[1] - 90 - (1 - eout(pd)) * 240; const sq = pd > .85 ? 1 + .08 * Math.sin((pd - .85) / .15 * Math.PI) : 1;
    m.save(); m.translate(s[0], y); m.scale(1, sq); m.fillStyle = OCHRE; m.shadowColor = 'rgba(200,100,58,0.8)'; m.shadowBlur = 25;
    m.beginPath(); m.arc(0, 0, 34, Math.PI * .8, Math.PI * 2.2); m.lineTo(0, 90); m.closePath(); m.fill(); m.shadowBlur = 0; m.fillStyle = CREAM; m.beginPath(); m.arc(0, 0, 13, 0, 7); m.fill(); m.restore();
  }
  // year card
  const ya = prog(t, .2, 1.2); if (ya > 0) {
    const yr = Math.round(lerp(S.years[0], S.years[1], eio(prog(t, tA, tB))));
    o.save(); o.globalAlpha = ya; o.translate(0, (1 - eout(ya)) * -30);
    rr(o, 70, LB + 40, 470, 150, 22); o.fillStyle = 'rgba(20,12,5,0.88)'; o.fill(); o.strokeStyle = 'rgba(227,180,95,0.7)'; o.lineWidth = 2; o.stroke();
    o.fillStyle = GOLD; o.beginPath(); o.moveTo(112, LB + 82); o.lineTo(142, LB + 82); o.lineTo(112, LB + 148); o.lineTo(142, LB + 148); o.closePath(); o.fill();
    txt(o, `c. ${yr} CE`, 170, LB + 98, '700 58px Playfair', CREAM, 'left');
    txt(o, p < 1 ? S.card[0] : S.card[1], 172, LB + 150, '600 20px InterB', GOLD, 'left'); o.restore();
  }
  const d = prog(t, tB + .6, tB + 1.6); if (d > 0) {
    const x = W - 70 - 680, y = LB + 40;
    o.save(); o.globalAlpha = d; o.translate(0, (1 - soft(d)) * 40);
    rr(o, x, y, 680, 170, 22); o.fillStyle = 'rgba(20,12,5,0.9)'; o.fill(); o.strokeStyle = OCHRE; o.lineWidth = 3; o.stroke();
    txt(o, S.dest[0], x + 36, y + 52, '700 44px Playfair', CREAM, 'left'); txt(o, S.dest[1], x + 36, y + 102, '32px Dev', GOLD, 'left'); txt(o, S.dest[2], x + 38, y + 142, '600 19px InterB', HIC, 'left'); o.restore();
  }
}

// ---------------- motion cards (one calm card per clip) ----------------
function cards(t, S) {
  const D = S.dur;
  o.fillStyle = S.bg || '#130b05'; o.fillRect(0, 0, W, H);
  const g = o.createRadialGradient(W / 2, H / 2, 50, W / 2, H / 2, 1100); g.addColorStop(0, 'rgba(227,180,95,0.13)'); g.addColorStop(1, 'rgba(0,0,0,0)'); o.fillStyle = g; o.fillRect(0, 0, W, H);
  const push = 1 + .035 * (t / D); o.save(); o.translate(W / 2, H / 2); o.scale(push, push); o.translate(-W / 2, -H / 2);
  const land = clamp((t - .2) / 1.0), e = soft(land), cw = 1180, ch = S.rows ? 640 : S.chips ? 580 : 460, cx = W / 2 - cw / 2, cy = H / 2 - ch / 2 + (1 - e) * 90 + 10;
  o.save(); o.globalAlpha = clamp(land * 2.5); o.translate(W / 2, cy + ch / 2); const sc = .9 + .1 * e; o.scale(sc, sc); o.translate(-W / 2, -(cy + ch / 2));
  o.shadowColor = 'rgba(0,0,0,0.6)'; o.shadowBlur = 50; o.shadowOffsetY = 20; rr(o, cx, cy, cw, ch, 34); o.fillStyle = '#1b1108'; o.fill(); o.shadowColor = 'transparent';
  o.strokeStyle = 'rgba(227,180,95,0.75)'; o.lineWidth = 2.5; o.stroke();
  const yr = S.y0 != null ? Math.round(lerp(S.y0, S.y1, eout(prog(t, .6, 2.6)))) : null;
  txt(o, S.big.replace('{Y}', yr), W / 2, cy + 110, (S.rows || S.chips) ? '700 80px Playfair' : '700 112px Playfair', GOLD, 'center', 1, 'rgba(227,180,95,0.45)');
  const ul = eout(prog(t, 1.0, 2.0)); o.strokeStyle = GOLD; o.lineWidth = 4; o.beginPath(); o.moveTo(W / 2 - 240 * ul, cy + 188); o.lineTo(W / 2 + 240 * ul, cy + 188); o.stroke();
  if (S.t) txt(o, S.t, W / 2, cy + 250, '700 48px InterB', CREAM, 'center', prog(t, .9, 1.6));
  if (S.h) txt(o, S.h, W / 2, S.t ? cy + 318 : cy + 236, '40px Dev', HIC, 'center', prog(t, 1.1, 1.8));
  if (S.chip) { const pa = soft(prog(t, 1.8, 2.6)); if (pa > 0) { o.save(); o.font = '600 26px InterB'; const w = o.measureText(S.chip).width + 60; o.translate(W / 2, cy + ch - 20); o.scale(pa, pa); rr(o, -w / 2, -28, w, 56, 28); o.fillStyle = GOLD; o.fill(); txt(o, S.chip, 0, 1, '600 26px InterB', '#1b1108'); o.restore(); } }
  const n = (S.chips || S.rows || []).length, t0 = 1.6, step = Math.max(1.2, (D - 3.5 - t0) / Math.max(1, n));
  if (S.chips) S.chips.forEach((c, i) => { const pa = soft(prog(t, t0 + i * step, t0 + i * step + .8)); if (pa <= 0) return; const x = W / 2 + (i - (n - 1) / 2) * 360; o.save(); o.translate(x, cy + 420); o.scale(pa, pa); rr(o, -170, -74, 340, 148, 24); o.fillStyle = i === 0 ? OCHRE : '#3a2610'; o.fill(); o.strokeStyle = 'rgba(227,180,95,0.6)'; o.stroke(); txt(o, c[0], 0, -22, c[0].length > 18 ? '700 24px InterB' : '700 28px InterB', CREAM); txt(o, c[1], 0, 26, '28px Dev', GOLD); o.restore(); });
  if (S.rows) S.rows.forEach((r, i) => { const pa = prog(t, t0 + i * step, t0 + i * step + .9); if (pa <= 0) return; const y = cy + 300 + i * 110; o.save(); o.globalAlpha = pa; o.translate((1 - eout(pa)) * -60, 0);
    rr(o, cx + 70, y - 44, cw - 140, 88, 18); o.fillStyle = i === n - 1 ? 'rgba(200,100,58,0.35)' : 'rgba(58,38,16,0.8)'; o.fill();
    txt(o, r[0], cx + 110, y, '700 40px Playfair', GOLD, 'left'); txt(o, r[1], cx + 420, y - 14, '700 34px InterB', CREAM, 'left'); txt(o, r[2], cx + 420, y + 24, '28px Dev', HIC, 'left'); o.restore(); });
  o.restore(); o.restore();
}

// ---------------- flat Kurzgesagt-style globe ----------------
function ortho(ll, c, R) { const d = Math.PI / 180, l = (ll[0] - c[0]) * d, p = ll[1] * d, p0 = c[1] * d; const cosc = Math.sin(p0) * Math.sin(p) + Math.cos(p0) * Math.cos(p) * Math.cos(l); return [R * Math.cos(p) * Math.sin(l), -R * (Math.cos(p0) * Math.sin(p) - Math.sin(p0) * Math.cos(p) * Math.cos(l)), cosc > 0]; }
const CASIA = [[52, 37], [56, 44], [62, 48], [70, 50], [78, 47], [82, 43], [78, 40], [74, 38.5], [70, 37.5], [66, 36], [60, 35.5], [54, 36]];
function flat(t, S) {
  const D = S.dur;
  const g = o.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1c0f06'); g.addColorStop(1, '#070302'); o.fillStyle = g; o.fillRect(0, 0, W, H);
  const hz = o.createRadialGradient(W * .6, H * .45, 50, W * .6, H * .45, 900); hz.addColorStop(0, 'rgba(200,100,58,0.18)'); hz.addColorStop(1, 'rgba(0,0,0,0)'); o.fillStyle = hz; o.fillRect(0, 0, W, H);
  for (const s of STARS) { o.globalAlpha = .35 + .3 * Math.sin(t * 1.2 + s.p); o.fillStyle = s.s > 2 ? '#ffd9a0' : '#c9a27a'; o.fillRect(s.x, s.y, s.s, s.s); } o.globalAlpha = 1;
  for (const [x, y, ph] of [[300, 240, 0], [1620, 300, 2], [1480, 820, 4], [420, 760, 1]]) { const k = 10 + 5 * Math.sin(t * 1.6 + ph); o.save(); o.translate(x, y); o.fillStyle = '#ffe2a8'; o.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? k * .25 : k, a = i * Math.PI / 4; o.lineTo(r * Math.cos(a), r * Math.sin(a)); } o.fill(); o.restore(); }
  const dIn = soft(clamp(t / 1.6)), R = S.R || 330, cx = 900, cy = 500 - (1 - dIn) * 700, c = S.center || [72, 32];
  o.save(); o.shadowColor = 'rgba(227,180,95,0.55)'; o.shadowBlur = 90; o.fillStyle = '#20343a'; o.beginPath(); o.arc(cx, cy, R, 0, 7); o.fill(); o.restore();
  o.save(); o.beginPath(); o.arc(cx, cy, R, 0, 7); o.clip();
  const poly = (rs, col) => { o.fillStyle = col; for (const r of rs) { o.beginPath(); let any = false; r.forEach(q => { const [x, y, vis] = ortho(q, c, R); if (vis) any = true; o.lineTo(cx + x, cy + y); }); o.closePath(); if (any) o.fill(); } };
  if (S.asia !== false) poly([CASIA], '#b07a35'); poly([...LAND.main, ...LAND.lanka], '#d9a14f');
  o.fillStyle = 'rgba(8,4,10,0.55)'; o.beginPath(); o.arc(cx - R * 1.3, cy, R * 1.0, 0, 7); o.fill(); o.restore();
  if (S.arc) { const a0 = ortho(S.arc[0], c, R), a1 = ortho(S.arc[1], c, R), ar = eio(prog(t, S.arcT || 2.5, (S.arcT || 2.5) + 2.5));
    if (ar > 0) { o.save(); o.setLineDash([14, 12]); o.strokeStyle = '#fff1d0'; o.lineWidth = 5; o.beginPath(); const N = 40; for (let i = 0; i <= N * ar; i++) { const f = i / N, x = lerp(a0[0], a1[0], f), y = lerp(a0[1], a1[1], f) - Math.sin(f * Math.PI) * 110; i ? o.lineTo(cx + x, cy + y) : o.moveTo(cx + x, cy + y); } o.stroke(); o.restore(); } }
  S.pills.forEach(([n, h, ll, col, t0, dx, dy]) => {
    const pa = soft(prog(t, t0, t0 + .7)); if (pa <= 0) return; const [x, y] = ortho(ll, c, R); const px = cx + x + dx, py = cy + y + dy;
    o.save(); o.globalAlpha = clamp(pa * 2); o.strokeStyle = 'rgba(255,240,210,0.8)'; o.lineWidth = 3; o.beginPath(); o.moveTo(cx + x, cy + y); o.lineTo(px, py); o.stroke();
    o.fillStyle = '#fff'; o.beginPath(); o.arc(cx + x, cy + y, 8, 0, 7); o.fill(); o.restore();
    o.save(); o.translate(px, py); o.scale(pa, pa); o.font = '700 30px InterB'; const w = Math.max(230, o.measureText(n).width + 60); rr(o, -w / 2, -46, w, 92, 46); o.fillStyle = col; o.fill(); txt(o, n, 0, -12, '700 30px InterB', '#fff'); txt(o, h, 0, 24, '26px Dev', '#fff2d6'); o.restore();
  });
  if (S.tag) { const ht = soft(prog(t, S.tag[2], S.tag[2] + .8)); if (ht > 0) { o.save(); o.translate(1500, 330); o.scale(ht, ht); o.font = '700 34px InterB'; const w = o.measureText(S.tag[0]).width + 90; rr(o, -w / 2, -48, w, 96, 48); o.fillStyle = GOLD; o.fill(); txt(o, S.tag[0], 0, -10, '700 34px InterB', '#1b1108'); txt(o, S.tag[1], 0, 26, '24px Dev', '#3a2206'); o.restore(); } }
  let cur = null; for (const cc of S.caps) if (t >= cc[2]) cur = cc; if (cur) { const ca = prog(t, cur[2], cur[2] + .6); txt(o, cur[0], W / 2, 870, '700 48px InterB', '#ffffff', 'center', ca, 'rgba(0,0,0,0.8)'); txt(o, cur[1], W / 2, 925, '36px Dev', GOLD, 'center', ca, 'rgba(0,0,0,0.8)'); }
}

function frame(t) {
  const S = window.SPEC; o.clearRect(0, 0, W, H);
  if (S.type === 'route') { mapC.style.display = 'block'; route(t, S); } else { mapC.style.display = 'none'; (S.type === 'cards' ? cards : flat)(t, S); }
  o.fillStyle = '#000'; o.fillRect(0, 0, W, LB); o.fillRect(0, H - LB, W, LB);
  txt(o, 'INDIA: THE FULL STORY', 60, LB / 2, '700 20px InterB', GOLD, 'left', .75);
  txt(o, S.header || '', W - 60, LB / 2, '700 20px InterB', 'rgba(243,230,204,0.8)', 'right', .75);
  const f = Math.max(1 - clamp(t / .5), 1 - clamp((S.dur - t) / .5)); if (f > 0) { o.fillStyle = `rgba(10,5,2,${f})`; o.fillRect(0, LB, W, H - 2 * LB); }
}
window.frame = frame;
