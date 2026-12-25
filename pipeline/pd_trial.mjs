// Trial: public-domain image scenes (Ken Burns, gold frame, credit line) in the channel's style.
import fs from 'fs';
import { spawn } from 'child_process';
import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';

const T = '/home/claude/trial/';
const F = 'node_modules/@fontsource/';
const reg = (pkg, sub, w, name, st = 'normal') => GlobalFonts.registerFromPath(`${F}${pkg}/files/${pkg}-${sub}-${w}-${st}.woff2`, name);
reg('inter', 'latin', 400, 'Inter'); reg('inter', 'latin', 700, 'InterB'); reg('inter', 'latin', 500, 'InterM');
reg('playfair-display', 'latin', 700, 'Playfair'); reg('playfair-display', 'latin', 400, 'PlayfairI', 'italic');
reg('noto-sans-devanagari', 'devanagari', 600, 'NotoDev'); reg('noto-sans-devanagari', 'devanagari', 700, 'NotoDevB');

const W = 1920, H = 1080, FPS = 30, LB = 110, GOLD = '#e3b45f', CREAM = '#f3e6cc';
const lines = JSON.parse(fs.readFileSync(T + 'lines.json')), tim = JSON.parse(fs.readFileSync(T + 'tim.json'));
const TOTAL = tim.at(-1).start + tim.at(-1).dur + 1.8;
// focus: [x0,y0,x1,y1] in image fractions to frame (null = whole image); hl = highlight box in fractions
const SC = [
  { img: '01_kumrahar.jpg', en: 'Pataliputra', hi: 'पाटलिपुत्र', credit: 'Mauryan pillared hall, Kumrahar · Archaeological Survey of India, 1912–13 · Public domain · Wikimedia Commons' },
  { img: '02_palisade.jpg', en: 'The timber walls', hi: 'लकड़ी की दीवारें', credit: 'Wooden palisade, Bulandi Bagh, Patna · Archaeological Survey of India, 1926–27 · Public domain · Wikimedia Commons' },
  { img: '05_yaksha.jpg', en: 'Amitraghata', hi: 'अमित्रघात · शत्रुओं का संहारक', credit: 'Male head, possibly a Yaksha, India, 300s BCE · Cleveland Museum of Art · CC0' },
  { img: '09_athenaeus.jpg', en: 'A letter to Antiochus', hi: 'एंटिओकस को पत्र', focus: [.04, .28, .96, .52], hl: [.055, .314, .955, .398], credit: 'Athenaeus, The Deipnosophists, Book XIV, tr. C. D. Yonge (London, 1854) · Public domain · Internet Archive' },
  { img: '09_athenaeus.jpg', en: '“Not lawful to sell a philosopher”', hi: '“दार्शनिक बेचना वैध नहीं”', focus: [.04, .33, .96, .50], hl: [.055, .397, .955, .436], credit: 'Athenaeus, The Deipnosophists, Book XIV, tr. C. D. Yonge (London, 1854) · Public domain · Internet Archive' },
  { img: '04_coin.jpg', en: 'Punch-marked coin', hi: 'आहत सिक्का', credit: 'Punch-marked coin, India, 400–300 BCE · Cleveland Museum of Art · CC0' },
  { img: '07_lion.jpg', en: 'Episode 30 · Bindusara', hi: 'एपिसोड 30 · बिन्दुसार', credit: 'Masarh lion, Bhojpur, Bihar, Mauryan period · Public domain · Wikimedia Commons' },
];
for (const s of SC) { s.im = await loadImage(T + 'img/' + s.img); s.bg = await loadImage(T + 'bg/' + s.img); }
const start = i => i === 0 ? 0 : tim[i].start - .3, end = i => i === SC.length - 1 ? TOTAL : tim[i + 1].start - .3;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), eio = x => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;

const cv = createCanvas(W, H), ctx = cv.getContext('2d');
const vign = createCanvas(W, H); { const x = vign.getContext('2d'); const g = x.createRadialGradient(W / 2, H / 2, H * .4, W / 2, H / 2, W * .72); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.6)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }

function wrap(text, font, maxW) { ctx.font = font; const out = []; let cur = ''; for (const w of text.split(' ')) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; } if (cur) out.push(cur); return out; }

function drawScene(i, t, alpha) {
  const s = SC[i], u = clamp((t - start(i)) / (end(i) - start(i)));
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.drawImage(s.bg, 0, 0, W, H);
  // area for the picture
  const AX = 140, AY = LB + 42, AW = W - 280, AH = 660;
  const iw = s.im.width, ih = s.im.height, f = s.focus || [0, 0, 1, 1];
  const fw = (f[2] - f[0]) * iw, fh = (f[3] - f[1]) * ih;
  const base = Math.min(AW / fw, AH / fh), z = base * (1 + .07 * eio(u));
  const panY = s.focus ? (eio(u) - .5) * fh * .12 : 0, panX = s.focus ? 0 : (eio(u) - .5) * 30;
  const cx = (f[0] + f[2]) / 2 * iw, cy = (f[1] + f[3]) / 2 * ih + panY;
  const dw = Math.min(AW, fw * z), dh = Math.min(AH, fh * z), dx = AX + (AW - dw) / 2, dy = AY + (AH - dh) / 2;
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 40; ctx.fillStyle = '#000'; ctx.fillRect(dx, dy, dw, dh); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.rect(dx, dy, dw, dh); ctx.clip();
  ctx.translate(dx + dw / 2 + panX, dy + dh / 2); ctx.scale(z, z); ctx.drawImage(s.im, -cx, -cy);
  if (s.hl) { const k = clamp((u - .12) / .35); const [x0, y0, x1, y1] = s.hl;
    ctx.fillStyle = 'rgba(227,180,95,0.28)'; ctx.fillRect(x0 * iw - cx, y0 * ih - cy, (x1 - x0) * iw * k, (y1 - y0) * ih);
    ctx.strokeStyle = GOLD; ctx.lineWidth = 4 / z; if (k > .98) ctx.strokeRect(x0 * iw - cx, y0 * ih - cy, (x1 - x0) * iw, (y1 - y0) * ih); }
  ctx.restore();
  // warm grade over the picture + gold frame
  ctx.fillStyle = 'rgba(70,38,8,0.16)'; ctx.fillRect(dx, dy, dw, dh);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.strokeRect(dx - 8, dy - 8, dw + 16, dh + 16); ctx.lineWidth = 1; ctx.strokeRect(dx - 14, dy - 14, dw + 28, dh + 28);
  // title tag (EN + HI)
  const ta = clamp((t - start(i) - .3) / .5);
  ctx.globalAlpha = alpha * ta; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.font = '700 44px Playfair'; ctx.fillStyle = CREAM; ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 14;
  ctx.fillText(s.en, 70, H - LB - 78); ctx.font = '600 30px NotoDev'; ctx.fillStyle = GOLD; ctx.fillText(s.hi, 72, H - LB - 36);
  ctx.shadowBlur = 0; ctx.fillStyle = GOLD; ctx.fillRect(72, H - LB - 132, 70 * ta, 3);
  // credit line
  ctx.globalAlpha = alpha * ta * .85; ctx.font = '500 17px InterM'; ctx.fillStyle = CREAM; ctx.textAlign = 'right';
  ctx.fillText(s.credit, W - 60, H - LB - 22);
  ctx.restore();
}

function frame(t) {
  ctx.fillStyle = '#0b0705'; ctx.fillRect(0, 0, W, H);
  let i = SC.findIndex((_, k) => t >= start(k) && t < end(k)); if (i < 0) i = SC.length - 1;
  const fadeIn = clamp((t - start(i)) / .6);
  if (i > 0 && fadeIn < 1) drawScene(i - 1, t, 1);
  drawScene(i, t, i === 0 ? clamp(t / .8) : fadeIn);
  ctx.drawImage(vign, 0, 0);
  ctx.globalAlpha = 1; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, LB); ctx.fillRect(0, H - LB, W, LB);
  ctx.font = '700 17px InterB'; ctx.fillStyle = GOLD; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.letterSpacing = '4px';
  ctx.fillText('INDIA: THE FULL STORY', 60, LB / 2); ctx.textAlign = 'right'; ctx.fillStyle = '#b89a6a'; ctx.fillText('EPISODE 30 · BINDUSARA', W - 60, LB / 2); ctx.letterSpacing = '0px';
  // subtitle in the bottom bar
  const li = tim.findIndex(x => t >= x.start - .1 && t <= x.start + x.dur + .2);
  if (li >= 0) { const ls = wrap(lines[li], '500 26px InterM', W - 300); ctx.font = '500 26px InterM'; ctx.fillStyle = CREAM; ctx.textAlign = 'center';
    ls.forEach((l, k) => ctx.fillText(l, W / 2, H - LB / 2 + (k - (ls.length - 1) / 2) * 34)); }
}

const arg = process.argv[2];
if (arg === 'stills') { for (const tt of process.argv[3].split(',').map(Number)) { frame(tt); fs.writeFileSync(T + `st_${tt}.jpg`, await cv.encode('jpeg', 88)); } }
else {
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', `${FPS}`, '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-pix_fmt', 'yuv420p', T + 'video.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] });
  const NF = Math.ceil(TOTAL * FPS);
  for (let f = 0; f < NF; f++) { frame(f / FPS); const buf = cv.data(); if (!ff.stdin.write(Buffer.from(buf))) await new Promise(r => ff.stdin.once('drain', r)); }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); console.log('frames', NF, 'total', TOTAL.toFixed(1));
}
