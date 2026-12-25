// Question-style Shorts: one transparent 1080x1920 overlay per beat + rounded clip mask
// usage: node shorts_q_text.mjs /path/spec.json /out/dir
import fs from 'fs';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
const F = 'node_modules/@fontsource/';
const reg = (pkg, sub, w, name, st = 'normal') => GlobalFonts.registerFromPath(`${F}${pkg}/files/${pkg}-${sub}-${w}-${st}.woff2`, name);
reg('inter', 'latin', 700, 'InterB'); reg('inter', 'latin', 500, 'InterM'); reg('playfair-display', 'latin', 700, 'Playfair');
reg('tiro-devanagari-hindi', 'devanagari', 400, 'Tiro'); reg('noto-sans-devanagari', 'devanagari', 600, 'NotoDev');
const W = 1080, H = 1920, GOLD = '#e3b45f', CREAM = '#f3e6cc';
const CX = 60, CY = 880, CW = 960, CH = 573, R = 26;
const spec = JSON.parse(fs.readFileSync(process.argv[2])); const out = process.argv[3]; fs.mkdirSync(out, { recursive: true });
function wrap(x, s, maxW) { const w = s.split(' '); const o = []; let c = ''; for (const t of w) { const n = c ? c + ' ' + t : t; if (x.measureText(n).width > maxW && c) { o.push(c); c = t; } else c = n; } o.push(c); return o; }
function base(x) {
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '26px InterB'; x.letterSpacing = '8px'; x.fillStyle = GOLD; x.fillText(`INDIA: THE FULL STORY  ·  EP ${spec.ep}`, W / 2, 200); x.letterSpacing = '0px';
  x.fillStyle = 'rgba(227,180,95,0.6)'; x.fillRect(W / 2 - 60, 232, 120, 2);
  // card frame
  x.save(); x.strokeStyle = 'rgba(227,180,95,0.85)'; x.lineWidth = 3; x.shadowColor = 'rgba(227,180,95,0.45)'; x.shadowBlur = 30; x.beginPath(); x.roundRect(CX - 2, CY - 2, CW + 4, CH + 4, R + 2); x.stroke(); x.restore();
}
function hi(x, s, y, px, col) { x.font = `${px}px Tiro`; x.fillStyle = col; x.fillText(s, W / 2, y); }
spec.questions.forEach((q, i) => {
  const c = createCanvas(W, H), x = c.getContext('2d'); base(x);
  x.font = '24px InterB'; x.letterSpacing = '7px'; x.fillStyle = GOLD; x.fillText(q.k ?? `QUESTION ${i + 1} OF ${spec.questions.length}`, W / 2, 330); x.letterSpacing = '0px';
  x.font = '72px Playfair'; const L = wrap(x, q.en, 940); const y0 = 450 + (L.length === 2 ? 0 : 40);
  L.forEach((s, k) => { x.save(); x.shadowColor = 'rgba(0,0,0,0.8)'; x.shadowBlur = 18; x.fillStyle = CREAM; x.fillText(s, W / 2, y0 + k * 92); x.restore(); });
  x.font = '46px Tiro'; const LH = wrap(x, q.hi, 940); LH.forEach((s, k) => hi(x, s, y0 + L.length * 92 + 20 + k * 62, 46, GOLD));
  x.font = '24px InterB'; x.letterSpacing = '6px'; x.fillStyle = 'rgba(243,230,204,0.75)'; x.fillText(spec.footer ?? `ANSWERED IN EPISODE ${spec.ep}`, W / 2, 1560); x.letterSpacing = '0px';
  x.font = '30px NotoDev'; x.fillStyle = 'rgba(227,180,95,0.85)'; x.fillText(spec.footer_hi ?? `जवाब एपिसोड ${spec.ep} में`, W / 2, 1610);
  if (q.credit) { x.save(); x.fillStyle = 'rgba(0,0,0,0.55)'; x.fillRect(CX + 14, CY + CH - 46, CW - 28, 32); x.font = '17px InterM'; x.fillStyle = 'rgba(243,230,204,0.9)'; x.fillText(q.credit, W / 2, CY + CH - 30); x.restore(); }
  fs.writeFileSync(`${out}/q${i}.png`, c.toBuffer('image/png'));
});
{ const c = createCanvas(W, H), x = c.getContext('2d'); base(x);
  x.font = '30px InterB'; x.letterSpacing = '8px'; x.fillStyle = GOLD; x.fillText(spec.cta.en.toUpperCase(), W / 2, 340); x.letterSpacing = '0px';
  x.font = '36px NotoDev'; x.fillStyle = 'rgba(243,230,204,0.85)'; x.fillText(spec.cta.hi, W / 2, 395);
  x.font = '80px Playfair'; const L = wrap(x, spec.title, 960); L.forEach((s, k) => { x.save(); x.shadowColor = 'rgba(227,180,95,0.55)'; x.shadowBlur = 30; x.fillStyle = CREAM; x.fillText(s, W / 2, 530 + k * 98); x.restore(); });
  hi(x, spec.title_hi, 530 + L.length * 98 + 20, 52, GOLD);
  x.save(); x.fillStyle = GOLD; x.beginPath(); x.roundRect(W / 2 - 250, 1530, 500, 104, 52); x.fill(); x.restore();
  x.font = '40px InterB'; x.letterSpacing = '4px'; x.fillStyle = '#1a1108'; x.fillText('▶  WATCH NOW', W / 2, 1584); x.letterSpacing = '0px';
  x.font = '26px InterM'; x.fillStyle = 'rgba(243,230,204,0.8)'; x.fillText('English + हिंदी  ·  New episodes 9:30 AM & 9:30 PM IST', W / 2, 1690);
  fs.writeFileSync(`${out}/cta.png`, c.toBuffer('image/png')); }
{ const c = createCanvas(CW, CH), x = c.getContext('2d'); x.fillStyle = '#fff'; x.beginPath(); x.roundRect(0, 0, CW, CH, R); x.fill(); fs.writeFileSync(`${out}/mask.png`, c.toBuffer('image/png')); }
console.log('ok');
