// Renders one transparent 1080x1920 overlay PNG per Shorts beat
import fs from 'fs';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
const F = 'node_modules/@fontsource/';
const reg = (pkg, sub, w, name, st = 'normal') => GlobalFonts.registerFromPath(`${F}${pkg}/files/${pkg}-${sub}-${w}-${st}.woff2`, name);
reg('inter', 'latin', 700, 'InterB'); reg('inter', 'latin', 800, 'InterX'); reg('playfair-display', 'latin', 700, 'Playfair');
reg('tiro-devanagari-hindi', 'devanagari', 400, 'Tiro'); reg('noto-sans-devanagari', 'devanagari', 700, 'NotoDevB');
const W = 1080, H = 1920, GOLD = '#e3b45f', CREAM = '#f3e6cc';
const SH = JSON.parse(fs.readFileSync('/home/claude/shorts/spec.json'));
fs.mkdirSync('/home/claude/shorts/txt', { recursive: true });
function wrap(ctx, s, maxW) { const w = s.split(' '); const out = []; let cur = ''; for (const x of w) { const t = cur ? cur + ' ' + x : x; if (ctx.measureText(t).width > maxW && cur) { out.push(cur); cur = x; } else cur = t; } out.push(cur); return out; }
for (const [key, sh] of Object.entries(SH)) sh.beats.forEach((b, i) => {
  const c = createCanvas(W, H), x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle';
  // top gradient for legibility
  const g = x.createLinearGradient(0, 0, 0, 700); g.addColorStop(0, 'rgba(8,5,3,0.85)'); g.addColorStop(1, 'rgba(8,5,3,0)'); x.fillStyle = g; x.fillRect(0, 0, W, 700);
  const g2 = x.createLinearGradient(0, 1250, 0, H); g2.addColorStop(0, 'rgba(8,5,3,0)'); g2.addColorStop(1, 'rgba(8,5,3,0.9)'); x.fillStyle = g2; x.fillRect(0, 1250, W, H - 1250);
  // headline
  x.font = '96px Playfair'; const lines = wrap(x, b.top, 960); const y0 = 430 - (lines.length - 1) * 55;
  lines.forEach((s, k) => { x.save(); x.shadowColor = 'rgba(227,180,95,0.75)'; x.shadowBlur = 36; x.lineWidth = 10; x.strokeStyle = 'rgba(0,0,0,0.85)'; x.strokeText(s, W / 2, y0 + k * 110); x.fillStyle = k === lines.length - 1 ? GOLD : CREAM; x.fillText(s, W / 2, y0 + k * 110); x.restore(); });
  x.font = '60px Tiro'; x.fillStyle = CREAM; x.save(); x.shadowColor = '#000'; x.shadowBlur = 16; x.fillText(b.hi, W / 2, y0 + lines.length * 110 + 10); x.restore();
  // brand
  x.font = '30px InterB'; x.letterSpacing = '9px'; x.fillStyle = GOLD; x.fillText('INDIA: THE FULL STORY', W / 2, 1390); x.letterSpacing = '0px';
  x.fillStyle = GOLD; x.fillRect(W / 2 - 80, 1418, 160, 3);
  const tag = key === 'series' ? 'ENGLISH + हिंदी  ·  100+ EPISODES' : key === 'ep1' ? 'EPISODE 1 · OUT NOW' : 'EPISODE 2 · OUT NOW';
  x.font = '30px NotoDevB'; x.fillStyle = 'rgba(243,230,204,0.85)'; x.fillText(tag, W / 2, 1465);
  if (b.end) { x.fillStyle = '#c0282a'; x.beginPath(); x.roundRect(W / 2 - 300, 1530, 600, 120, 60); x.fill(); x.font = '52px InterX'; x.fillStyle = '#fff'; x.letterSpacing = '4px';
    x.fillText(key === 'series' ? 'SUBSCRIBE' : key === 'ep1' ? '▶ WATCH EP 1' : '▶ WATCH EP 2', W / 2, 1592); }
  fs.writeFileSync(`/home/claude/shorts/txt/${key}_${i}.png`, c.toBuffer('image/png'));
});
console.log('ok');
