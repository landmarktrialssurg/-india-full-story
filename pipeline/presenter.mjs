// "Itihas Dost" (इतिहास दोस्त): the channel's original animated explainer character.
// A cheerful young student storyteller (big eyes, swept hair, red kurta, gold scarf, satchel, pointer stick).
// Drawn with canvas paths every frame. Expressive by design:
//  - a MOOD per scene (explain on maps, curious on questions, excited on the quiz, happy on title/end, friendly talk),
//    blended over ~0.4 s: brows, eye shape, smile, head tilt, lean, bounce speed all change;
//  - lip-sync from the narration loudness (mouth.json) with varied mouth shapes (ah / ee / oo / closed);
//  - EMPHASIS from the voice (sudden rises in loudness) drives nods, brow pops, a squash-and-stretch bob
//    and beat gestures of the free hand;
//  - eyes glance at the content and back, random blinks, happy ^^ eyes when smiling;
//  - a little reaction pop at the start of a scene (? on questions, ! on the quiz, sparkles on maps, ★ on title/end).
//   import { makePresenter, kindOf, contentTransform, makeEdgeCover } from './presenter.mjs';
//   const P = makePresenter({ W, H, FPS, mouth: JSON.parse(fs.readFileSync(D2 + 'mouth.json')) });
//   in frame(t): P.draw(ctx, t, { kind, prevKind, u, start, total })
// kind: 'map' | 'question' | 'quiz' | 'title' | 'end' | 'talk' | 'hidden'

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const eout = x => 1 - Math.pow(1 - x, 3);
const eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const eback = x => { const c = 2.2; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const lerp = (a, b, x) => a + (b - a) * x;
const hash = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

const C = {
  skin: '#c68a5c', skinD: '#a86f47', hair: '#1c120c', kurta: '#b3343f', kurtaD: '#8a2530',
  scarf: '#e3b45f', scarfD: '#b8873a', white: '#fbf3e4', mouth: '#4a1a14', tongue: '#d0625a',
  stick: '#6b4423', tip: '#ffd27a', rim: '#e3b45f', strap: '#6b4423',
};

// arm poses [shoulder, elbow] radians from straight down; near arm: positive = toward the content (left),
// far arm: positive = outward to the right.
const NEAR = { rest: [0.2, 0.3], point: [1.3, 0.2], up: [2.5, 0.35], wave: [2.55, 0.9], chin: [0.45, 2.45], open: [0.9, 1.0] };
const FAR = { rest: [0.15, 0.35], beat: [0.7, 1.3], hip: [0.55, -1.6], pump: [2.2, 1.1], open: [1.0, 0.9], wave: [0.35, 0.6] };

// moods: brow raise L/R (px), brow tilt, eye open, smile (0..1), head tilt (rad), lean (rad), bounce speed, look (x,y)
const MOOD = {
  talk:     { bl: 2, br: 2, bt: 0, eye: 1.0, smile: .55, tilt: .02, lean: 0, bs: 2.2, lx: 0, ly: 0 },
  map:      { bl: 9, br: 0, bt: .12, eye: 1.0, smile: .6, tilt: -.05, lean: -.06, bs: 2.0, lx: -5, ly: 1 },
  question: { bl: 12, br: -2, bt: .25, eye: 1.05, smile: .15, tilt: -.16, lean: -.02, bs: 1.4, lx: -3, ly: -5 },
  quiz:     { bl: 10, br: 10, bt: 0, eye: 1.18, smile: .9, tilt: .05, lean: .02, bs: 3.4, lx: -4, ly: 0 },
  title:    { bl: 8, br: 8, bt: 0, eye: 1.0, smile: 1, tilt: .08, lean: 0, bs: 2.8, lx: 0, ly: 0 },
  end:      { bl: 8, br: 8, bt: 0, eye: 1.0, smile: 1, tilt: .1, lean: 0, bs: 2.8, lx: 0, ly: 0 },
  hidden:   { bl: 0, br: 0, bt: 0, eye: 1, smile: .5, tilt: 0, lean: 0, bs: 2, lx: 0, ly: 0 },
};
const mix = (a, b, k) => Object.fromEntries(Object.keys(a).map(n => [n, lerp(a[n], b[n], k)]));

export function makePresenter({ W = 1920, H = 1080, FPS = 30, mouth = [], x = 1735, base = 970, scale = 1 } = {}) {
  const env = i => mouth[Math.max(0, Math.min(mouth.length - 1, i))] || 0;
  const mouthAt = t => { const f = t * FPS, i = Math.floor(f), k = f - i; return lerp(env(i), env(i + 1), k); };
  // emphasis: how sharply the voice just got louder (decays over ~0.4 s)
  const emphAt = t => { const f = Math.floor(t * FPS); let e = 0; for (let k = 0; k < 12; k++) { const d = env(f - k) - env(f - k - 4); e = Math.max(e, d * Math.pow(.82, k)); } return clamp(e * 3.2); };

  function nearPose(kind, u) {
    if (kind === 'map') return NEAR.point; if (kind === 'question') return NEAR.chin; if (kind === 'quiz') return NEAR.up;
    if (kind === 'end' || kind === 'title') return NEAR.wave; return hash(Math.floor(u / 2.2) + 7) > .5 ? NEAR.open : NEAR.rest;
  }
  function farPose(kind, u) {
    if (kind === 'quiz') return FAR.pump; if (kind === 'end' || kind === 'title') return FAR.hip; if (kind === 'question') return FAR.hip;
    return hash(Math.floor(u / 1.8) + 3) > .45 ? FAR.beat : FAR.open;
  }

  function hand(ctx, x, y, r, open, ang) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.fillStyle = C.skin;
    if (open) { ctx.beginPath(); ctx.ellipse(0, r * .2, r * .95, r * 1.15, 0, 0, 7); ctx.fill(); ctx.strokeStyle = C.skinD; ctx.lineWidth = 2;
      for (const fx of [-.45, 0, .45]) { ctx.beginPath(); ctx.moveTo(fx * r, r * .6); ctx.lineTo(fx * r, r * 1.2); ctx.stroke(); }
      ctx.beginPath(); ctx.ellipse(-r * .95, -r * .05, r * .38, r * .22, .6, 0, 7); ctx.fill(); }
    else { ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.fillStyle = C.skinD; ctx.beginPath(); ctx.ellipse(-r * .7, -r * .2, r * .32, r * .22, .4, 0, 7); ctx.fill(); }
    ctx.restore();
  }
  function limb(ctx, sx, sy, a1, a2, l1, l2, w, color, dir = 1) {
    const ex = sx - dir * Math.sin(a1) * l1, ey = sy + Math.cos(a1) * l1;
    const hx = ex - dir * Math.sin(a1 + a2) * l2, hy = ey + Math.cos(a1 + a2) * l2;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = color; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.lineTo(hx, hy); ctx.stroke();
    return [hx, hy, dir * (a1 + a2)];
  }

  function pop(ctx, kind, u, t) {
    const a = clamp(u / .25) * clamp((2.4 - u) / .5); if (a <= 0) return;
    const sc = eback(clamp(u / .45)), y = -455 - u * 12;
    ctx.save(); ctx.globalAlpha *= a; ctx.translate(78, y); ctx.scale(sc, sc); ctx.rotate(Math.sin(t * 5) * .08);
    if (kind === 'question' || kind === 'quiz') {
      ctx.fillStyle = '#fbf3e4'; ctx.strokeStyle = C.rim; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 34, 0, 7); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-14, 28); ctx.lineTo(-26, 46); ctx.lineTo(-2, 33); ctx.fill();
      ctx.fillStyle = '#b3343f'; ctx.font = 'bold 46px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(kind === 'quiz' ? '!' : '?', 0, 3);
    } else {
      ctx.fillStyle = C.tip; for (let k = 0; k < 5; k++) { const an = k * 1.2566 + t * 2, r = 30 + 8 * Math.sin(t * 6 + k);
        ctx.save(); ctx.translate(Math.cos(an) * r, Math.sin(an) * r); ctx.rotate(t * 3); ctx.beginPath();
        for (let j = 0; j < 8; j++) { const rr = j % 2 ? 4 : 11; ctx.lineTo(Math.cos(j * .785) * rr, Math.sin(j * .785) * rr); } ctx.fill(); ctx.restore(); }
    }
    ctx.restore();
  }

  function draw(ctx, t, info = {}) {
    const { kind = 'talk', u = 0, start = 0, total = 1e9, prevKind = 'talk' } = info;
    const vis = Math.min(eout(clamp((t - start) / .9)), clamp((total - t) / 1.2)) * (kind === 'hidden' ? 0 : 1);
    if (vis <= .01) return;
    const k = eio(clamp(u / .45));
    const M = mix(MOOD[prevKind] || MOOD.talk, MOOD[kind] || MOOD.talk, k);
    const np = nearPose(kind, u), np0 = nearPose(prevKind, 99), fp = farPose(kind, u), fp0 = farPose(prevKind, 99);
    // gestures inside a scene glide between their sub-poses
    const gk = eio(clamp((u % 2.2) / .35));
    let [a1, a2] = [lerp(np0[0], np[0], k), lerp(np0[1], np[1], k)];
    let [b1, b2] = [lerp(fp0[0], fp[0], k), lerp(fp0[1], fp[1], k)];
    const m = clamp(mouthAt(t) * 1.1), e = emphAt(t), speaking = m > .1;
    if (kind === 'end' || kind === 'title') a2 += Math.sin(t * 8) * .45;
    if (kind === 'map') a1 += Math.sin(t * 1.6) * .05 + e * .15;
    if (kind === 'quiz') { b1 += Math.sin(t * 6) * .12; a1 += Math.sin(t * 3) * .05; }
    if (kind === 'talk' || kind === 'map') { b1 += e * .55; b2 -= e * .4; a1 += kind === 'talk' ? e * .35 : 0; }
    void gk;

    const bounce = Math.abs(Math.sin(t * M.bs)) * (kind === 'quiz' ? 10 : 4);
    const squash = 1 + e * .045 - (kind === 'quiz' ? Math.abs(Math.sin(t * M.bs)) * .02 : 0);
    const nod = e * 9 + m * 2;
    const s = scale * (.92 + .08 * vis);
    ctx.save(); ctx.globalAlpha *= vis;
    ctx.translate(x + (1 - vis) * 260, base); ctx.scale(s, s);

    const g = ctx.createRadialGradient(0, -180, 20, 0, -180, 240); g.addColorStop(0, `rgba(255,190,100,${.22 + e * .12})`); g.addColorStop(1, 'rgba(255,190,100,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -180, 240, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(20,12,6,0.55)'; ctx.strokeStyle = C.rim; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, -6, 150 - bounce, 22, 0, 0, 7); ctx.fill(); ctx.stroke();

    ctx.translate(0, -bounce); ctx.rotate(M.lean + Math.sin(t * .8) * .015); ctx.scale(1 / Math.sqrt(squash), squash);
    // body
    ctx.fillStyle = C.kurta; ctx.beginPath(); ctx.moveTo(-92, -10); ctx.quadraticCurveTo(-102, -165, -68, -210); ctx.lineTo(68, -210); ctx.quadraticCurveTo(102, -165, 92, -10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = C.kurtaD; ctx.fillRect(-4, -200, 8, 115);
    for (let q = 0; q < 4; q++) { ctx.fillStyle = C.scarf; ctx.beginPath(); ctx.arc(0, -186 + q * 27, 4, 0, 7); ctx.fill(); }
    // far arm (free hand: beats, hip, fist pump)
    const [fx, fy, fa] = limb(ctx, 62, -196, b1, b2, 60, 54, 26, C.kurtaD, -1);
    hand(ctx, fx, fy, 15, kind === 'talk' || kind === 'map', fa);
    // scarf + satchel strap
    ctx.fillStyle = C.scarf; ctx.beginPath(); ctx.moveTo(-70, -214); ctx.quadraticCurveTo(0, -176, 70, -214); ctx.lineTo(58, -192); ctx.quadraticCurveTo(0, -158, -58, -192); ctx.closePath(); ctx.fill();
    const sw = Math.sin(t * 2.4) * 4 + e * 6;
    ctx.fillStyle = C.scarfD; ctx.beginPath(); ctx.moveTo(-46, -194); ctx.lineTo(-60 - sw * .5, -95 + sw); ctx.lineTo(-34, -100 + sw * .7); ctx.lineTo(-27, -188); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = C.strap; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(-56, -202); ctx.lineTo(70, -40); ctx.stroke();
    ctx.fillStyle = C.strap; ctx.beginPath(); ctx.roundRect(48, -70, 52, 44, 8); ctx.fill(); ctx.fillStyle = C.scarf; ctx.fillRect(68, -62, 12, 8);
    // neck
    ctx.fillStyle = C.skinD; ctx.fillRect(-15, -244, 30, 36);

    // ---------- head ----------
    ctx.save(); ctx.translate(0, -312 + nod); ctx.rotate(M.tilt + Math.sin(t * 1.3) * .035 - e * .04);
    ctx.fillStyle = C.skinD; ctx.beginPath(); ctx.ellipse(-64, 10, 12, 17, 0, 0, 7); ctx.ellipse(64, 10, 12, 17, 0, 0, 7); ctx.fill();
    ctx.fillStyle = C.skin; ctx.beginPath(); ctx.moveTo(-64, -6); ctx.quadraticCurveTo(-66, 52, -30, 66); ctx.quadraticCurveTo(0, 78 + m * 6, 30, 66); ctx.quadraticCurveTo(66, 52, 64, -6); ctx.quadraticCurveTo(62, -76, 0, -76); ctx.quadraticCurveTo(-62, -76, -64, -6); ctx.fill();
    const hb = Math.sin(t * 3) * 2 + e * 4; // hair bounce
    ctx.fillStyle = C.hair; ctx.beginPath(); ctx.moveTo(-68, 4); ctx.quadraticCurveTo(-78, -78, -6, -88 - hb); ctx.quadraticCurveTo(10, -106 - hb * 1.5, 26, -90 - hb); ctx.quadraticCurveTo(76, -84, 68, 4);
    ctx.quadraticCurveTo(62, -30, 44, -40); ctx.quadraticCurveTo(10, -22, -30, -34); ctx.quadraticCurveTo(-52, -36, -68, 4); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-40, -40); ctx.quadraticCurveTo(-6, -70 - hb, 40, -44); ctx.quadraticCurveTo(6, -52, -40, -40); ctx.fill();
    const blush = .22 + M.smile * .15 + e * .1;
    ctx.fillStyle = `rgba(230,100,85,${blush})`; ctx.beginPath(); ctx.ellipse(-38, 30, 13, 8, 0, 0, 7); ctx.ellipse(38, 30, 13, 8, 0, 0, 7); ctx.fill();

    // eyes: glances at the content, blinks, happy ^^ when beaming and quiet
    const bt = Math.floor(t / 2.6), blinkAt = bt * 2.6 + hash(bt) * 1.6, blink = Math.abs(t - blinkAt) < .07;
    const glance = hash(Math.floor(t / 2.3) + 50) > .6 ? 1 : 0;
    const lx = M.lx - glance * 4, ly = M.ly + (glance ? 1 : 0);
    const happyEyes = M.smile > .85 && !speaking;
    const eo = M.eye + e * .12;
    for (const [ex, side] of [[-25, 'l'], [25, 'r']]) {
      if (blink || happyEyes) { ctx.strokeStyle = C.hair; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath();
        if (happyEyes) { ctx.moveTo(ex - 12, 6); ctx.quadraticCurveTo(ex, -8, ex + 12, 6); } else { ctx.moveTo(ex - 12, 3); ctx.quadraticCurveTo(ex, 9, ex + 12, 3); } ctx.stroke(); }
      else { ctx.fillStyle = C.white; ctx.beginPath(); ctx.ellipse(ex, 2, 14, 16 * eo, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#3a2214'; ctx.beginPath(); ctx.arc(ex + lx, 4 + ly, 9, 0, 7); ctx.fill(); ctx.fillStyle = '#120a06'; ctx.beginPath(); ctx.arc(ex + lx, 4 + ly, 5, 0, 7); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + lx + 3, ly, 3.2, 0, 7); ctx.fill();
        if (M.smile > .7) { ctx.fillStyle = C.skin; ctx.beginPath(); ctx.ellipse(ex, 20, 16, 7, 0, 0, 7); ctx.fill(); } } // lower-lid squint when smiling
      // brows: raise per side, tilt (curious = one up, the other flat), pop on emphasis
      const r = (side === 'l' ? M.bl : M.br) + e * 9, tl = side === 'l' ? -M.bt : M.bt * .3;
      ctx.save(); ctx.translate(ex, -24 - r); ctx.rotate(tl); ctx.strokeStyle = C.hair; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-12, 2); ctx.quadraticCurveTo(0, -5, 12, 2); ctx.stroke(); ctx.restore();
    }
    ctx.strokeStyle = C.skinD; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-3, 22); ctx.quadraticCurveTo(0, 26, 3, 22); ctx.stroke();

    // mouth: shapes vary while speaking (ah / ee / oo), smile or "o" when quiet
    const my = 42;
    if (!speaking) {
      if (kind === 'question') { ctx.fillStyle = C.mouth; ctx.beginPath(); ctx.ellipse(4, my, 6, 7, 0, 0, 7); ctx.fill(); }
      else { const w = 14 + M.smile * 8, d = 6 + M.smile * 14; ctx.fillStyle = C.mouth; ctx.beginPath(); ctx.moveTo(-w, my - 4); ctx.quadraticCurveTo(0, my - 4 + d, w, my - 4); ctx.quadraticCurveTo(0, my + 2, -w, my - 4); ctx.fill();
        if (M.smile > .75) { ctx.fillStyle = C.white; ctx.beginPath(); ctx.moveTo(-w * .8, my - 3); ctx.quadraticCurveTo(0, my + 1, w * .8, my - 3); ctx.lineTo(w * .7, my); ctx.quadraticCurveTo(0, my + 4, -w * .7, my); ctx.fill(); } }
    } else {
      const v = hash(Math.floor(t * 9) + 1), shape = v < .45 ? 'ah' : v < .75 ? 'ee' : 'oo';
      let mw = shape === 'ee' ? 17 + m * 5 : shape === 'oo' ? 8 + m * 3 : 12 + m * 4, mh = shape === 'ee' ? 3 + m * 5 : shape === 'oo' ? 6 + m * 7 : 4 + m * 11;
      mw += M.smile * 3;
      ctx.fillStyle = C.mouth; ctx.beginPath(); ctx.ellipse(0, my, mw, mh, 0, 0, 7); ctx.fill();
      if (shape !== 'oo') { ctx.fillStyle = C.white; ctx.fillRect(-mw * .65, my - mh + 1, mw * 1.3, Math.min(5, mh * .45)); }
      ctx.fillStyle = C.tongue; ctx.beginPath(); ctx.ellipse(0, my + mh * .5, mw * .55, mh * .38, 0, 0, 7); ctx.fill();
    }
    ctx.restore();

    // near arm with pointer stick (or a free hand on the chin / waving)
    const [hx, hy2, ang] = limb(ctx, -62, -196, a1, a2, 64, 58, 28, C.kurta, 1);
    if (kind === 'map' || kind === 'quiz' || kind === 'talk') {
      ctx.save(); ctx.translate(hx, hy2); ctx.rotate(ang + Math.PI);
      ctx.strokeStyle = C.stick; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -120); ctx.stroke();
      const tg = ctx.createRadialGradient(0, -124, 1, 0, -124, 24); tg.addColorStop(0, 'rgba(255,230,160,1)'); tg.addColorStop(1, 'rgba(255,200,100,0)');
      ctx.fillStyle = tg; ctx.beginPath(); ctx.arc(0, -124, 22 + Math.sin(t * 6) * 3 + e * 10, 0, 7); ctx.fill(); ctx.fillStyle = C.tip; ctx.beginPath(); ctx.arc(0, -124, 6, 0, 7); ctx.fill();
      ctx.restore(); hand(ctx, hx, hy2, 15, false, ang);
    } else hand(ctx, hx, hy2, 16, true, ang + Math.PI);

    if (u < 2.4 && kind !== 'talk') pop(ctx, kind, u, t);
    ctx.restore();
  }
  return { draw };
}

// Map a scene definition from the renderer's S table to a presenter kind.
export function kindOf(sc) {
  const t = sc && sc.ov && sc.ov.t;
  if (t === 'end') return 'end';
  if (t === 'title' || t === 'kicker' && !sc.map) return 'title';
  if (t === 'quiz') return 'quiz';
  if (t === 'bigq') return 'question';
  if (sc && sc.map >= .9) return 'map';
  return 'talk';
}

// Shrink the scene into the area left of the character (call before drawing map + overlays).
export const CONTENT = { k: .84, x0: 20 };
export function contentTransform(ctx, W, H, on = 1) { const k = 1 - (1 - CONTENT.k) * on; ctx.translate(CONTENT.x0 * on, H / 2 * (1 - k)); ctx.scale(k, k); }

// A copy of the background that fades in from x0 to x1: draw it after the scaled content to hide
// the content layer's right edge (everything right of x1 shows the plain background).
export function makeEdgeCover(createCanvas, bg, W, H, x0 = 1500, x1 = 1640) {
  const c = createCanvas(W, H), x = c.getContext('2d'); x.drawImage(bg, 0, 0);
  const g = x.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.globalCompositeOperation = 'destination-out'; x.fillStyle = g; x.fillRect(0, 0, x1, H); return c;
}
