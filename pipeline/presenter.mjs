// "Itihas Dost" (इतिहास दोस्त): the channel's original animated explainer character.
// A cheerful teenage/young-student storyteller (big eyes, swept hair, satchel), a gold scarf and a pointer stick.
// Drawn with canvas paths every frame: slide-in, idle bob, blinking, lip-flap from the
// narration loudness (mouth.json, one value per frame, 0..1), and a gesture per scene type.
//   import { makePresenter } from './presenter.mjs';
//   const P = makePresenter({ W, H, FPS, mouth: JSON.parse(fs.readFileSync(D2 + 'mouth.json')) });
//   in frame(t): P.draw(ctx, t, { kind, u, segDur, start, total })
// kind: 'map' | 'question' | 'quiz' | 'title' | 'end' | 'talk' | 'hidden'
// The character stands in the bottom-right corner; keep overlay text left of x ≈ 1560
// when the character is shown (the module also dims itself on 'hidden').

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const eout = x => 1 - Math.pow(1 - x, 3);
const eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const lerp = (a, b, x) => a + (b - a) * x;

const C = {
  skin: '#c68a5c', skinD: '#a86f47', hair: '#1c120c', kurta: '#b3343f', kurtaD: '#8a2530',
  scarf: '#e3b45f', scarfD: '#b8873a', glass: '#2a1a10', white: '#fbf3e4', mouth: '#4a1a14', tongue: '#c25a4a',
  stick: '#6b4423', tip: '#ffd27a', rim: '#e3b45f',
};

// arm poses: [shoulder angle, elbow angle] in radians, measured from straight down (positive = toward the viewer's left)
const POSE = {
  rest: [0.15, 0.35], point: [1.25, 0.25], up: [2.35, 0.55], wave: [2.55, 0.9], chin: [0.55, 2.35], open: [0.85, 0.9],
};

export function makePresenter({ W = 1920, H = 1080, FPS = 30, mouth = [], x = 1735, base = 970, scale = 1 } = {}) {
  let curPose = POSE.rest;
  const env = i => mouth[Math.max(0, Math.min(mouth.length - 1, i))] || 0;
  function mouthAt(t) { const f = t * FPS, i = Math.floor(f), k = f - i; return lerp(env(i), env(i + 1), k); }

  function poseFor(kind, u) {
    if (kind === 'map') return POSE.point;
    if (kind === 'question') return POSE.chin;
    if (kind === 'quiz') return POSE.up;
    if (kind === 'end' || kind === 'title') return POSE.wave;
    return Math.sin(u * .9) > .2 ? POSE.open : POSE.rest; // talking: an easy hand gesture now and then
  }

  function limb(ctx, sx, sy, a1, a2, l1, l2, w, color, hand = true) {
    const ex = sx - Math.sin(a1) * l1, ey = sy + Math.cos(a1) * l1;
    const hx = ex - Math.sin(a1 + a2) * l2, hy = ey + Math.cos(a1 + a2) * l2;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = color; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.lineTo(hx, hy); ctx.stroke();
    if (hand) { ctx.fillStyle = C.skin; ctx.beginPath(); ctx.arc(hx, hy, w * .52, 0, 7); ctx.fill(); }
    return [hx, hy, a1 + a2];
  }

  function draw(ctx, t, info = {}) {
    const { kind = 'talk', u = 0, start = 0, total = 1e9, prevKind = 'talk' } = info;
    // visibility: slides in after the sting, out for the last second
    const vis = Math.min(eout(clamp((t - start) / .9)), clamp((total - t) / 1.2)) * (kind === 'hidden' ? 0 : 1);
    if (vis <= .01) return;
    const target = poseFor(kind, u), from = poseFor(prevKind, 99), pk = eio(clamp(u / .5));
    curPose = [lerp(from[0], target[0], pk), lerp(from[1], target[1], pk)];
    let [a1, a2] = curPose;
    if (kind === 'end' || kind === 'title') a2 += Math.sin(t * 7) * .35; // waving
    if (kind === 'map') a1 += Math.sin(t * 1.6) * .05;

    const m = clamp(mouthAt(t) * 1.1), bob = Math.sin(t * 2.1) * 4 + m * 3, sway = Math.sin(t * .8) * .02;
    const s = scale * (.92 + .08 * vis);
    ctx.save();
    ctx.globalAlpha *= vis;
    ctx.translate(x + (1 - vis) * 260, base);
    ctx.scale(s, s);

    // stage: soft glow + gold rim plate
    const g = ctx.createRadialGradient(0, -170, 20, 0, -170, 230); g.addColorStop(0, 'rgba(255,190,100,0.28)'); g.addColorStop(1, 'rgba(255,190,100,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -170, 230, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(20,12,6,0.55)'; ctx.strokeStyle = C.rim; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, -6, 150, 22, 0, 0, 7); ctx.fill(); ctx.stroke();

    ctx.translate(0, bob); ctx.rotate(sway);
    // body (kurta)
    ctx.fillStyle = C.kurta; ctx.beginPath(); ctx.moveTo(-95, -10); ctx.quadraticCurveTo(-105, -170, -70, -215); ctx.lineTo(70, -215); ctx.quadraticCurveTo(105, -170, 95, -10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = C.kurtaD; ctx.fillRect(-4, -205, 8, 120);
    for (let k = 0; k < 4; k++) { ctx.fillStyle = C.scarf; ctx.beginPath(); ctx.arc(0, -190 + k * 28, 4, 0, 7); ctx.fill(); }
    // far arm (holds a scroll)
    limb(ctx, 62, -200, -0.35, -0.9, 62, 56, 26, C.kurtaD);
    ctx.save(); ctx.translate(98, -120); ctx.rotate(-.5); ctx.fillStyle = '#efdcb4'; ctx.fillRect(-10, -34, 20, 68); ctx.fillStyle = C.scarfD; ctx.fillRect(-13, -38, 26, 8); ctx.fillRect(-13, 30, 26, 8); ctx.restore();
    // scarf
    ctx.fillStyle = C.scarf; ctx.beginPath(); ctx.moveTo(-72, -218); ctx.quadraticCurveTo(0, -180, 72, -218); ctx.lineTo(60, -195); ctx.quadraticCurveTo(0, -160, -60, -195); ctx.closePath(); ctx.fill();
    ctx.fillStyle = C.scarfD; ctx.beginPath(); ctx.moveTo(-48, -196); ctx.lineTo(-62, -95 + Math.sin(t * 2.4) * 4); ctx.lineTo(-36, -100 + Math.sin(t * 2.4 + 1) * 4); ctx.lineTo(-28, -190); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#6b4423'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(-58, -205); ctx.lineTo(70, -40); ctx.stroke();
    ctx.fillStyle = '#6b4423'; ctx.beginPath(); ctx.roundRect(48, -70, 52, 44, 8); ctx.fill(); ctx.fillStyle = C.scarf; ctx.fillRect(68, -62, 12, 8);
    // neck + head
    ctx.fillStyle = C.skinD; ctx.fillRect(-16, -248, 32, 36);
    const hy = -312, nod = m * 2.5;
    ctx.save(); ctx.translate(0, hy + nod); ctx.rotate(Math.sin(t * 1.3) * .035 + (kind === 'question' ? -.09 : 0));
    ctx.fillStyle = C.skinD; ctx.beginPath(); ctx.ellipse(-64, 10, 12, 17, 0, 0, 7); ctx.ellipse(64, 10, 12, 17, 0, 0, 7); ctx.fill(); // ears
    ctx.fillStyle = C.skin; ctx.beginPath(); ctx.moveTo(-64, -6); ctx.quadraticCurveTo(-66, 52, -30, 66); ctx.quadraticCurveTo(0, 78, 30, 66); ctx.quadraticCurveTo(66, 52, 64, -6); ctx.quadraticCurveTo(62, -76, 0, -76); ctx.quadraticCurveTo(-62, -76, -64, -6); ctx.fill(); // round young face
    // hair: full, with a swept fringe and a couple of tufts
    ctx.fillStyle = C.hair; ctx.beginPath(); ctx.moveTo(-68, 4); ctx.quadraticCurveTo(-78, -78, -6, -88); ctx.quadraticCurveTo(10, -104, 26, -90); ctx.quadraticCurveTo(76, -84, 68, 4);
    ctx.quadraticCurveTo(62, -30, 44, -40); ctx.quadraticCurveTo(10, -22, -30, -34); ctx.quadraticCurveTo(-52, -36, -68, 4); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-40, -40); ctx.quadraticCurveTo(-6, -70, 40, -44); ctx.quadraticCurveTo(6, -52, -40, -40); ctx.fill();
    // cheeks
    ctx.fillStyle = 'rgba(230,110,90,0.28)'; ctx.beginPath(); ctx.ellipse(-38, 28, 12, 7, 0, 0, 7); ctx.ellipse(38, 28, 12, 7, 0, 0, 7); ctx.fill();
    // big bright eyes (blink every ~3.7 s); brows lift when speaking loudly or asking
    const bl = (t % 3.7) < .12 ? .1 : 1, lift = (kind === 'question' ? 6 : 0) + m * 3, look = kind === 'map' ? -4 : 0;
    for (const ex of [-25, 25]) {
      ctx.fillStyle = C.white; ctx.beginPath(); ctx.ellipse(ex, 2, 14, 16 * bl, 0, 0, 7); ctx.fill();
      if (bl > .5) { ctx.fillStyle = '#3a2214'; ctx.beginPath(); ctx.arc(ex + look, 4, 9, 0, 7); ctx.fill(); ctx.fillStyle = '#120a06'; ctx.beginPath(); ctx.arc(ex + look, 4, 5, 0, 7); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + look + 3, 0, 3, 0, 7); ctx.fill(); }
      else { ctx.strokeStyle = C.hair; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ex - 12, 3); ctx.quadraticCurveTo(ex, 9, ex + 12, 3); ctx.stroke(); }
      ctx.strokeStyle = C.hair; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ex - 12, -22 - lift); ctx.quadraticCurveTo(ex, -27 - lift, ex + 12, -22 - lift); ctx.stroke();
    }
    ctx.strokeStyle = C.skinD; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-3, 22); ctx.quadraticCurveTo(0, 26, 3, 22); ctx.stroke(); // small nose
    // mouth: wide grin when quiet, open with the loudness
    if (m < .08) { ctx.fillStyle = C.mouth; ctx.beginPath(); ctx.moveTo(-18, 38); ctx.quadraticCurveTo(0, 56, 18, 38); ctx.quadraticCurveTo(0, 44, -18, 38); ctx.fill(); }
    else { const mh = 3 + m * 9, mw = 13 + m * 3; ctx.fillStyle = C.mouth; ctx.beginPath(); ctx.ellipse(0, 42, mw, mh, 0, 0, 7); ctx.fill();
      ctx.fillStyle = C.tongue; ctx.beginPath(); ctx.ellipse(0, 42 + mh * .45, mw * .6, mh * .4, 0, 0, 7); ctx.fill();
      ctx.fillStyle = C.white; ctx.fillRect(-mw * .6, 42 - mh + 1, mw * 1.2, Math.min(5, mh * .5)); }
    ctx.restore();
    // near arm with pointer stick
    const [hx, hy2, ang] = limb(ctx, -62, -200, a1, a2, 64, 58, 28, C.kurta);
    ctx.save(); ctx.translate(hx, hy2); ctx.rotate(ang + Math.PI);
    if (kind === 'map' || kind === 'quiz' || kind === 'talk') {
      ctx.strokeStyle = C.stick; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -120); ctx.stroke();
      const tg = ctx.createRadialGradient(0, -124, 1, 0, -124, 22); tg.addColorStop(0, 'rgba(255,230,160,1)'); tg.addColorStop(1, 'rgba(255,200,100,0)');
      ctx.fillStyle = tg; ctx.beginPath(); ctx.arc(0, -124, 22 + Math.sin(t * 6) * 3, 0, 7); ctx.fill(); ctx.fillStyle = C.tip; ctx.beginPath(); ctx.arc(0, -124, 6, 0, 7); ctx.fill();
    }
    ctx.restore();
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
