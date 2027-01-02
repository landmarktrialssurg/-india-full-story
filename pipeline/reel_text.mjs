// Text overlays (1080x1920 PNG, transparent) for the 2-minute "mini episode" reel.
// node reel_text.mjs spec.json workdir  -> workdir/t<k>.png per line, cta.png, mask.png
import fs from 'fs';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
const F = 'node_modules/@fontsource/';
const reg = (pkg, sub, w, name, st = 'normal') => GlobalFonts.registerFromPath(`${F}${pkg}/files/${pkg}-${sub}-${w}-${st}.woff2`, name);
reg('inter', 'latin', 700, 'InterB'); reg('playfair-display', 'latin', 700, 'Playfair'); reg('playfair-display', 'latin', 400, 'PlayfairI', 'italic');
reg('noto-sans-devanagari', 'devanagari', 600, 'NotoDev'); reg('noto-sans-devanagari', 'devanagari', 700, 'NotoDevB');
const spec = JSON.parse(fs.readFileSync(process.argv[2])); const out = process.argv[3];
const en = JSON.parse(fs.readFileSync(spec.script)), hi = JSON.parse(fs.readFileSync(spec.script_hi));
const W = 1080, H = 1920, GOLD = '#e3b45f', CREAM = '#f3e6cc';
function wrap(ctx, t, maxW) { const w = t.split(' '); const L = []; let cur = ''; for (const x of w) { const s = cur ? cur + ' ' + x : x; if (ctx.measureText(s).width > maxW && cur) { L.push(cur); cur = x; } else cur = s; } if (cur) L.push(cur); return L; }
const HI = spec.lang === 'hi';
function header(ctx) {
  if (HI) { ctx.textAlign = 'center'; ctx.fillStyle = GOLD; ctx.font = '26px InterB'; ctx.letterSpacing = '6px';
    ctx.fillText(`INDIA: THE FULL STORY  ·  EP ${spec.ep}`, W / 2, 150); ctx.letterSpacing = '0px';
    ctx.fillStyle = CREAM; ctx.font = '66px NotoDevB'; ctx.shadowColor = 'rgba(227,180,95,0.5)'; ctx.shadowBlur = 30; ctx.fillText(spec.title_hi, W / 2, 265); ctx.shadowBlur = 0;
    ctx.fillStyle = GOLD; ctx.font = 'italic 36px PlayfairI'; ctx.fillText(spec.title, W / 2, 330);
    ctx.fillStyle = 'rgba(243,230,204,0.75)'; ctx.font = '34px NotoDev'; ctx.fillText(spec.kicker_hi || 'पूरी कहानी 2 मिनट में', W / 2, 392); return; }
  ctx.textAlign = 'center'; ctx.fillStyle = GOLD; ctx.font = '26px InterB'; ctx.letterSpacing = '6px';
  ctx.fillText(`INDIA: THE FULL STORY  ·  EP ${spec.ep}`, W / 2, 150); ctx.letterSpacing = '0px';
  ctx.fillStyle = CREAM; ctx.font = '72px Playfair'; ctx.shadowColor = 'rgba(227,180,95,0.5)'; ctx.shadowBlur = 30;
  ctx.fillText(spec.title, W / 2, 260); ctx.shadowBlur = 0;
  ctx.fillStyle = GOLD; ctx.font = '40px NotoDevB'; ctx.fillText(spec.title_hi, W / 2, 330);
  ctx.fillStyle = 'rgba(243,230,204,0.75)'; ctx.font = 'italic 34px PlayfairI'; ctx.fillText(spec.kicker || 'The full story in 2 minutes', W / 2, 390);
}
spec.lines.forEach((li, k) => {
  const c = createCanvas(W, H), ctx = c.getContext('2d'); header(ctx);
  ctx.textAlign = 'center';
  if (HI) { ctx.fillStyle = CREAM; ctx.font = '48px NotoDevB'; let y = 1290; for (const l of wrap(ctx, hi[li], 960)) { ctx.fillText(l, W / 2, y); y += 66; }
    y += 14; ctx.fillStyle = 'rgba(227,180,95,0.85)'; ctx.font = '32px InterB'; for (const l of wrap(ctx, en[li], 940)) { ctx.fillText(l, W / 2, y); y += 44; } }
  else { ctx.fillStyle = CREAM; ctx.font = '44px InterB';
  let y = 1290; for (const l of wrap(ctx, en[li], 940)) { ctx.fillText(l, W / 2, y); y += 58; }
  y += 18; ctx.fillStyle = GOLD; ctx.font = '40px NotoDev';
  for (const l of wrap(ctx, hi[li], 940)) { ctx.fillText(l, W / 2, y); y += 58; } }
  fs.writeFileSync(`${out}/t${k}.png`, c.toBuffer('image/png'));
});
{ const c = createCanvas(W, H), ctx = c.getContext('2d'); header(ctx); ctx.textAlign = 'center';
  if (HI) { ctx.fillStyle = CREAM; ctx.font = '58px NotoDevB'; ctx.fillText(spec.cta.hi, W / 2, 1330);
    ctx.fillStyle = GOLD; ctx.font = '40px Playfair'; ctx.fillText(spec.cta.en, W / 2, 1405); }
  else { ctx.fillStyle = CREAM; ctx.font = '58px Playfair'; ctx.fillText(spec.cta.en, W / 2, 1330);
  ctx.fillStyle = GOLD; ctx.font = '44px NotoDevB'; ctx.fillText(spec.cta.hi, W / 2, 1410); }
  ctx.fillStyle = '#e9b44c'; ctx.beginPath(); ctx.roundRect(W / 2 - 230, 1480, 460, 100, 50); ctx.fill();
  ctx.fillStyle = '#1f1204'; ctx.font = HI ? '44px NotoDevB' : '40px InterB'; ctx.fillText(HI ? '▶  अभी देखें' : '▶  WATCH NOW', W / 2, 1545);
  ctx.fillStyle = 'rgba(243,230,204,0.8)'; ctx.font = HI ? '30px NotoDev' : '28px InterB'; ctx.fillText(HI ? 'नए वीडियो रोज़ सुबह 9:30 और रात 9:30 (IST)' : 'New videos daily 9:30 AM & 9:30 PM IST', W / 2, 1660);
  fs.writeFileSync(`${out}/cta.png`, c.toBuffer('image/png')); }
{ const c = createCanvas(1000, 562), ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(0, 0, 1000, 562, 28); ctx.fill(); fs.writeFileSync(`${out}/mask.png`, c.toBuffer('image/png')); }
