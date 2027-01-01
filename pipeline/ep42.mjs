// Episode 2 renderer — cinematic style, bilingual on-screen text (EN + HI), two audio tracks
import fs from 'fs';
import { spawn } from 'child_process';
import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
import { geoMercator } from 'd3-geo';

const D2 = '/home/claude/ep42/';
const F = 'node_modules/@fontsource/';
const reg = (pkg, sub, w, name, st = 'normal') => GlobalFonts.registerFromPath(`${F}${pkg}/files/${pkg}-${sub}-${w}-${st}.woff2`, name);
reg('inter', 'latin', 400, 'Inter'); reg('inter', 'latin', 700, 'InterB'); reg('inter', 'latin', 500, 'InterM');
reg('playfair-display', 'latin', 700, 'Playfair'); reg('playfair-display', 'latin', 400, 'PlayfairI', 'italic');
reg('tiro-devanagari-hindi', 'devanagari', 400, 'Tiro'); reg('tiro-devanagari-hindi', 'latin', 400, 'Tiro');
reg('noto-sans-devanagari', 'devanagari', 600, 'NotoDev'); reg('noto-sans-devanagari', 'devanagari', 700, 'NotoDevB');

const W = 1920, H = 1080, FPS = 30;
const GOLD = '#e3b45f', CREAM = '#f3e6cc', OCHRE = '#c8643a', HIC = 'rgba(243,230,204,0.82)';
const LB = 110;
const EP = { n: 42, en: 'CHANDRAGUPTA II AND FA-HIEN', big: 'Chandragupta II and Fa-Hien', hi: 'चंद्रगुप्त द्वितीय और फ़ाहियान', title: 'Vikramaditya', next: 'The Golden Age: Aryabhata, Kalidasa, Nalanda', nexthi: 'स्वर्ण युग: आर्यभट, कालिदास, नालंदा' };

// ---------- timeline: each segment fits the longer of the two languages ----------
const EN = JSON.parse(fs.readFileSync(D2 + 'en_tim.json')), HI = JSON.parse(fs.readFileSync(D2 + 'hi_tim.json'));
const DROP = [24, 36, 41]; for (const i of DROP) { EN[i].dur = 0; HI[i].dur = 0; }
const STL = 3.0; // short brand sting right after the narrated hook
const PAD = { 0: STL + .6, 1: .35, 2: .4, 48: .3, 49: 1.3, 50: 1.3, 51: 1.3, 52: .3, 53: .3, 54: 1.2 }; for (const i of DROP) PAD[i] = 0; for (const i of DROP) PAD[i] = 0; for (const i of DROP) PAD[i] = 0; for (const i of DROP) PAD[i] = 0;
const LEAD = .4;
let acc = LEAD;
const SEG = EN.map((e, i) => { const sp = Math.max(e.dur, HI[i].dur), p = PAD[i] ?? .06; const s = { i, start: acc, speak: sp, dur: sp + p }; acc += sp + p; return s; });
const TOTAL = acc;
fs.writeFileSync(D2 + 'segments.json', JSON.stringify(SEG.map(s => ({ ...s, en: EN[s.i], hi: HI[s.i] })), null, 1));

// ---------- map ----------
const land = JSON.parse(fs.readFileSync('land.json'));
const geo = { type: 'MultiPolygon', coordinates: [...land.main, ...land.lanka].map(r => [r]) };
const proj = geoMercator().fitExtent([[W * .5 - 380, 140], [W * .5 + 380, H - 130]], geo);
const rings = [...land.main, ...land.lanka].map(r => r.map(p => proj(p)));
const ringLen = rings.map(r => r.reduce((s, p, i) => i ? s + Math.hypot(p[0] - r[i - 1][0], p[1] - r[i - 1][1]) : 0, 0));
const P = ll => proj(ll);
const SITES = {
  pataliputra: { n: 'Pataliputra', h: 'पाटलिपुत्र', ll: [85.14, 25.6] }, taxila: { n: 'Taxila', h: 'तक्षशिला', ll: [72.83, 33.75] },
  indus: { n: 'Indus', h: 'सिंधु', ll: [71.2, 30.0] }, kabul: { n: 'Kabul', h: 'काबुल', ll: [69.17, 34.53] },
  kandahar: { n: 'Kandahar', h: 'कंधार', ll: [65.71, 31.61] }, gedrosia: { n: 'Gedrosia', h: 'गेड्रोसिया', ll: [64.5, 27.2] },
  herat: { n: 'Herat', h: 'हेरात', ll: [62.2, 34.35] }, ujjain: { n: 'Ujjain', h: 'उज्जैन', ll: [75.78, 23.18] }, dhauli: { n: 'Dhauli', h: 'धौली', ll: [85.84, 20.19] },
  shahbaz: { n: 'Shahbazgarhi', h: 'शाहबाज़गढ़ी', ll: [72.15, 34.22] }, kalsi: { n: 'Kalsi', h: 'कालसी', ll: [77.85, 30.52] }, girnar: { n: 'Girnar', h: 'गिरनार', ll: [70.52, 21.52] },
  maski: { n: 'Maski', h: 'मास्की', ll: [76.66, 15.96] }, lumbini: { n: 'Lumbini', h: 'लुंबिनी', ll: [83.28, 27.47] },
  vidisha: { n: 'Vidisha', h: 'विदिशा', ll: [77.81, 23.52] }, ayodhya: { n: 'Saketa', h: 'साकेत', ll: [82.2, 26.8] }, bactra: { n: 'Bactra (Balkh)', h: 'बल्ख', ll: [66.9, 36.76] }, bagram: { n: 'Bagram', h: 'बगराम', ll: [69.27, 35.0] },
  sagala: { n: 'Sagala (Sialkot)', h: 'सागल (सियालकोट)', ll: [74.53, 32.49] }, swat: { n: 'Swat', h: 'स्वात', ll: [72.36, 34.77] }, mathura: { n: 'Mathura', h: 'मथुरा', ll: [77.67, 27.49] }, barygaza: { n: 'Barygaza (Bharuch)', h: 'भरूच', ll: [72.98, 21.7] },
  peshawar: { n: 'Purushapura (Peshawar)', h: 'पुरुषपुर (पेशावर)', ll: [71.58, 34.01] }, kaushambi: { n: 'Kaushambi', h: 'कौशांबी', ll: [81.38, 25.34] }, champa: { n: 'Champa', h: 'चंपा', ll: [86.97, 25.25] },
  paithan: { n: 'Pratishthana (Paithan)', h: 'प्रतिष्ठान (पैठण)', ll: [75.38, 19.48] }, amaravati: { n: 'Amaravati', h: 'अमरावती', ll: [80.36, 16.57] }, pune: { n: 'Pune', h: 'पुणे', ll: [73.86, 18.52] },
  vidarbha: { n: 'Vidarbha', h: 'विदर्भ', ll: [78.6, 20.7] }, naneghat: { n: 'Naneghat', h: 'नाणेघाट', ll: [73.68, 19.29] }, sopara: { n: 'Sopara', h: 'सोपारा', ll: [72.8, 19.42] }, kalyan: { n: 'Kalyan', h: 'कल्याण', ll: [73.13, 19.24] },
  kashmir: { n: 'Kashmir', h: 'कश्मीर', ll: [74.8, 34.08] }, rabatak: { n: 'Rabatak', h: 'रबातक', ll: [68.6, 36.0] }, nasik: { n: 'Nasik', h: 'नासिक', ll: [73.79, 20.0] }, junagadh: { n: 'Junagadh', h: 'जूनागढ़', ll: [70.46, 21.52] },
  madurai: { n: 'Madurai', h: 'मदुरै', ll: [78.12, 9.93] }, korkai: { n: 'Korkai', h: 'कोरकै', ll: [78.07, 8.63] }, uraiyur: { n: 'Uraiyur', h: 'उरैयूर', ll: [78.68, 10.83] },
  puhar: { n: 'Puhar', h: 'पुहार', ll: [79.85, 11.14] }, karur: { n: 'Karur', h: 'करूर', ll: [78.08, 10.96] }, muziris: { n: 'Muziris', h: 'मुज़िरिस', ll: [76.21, 10.16] },
  rajagriha: { n: 'Rajagriha', h: 'राजगृह', ll: [85.42, 25.03] }, udayagiri: { n: 'Udayagiri', h: 'उदयगिरि', ll: [85.785, 20.263] }, bhubaneswar: { n: 'Bhubaneswar', h: 'भुवनेश्वर', ll: [85.82, 20.30] }, barabar: { n: 'Barabar hills', h: 'बराबर पहाड़ियाँ', ll: [85.06, 25.0] },
  barbaricum: { n: 'Barbaricum (Karachi)', h: 'बार्बरिकम (कराची)', ll: [67.2, 24.8] }, alexandria: { n: 'Alexandria', h: 'अलेक्ज़ेंड्रिया', ll: [29.92, 31.2] }, myoshormos: { n: 'Myos Hormos', h: 'मायोस होर्मोस', ll: [34.24, 26.16] },
  kallanai: { n: 'Kallanai', h: 'कल्लणै', ll: [78.82, 10.83] }, arikamedu: { n: 'Arikamedu', h: 'अरिकमेडु', ll: [79.82, 11.9] },
  kanchi: { n: 'Kanchi', h: 'कांची', ll: [79.7, 12.83] }, kosala: { n: 'Kosala (Chhattisgarh)', h: 'कोसल', ll: [82.1, 21.4] }, vengi: { n: 'Vengi', h: 'वेंगी', ll: [81.1, 16.7] },
  pishtapura: { n: 'Pishtapura', h: 'पिष्टपुर', ll: [82.25, 17.11] }, eran: { n: 'Eran', h: 'एरण', ll: [78.22, 24.09] }, kamarupa: { n: 'Kamarupa', h: 'कामरूप', ll: [91.7, 26.2] },
  samatata: { n: 'Samatata', h: 'समतट', ll: [90.6, 23.2] }, davaka: { n: 'Davaka', h: 'डवाक', ll: [92.7, 26.1] }, nepala: { n: 'Nepala', h: 'नेपाल', ll: [85.3, 27.7] },
  ahichchhatra: { n: 'Ahichchhatra', h: 'अहिच्छत्र', ll: [79.13, 28.37] }, padmavati: { n: 'Padmavati', h: 'पद्मावती', ll: [78.23, 25.93] },
  bodhgaya: { n: 'Bodh Gaya', h: 'बोधगया', ll: [84.99, 24.7] }, simhala: { n: 'Simhala (Sri Lanka)', h: 'सिंहल (श्रीलंका)', ll: [80.6, 7.9] },
  udayagirimp: { n: 'Udayagiri', h: 'उदयगिरि', ll: [77.77, 23.54] }, nandivardhana: { n: 'Nandivardhana (Vakatakas)', h: 'नंदिवर्धन (वाकाटक)', ll: [79.33, 21.35] }, mehrauli: { n: 'Mehrauli (Delhi)', h: 'महरौली (दिल्ली)', ll: [77.18, 28.52] },
  sanchi: { n: 'Sanchi', h: 'साँची', ll: [77.74, 23.48] }, tamralipti: { n: 'Tamralipti', h: 'ताम्रलिप्ति', ll: [87.92, 22.3] },
  prayaga: { n: 'Prayaga (Prayagraj)', h: 'प्रयाग (प्रयागराज)', ll: [81.88, 25.43] }, vaishali: { n: 'Vaishali', h: 'वैशाली', ll: [85.13, 25.99] },
};
const EASTV = { from: [74.5, 31.2], via: [[75.8, 30.6], [76.9, 29.8]], to: [78.6, 28.6], lab: '' };
const TOOLSITES = [];
const TOBA = [98.8, 2.6];

// ---------- helpers ----------
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const prog = (t, a, b) => clamp((t - a) / (b - a));
const eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const eout = x => 1 - Math.pow(1 - x, 3);
const lerp = (a, b, x) => a + (b - a) * x;
function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function text(ctx, s, x, y, font, color, align = 'center', alpha = 1, o = {}) {
  if (!s || alpha <= 0.002) return; ctx.save(); ctx.globalAlpha *= alpha; ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (o.spacing) ctx.letterSpacing = o.spacing; if (o.maxW) { const w = ctx.measureText(s).width; if (w > o.maxW) { ctx.translate(x, y); ctx.scale(o.maxW / w, o.maxW / w); x = 0; y = 0; } } if (o.glow) { ctx.shadowColor = o.glow; ctx.shadowBlur = o.blur || 28; } ctx.fillText(s, x, y); ctx.restore();
}
const hiF = px => `${px}px Tiro`, hiS = px => `${px}px NotoDevB`; // Hindi serif / sans

// ---------- scenes ----------
const OV = { c: [W / 2, H / 2], z: 1 };
const cam = (ll, z) => ({ c: P(ll), z });
const S = {
  0: {map:0, im:{"k": "legge42", "en": "A pilgrim’s record", "hi": "एक तीर्थयात्री का विवरण", "cr": "Fa-Hien's Record, tr. James Legge, 1886, p. 42 · Public domain · Internet Archive"}},
  1: {map:.12, ov:{t:'bigq', lines:['Vikramaditya','and Fa-Hien'], hi:'विक्रमादित्य और फ़ाहियान'}},
  2: {map:.15, cam:OV, ov:{t:'title', k:'EPISODE 42', s:'Chandragupta II and Fa-Hien', hi:'चंद्रगुप्त द्वितीय और फ़ाहियान', icon:'crown'}},
  3: {map:.12, ov:{t:'fact', big:'LAST TIME', small:'Samudragupta’s campaigns', hi:'समुद्रगुप्त के अभियान'}},
  4: {map:.12, ov:{t:'fact', big:'CHANDRAGUPTA II', small:'c. 375/380 – c. 415 CE', hi:'चंद्रगुप्त द्वितीय: लगभग 375/380–415 ईसवी'}},
  5: {map:0, im:{"k": "chandracoin", "en": "\"Chandra\" on his coins", "hi": "सिक्कों पर \"चंद्र\"", "cr": "\"Chandra\" in Gupta script on a coin of Chandragupta II · Public domain · Wikimedia Commons"}},
  6: {map:.12, ov:{t:'fact', big:'VIKRAMADITYA', small:'“Sun of valour” · also Devaraja', hi:'विक्रमादित्य: पराक्रम का सूर्य · देवराज'}},
  7: {map:.12, ov:{t:'fact', big:'DEVICHANDRAGUPTAM', small:'A play by Vishakhadatta', hi:'देवीचंद्रगुप्तम्: विशाखदत्त का नाटक'}},
  8: {map:.12, ov:{t:'stages', noline:true, k:'THE PLAY’S STORY', kh:'नाटक की कहानी', items:[["Ramagupta", "रामगुप्त", "ELDER BROTHER"], ["Dhruvadevi", "ध्रुवदेवी", "THE QUEEN"], ["Shaka king", "शक राजा", "THE ENEMY"]]}},
  9: {map:.12, ov:{t:'fact', big:'THE DISGUISE', small:'Chandragupta kills the Shaka king', hi:'चंद्रगुप्त ने शक राजा को मारा'}},
  10: {map:.12, ov:{t:'fact', big:'DEBATED', small:'Was Ramagupta real?', hi:'क्या रामगुप्त वास्तविक थे?'}},
  11: {map:1, cam:cam([78.5,24.5],2.6), marks:["padmavati", "mathura", "pataliputra"], labels:{"padmavati": "R", "mathura": "L", "pataliputra": "R"}, ov:{t:'kicker', s:'MARRIAGE ALLIANCES', hi:'विवाह संबंध'}},
  12: {map:1, cam:cam([78,21.5],2.2), marks:["nandivardhana", "ujjain", "pataliputra"], labels:{"nandivardhana": "R", "ujjain": "L", "pataliputra": "R"}, ov:{t:'kicker', s:'THE VAKATAKA ALLIANCE', hi:'वाकाटक संबंध'}},
  13: {map:.12, ov:{t:'fact', big:'PRABHAVATIGUPTA', small:'Regent of the Vakatakas', hi:'प्रभावतीगुप्ता: वाकाटकों की संरक्षिका'}},
  14: {map:.12, ov:{t:'fact', big:'THE GREAT WAR', small:'Against the Western Kshatrapas', hi:'पश्चिमी क्षत्रपों के विरुद्ध'}},
  15: {map:1, cam:cam([72.5,22.5],2.4), marks:["ujjain", "barygaza", "junagadh"], labels:{"ujjain": "R", "barygaza": "B", "junagadh": "T"}, ov:{t:'kicker', s:'THE SHAKA LANDS', hi:'शकों के क्षेत्र'}},
  16: {map:.12, ov:{t:'fact', big:'RUDRASIMHA III', small:'The last Western Kshatrapa', hi:'अंतिम पश्चिमी क्षत्रप: रुद्रसिंह तृतीय'}},
  17: {map:1, cam:cam([77.8,23.5],3.2), marks:["udayagirimp", "vidisha"], labels:{"udayagirimp": "L", "vidisha": "R"}, ov:{t:'kicker', s:'UDAYAGIRI · VIDISHA, M.P.', hi:'उदयगिरि · विदिशा, म.प्र.'}},
  18: {map:.12, ov:{t:'fact', big:'UDAYAGIRI, c. 401 CE', small:'Gupta year 82', hi:'गुप्त संवत 82 · लगभग 401 ईसवी'}},
  19: {map:.12, cam:OV, ov:{t:'icon', icon:'door', cap:'The Varaha panel', hi:'वराह पैनल', sub:'UDAYAGIRI · CAVE 5'}},
  20: {map:.12, ov:{t:'fact', big:'PARAMA-BHAGAVATA', small:'Devotee of Vishnu', hi:'परम-भागवत: विष्णु के भक्त'}},
  21: {map:.12, ov:{t:'fact', big:'c. 409 CE', small:'Silver coins in Gujarat and Malwa', hi:'गुजरात और मालवा में चाँदी के सिक्के'}},
  22: {map:.12, ov:{t:'fact', big:'FIRST GUPTA SILVER', small:'Modelled on Shaka coins', hi:'शक सिक्कों के नमूने पर'}},
  23: {map:1, cam:cam([72,21.5],3.0), marks:["barygaza", "junagadh", "ujjain"], labels:{"barygaza": "B", "junagadh": "T", "ujjain": "R"}, ov:{t:'kicker', s:'THE WESTERN PORTS', hi:'पश्चिमी बंदरगाह'}},
  24: {map:1, cam:cam([80,24.5],1.9), marks:["ujjain", "pataliputra"], labels:{"ujjain": "L", "pataliputra": "R"}, ov:{t:'kicker', s:'PATALIPUTRA AND UJJAIN', hi:'पाटलिपुत्र और उज्जैन'}},
  25: {map:0, im:{"k": "archer", "en": "The archer coin", "hi": "धनुर्धर सिक्का", "cr": "Gold coin of Chandragupta II, archer type, c. 400 CE · Cleveland Museum of Art · CC0"}},
  26: {map:0, im:{"k": "dinar19", "en": "Gold dinars of Chandragupta II", "hi": "चंद्रगुप्त द्वितीय के स्वर्ण दीनार", "cr": "Gold dinar of Chandragupta II (LACMA M.77.55.19) · Public domain · Wikimedia Commons"}},
  27: {map:0, im:{"k": "ironpillar", "en": "The Iron Pillar, Delhi", "hi": "लौह स्तंभ, दिल्ली", "cr": "Iron Pillar, Qutb complex, Delhi · Public domain · Wikimedia Commons"}},
  28: {map:.12, ov:{t:'fact', big:'THE IRON PILLAR', small:'c. 7.2 m · over 6 tonnes · rust-resistant', hi:'लगभग 7.2 मीटर · 6 टन से अधिक · जंगरोधी'}},
  29: {map:.12, ov:{t:'fact', big:'WHY NO RUST?', small:'High-phosphorus iron · protective layer', hi:'ज़्यादा फ़ॉस्फ़ोरस · सुरक्षा परत'}},
  30: {map:.12, ov:{t:'fact', big:'KING CHANDRA', small:'A standard of Vishnu on Vishnupada hill', hi:'विष्णुपद पहाड़ी पर विष्णु-ध्वज'}},
  31: {map:0, im:{"k": "chandrapillar", "en": "\"Chandra\" on the pillar", "hi": "स्तंभ पर \"चंद्र\"", "cr": "\"Chandra\" on the Iron Pillar of Delhi · Public domain · Wikimedia Commons"}},
  32: {map:1, cam:cam([77.5,26],2.4), marks:["mehrauli", "udayagirimp", "mathura"], labels:{"mehrauli": "R", "udayagirimp": "R", "mathura": "L"}, ov:{t:'kicker', s:'WHERE DID IT FIRST STAND?', hi:'यह पहले कहाँ था?'}},
  33: {map:0, im:{"k": "legge42", "en": "Fa-Hien’s Record (tr. 1886)", "hi": "फ़ाहियान का विवरण", "cr": "Fa-Hien's Record, tr. James Legge, 1886, p. 42 · Public domain · Internet Archive", "focus": [0, 0.2, 1, 0.75]}},
  34: {map:1, cam:cam([76,29],1.9), marks:["taxila", "mathura", "pataliputra"], labels:{"taxila": "R", "mathura": "L", "pataliputra": "R"}, ov:{t:'kicker', s:'OVERLAND INTO INDIA', hi:'ज़मीन के रास्ते भारत'}},
  35: {map:1, cam:cam([80,21],1.0), marks:["taxila", "mathura", "pataliputra", "tamralipti", "simhala"], labels:{"taxila": "R", "mathura": "L", "pataliputra": "R", "tamralipti": "B", "simhala": "R"}, ov:{t:'kicker', s:'FA-HIEN IN INDIA · 399–412', hi:'भारत में फ़ाहियान · 399–412'}},
  36: {map:.12, ov:{t:'fact', big:'FOGUOJI', small:'A Record of the Buddhist Kingdoms', hi:'फ़ोगुओजी: बौद्ध राज्यों का विवरण'}},
  37: {map:0, im:{"k": "legge79", "en": "“Rich and prosperous”", "hi": "\"धनी और समृद्ध\"", "cr": "Fa-Hien's Record, tr. James Legge, 1886, p. 79 · Public domain · Internet Archive", "hl": [0.03, 0.4, 0.98, 0.56]}},
  38: {map:.12, ov:{t:'fact', big:'HOUSES OF CHARITY', small:'Free food · medicine · doctors', hi:'मुफ़्त भोजन · दवा · वैद्य'}},
  39: {map:0, im:{"k": "legge43", "en": "“Criminals are simply fined”", "hi": "\"अपराधियों पर बस जुर्माना\"", "cr": "Fa-Hien's Record, tr. James Legge, 1886, p. 43 · Public domain · Internet Archive", "hl": [0.03, 0.22, 0.98, 0.36]}},
  40: {map:0, im:{"k": "legge43", "en": "The Chandalas: untouchability", "hi": "चांडाल: छुआछूत", "cr": "Fa-Hien's Record, tr. James Legge, 1886, p. 43 · Public domain · Internet Archive", "hl": [0.03, 0.65, 0.98, 0.76]}},
  41: {map:.12, ov:{t:'fact', big:'A SILENT PILGRIM', small:'He never names the king', hi:'उन्होंने राजा का नाम नहीं लिया'}},
  42: {map:.12, ov:{t:'fact', big:'THE NAVARATNAS', small:'Nine gems of the court?', hi:'दरबार के नवरत्न?'}},
  43: {map:.12, ov:{t:'fact', big:'DEBATED', small:'Legend, not proven history', hi:'किंवदंती, सिद्ध इतिहास नहीं'}},
  44: {map:.12, ov:{t:'fact', big:'c. 415 CE', small:'Succeeded by Kumaragupta I', hi:'उत्तराधिकारी: कुमारगुप्त प्रथम'}},
  45: {map:0, im:{"k": "guptamap", "en": "The Gupta Empire at its height", "hi": "शिखर पर गुप्त साम्राज्य", "cr": "Map of the Gupta Empire, c. 420 CE · CC0 · Wikimedia Commons"}},
  46: {map:.12, ov:{t:'stages', noline:true, k:'KEY FACTS', kh:'मुख्य तथ्य', items:[["c. 380–415 CE", "380–415 ईसवी", "VIKRAMADITYA"], ["Western Kshatrapas", "पश्चिमी क्षत्रप", "DEFEATED"], ["Silver coins", "चाँदी के सिक्के", "FIRST GUPTA"]]}},
  47: {map:.12, ov:{t:'stages', noline:true, k:'REMEMBER', kh:'याद रखें', items:[["Prabhavatigupta", "प्रभावतीगुप्ता", "VAKATAKA QUEEN"], ["Iron Pillar", "लौह स्तंभ", "MEHRAULI, DELHI"], ["Fa-Hien", "फ़ाहियान", "399–412 CE"]]}},
  48: {map:.12, ov:{t:'bigq', lines:['Quiz time','three questions'], hi:'क्विज़ का समय'}},
  49: {map:.12, cam:OV, ov:{t:'quiz', n:1, q:'Defeated in western India?', qh:'पश्चिमी भारत में किसे हराया?', o:['Kushanas','Western Kshatrapas','Satavahanas','Pallavas']}},
  50: {map:.12, cam:OV, ov:{t:'quiz', n:2, q:'Prabhavatigupta was queen of…', qh:'प्रभावतीगुप्ता किस वंश की रानी?', o:['Cholas','Kadambas','Vakatakas','Mauryas']}},
  51: {map:.12, cam:OV, ov:{t:'quiz', n:3, q:'Where did Fa-Hien learn Sanskrit?', qh:'फ़ाहियान ने संस्कृत कहाँ सीखी?', o:['Taxila','Ujjain','Kanchi','Pataliputra']}},
  52: {map:.12, cam:OV, ov:{t:'bigq', lines:['Answers in the','pinned comment'], hi:'जवाब पिन किए गए कमेंट में'}},
  53: {map:.12, cam:OV, ov:{t:'bigq', lines:['Share this with your','history-buff friend'], hi:'अपने इतिहास-प्रेमी दोस्त के साथ शेयर करें'}},
  54: {map:.1, cam:OV, ov:{t:'end'}},
};
const SIDE = { bactra:'L', paithan:'R', amaravati:'R', pune:'L', vidarbha:'R', naneghat:'R', sopara:'L', kalyan:'L', peshawar:'L', kaushambi:'L', champa:'R', kashmir:'R', rabatak:'R', nasik:'L', bactra:'L', bagram:'L', kabul:'L', sagala:'R', swat:'R', mathura:'R', barygaza:'L', ujjain:'L', kandahar:'L', taxila:'R', junagadh:'L', rajagriha:'L', shravana:'R', hydaspes:'L', pataliputra:'R', dhauli:'R', shahbaz:'R', kalsi:'R', girnar:'L', maski:'R', lumbini:'R' };
for (const k in S) if (S[k].marks && !S[k].labels) S[k].labels = Object.fromEntries(S[k].marks.map(m => [m, SIDE[m]]));
let lastCam = OV; for (const s of SEG) { const sp = S[s.i]; if (!sp.cam) sp.cam = lastCam; lastCam = sp.cam; }


// ---------- public-domain image scenes (pd_trial style) ----------
for (const k in S) { const im = S[k].im; if (!im) continue; const f = D2 + 'img/' + im.k + '.jpg';
  if (!fs.existsSync(f) || fs.statSync(f).size < 20000) { console.error('missing image', im.k, '-> fallback'); S[k] = (im.k === 'empire' || im.k === 'kumrahar') ? { map: 1, cam: cam([80.0, 23.5], 1.1), marks: ['pataliputra'], labels: { pataliputra: 'R' }, ov: { t: 'kicker', s: im.en.toUpperCase(), hi: im.hi } } : { map: .12, cam: OV, ov: { t: 'icon', icon: 'manuscript', cap: im.en, hi: im.hi, sub: '' } }; } }
const IMC = {};
for (const k in S) { const im = S[k].im; if (!im || IMC[im.k]) continue; const pic = await loadImage(D2 + 'img/' + im.k + '.jpg');
  const bgc = createCanvas(W, H), bx = bgc.getContext('2d'); const sc = Math.max(W / pic.width, H / pic.height); bx.filter = 'blur(28px) brightness(0.32) saturate(0.7)';
  bx.drawImage(pic, (W - pic.width * sc) / 2, (H - pic.height * sc) / 2, pic.width * sc, pic.height * sc); IMC[im.k] = { pic, bgc }; }
function drawImg(seg, u, alpha) {
  const im = S[seg.i].im, { pic, bgc } = IMC[im.k], D = seg.dur + .6, v = clamp(u / D);
  ctx.save(); ctx.globalAlpha = alpha; ctx.drawImage(bgc, 0, 0);
  const AX = 140, AY = LB + 42, AW = W - 280, AH = 660, iw = pic.width, ih = pic.height, f = im.focus || [0, 0, 1, 1];
  const fw = (f[2] - f[0]) * iw, fh = (f[3] - f[1]) * ih, base = Math.min(AW / fw, AH / fh), z = base * (1 + .07 * eio(v));
  const panY = im.focus ? (eio(v) - .5) * fh * .12 : 0, panX = im.focus ? 0 : (eio(v) - .5) * 30;
  const cx = (f[0] + f[2]) / 2 * iw, cy = (f[1] + f[3]) / 2 * ih + panY;
  const dw = Math.min(AW, fw * z), dh = Math.min(AH, fh * z), dx = AX + (AW - dw) / 2, dy = AY + (AH - dh) / 2;
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 40; ctx.fillStyle = '#000'; ctx.fillRect(dx, dy, dw, dh); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.rect(dx, dy, dw, dh); ctx.clip(); ctx.translate(dx + dw / 2 + panX, dy + dh / 2); ctx.scale(z, z); ctx.drawImage(pic, -cx, -cy);
  if (im.hl) { const k = clamp((v - .12) / .35); const [x0, y0, x1, y1] = im.hl; ctx.fillStyle = 'rgba(227,180,95,0.28)'; ctx.fillRect(x0 * iw - cx, y0 * ih - cy, (x1 - x0) * iw * k, (y1 - y0) * ih);
    ctx.strokeStyle = GOLD; ctx.lineWidth = 4 / z; if (k > .98) ctx.strokeRect(x0 * iw - cx, y0 * ih - cy, (x1 - x0) * iw, (y1 - y0) * ih); }
  ctx.restore();
  ctx.fillStyle = 'rgba(70,38,8,0.16)'; ctx.fillRect(dx, dy, dw, dh);
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.strokeRect(dx - 8, dy - 8, dw + 16, dh + 16); ctx.lineWidth = 1; ctx.strokeRect(dx - 14, dy - 14, dw + 28, dh + 28);
  const ta = clamp((u - .3) / .5);
  ctx.globalAlpha = alpha * ta; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 16;
  ctx.font = '44px Playfair'; ctx.fillStyle = CREAM; ctx.fillText(im.en, 70, H - LB - 78); ctx.font = '30px NotoDev'; ctx.fillStyle = GOLD; ctx.fillText(im.hi, 72, H - LB - 36);
  ctx.shadowBlur = 0; ctx.fillRect(72, H - LB - 132, 70 * ta, 3);
  ctx.globalAlpha = alpha * ta * .85; ctx.font = '17px InterM'; ctx.fillStyle = CREAM; ctx.textAlign = 'right'; ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 8; ctx.fillText(im.cr, W - 60, H - LB - 22);
  ctx.restore();
}

// ---------- textures ----------
const bg = createCanvas(W, H); { const x = bg.getContext('2d'); const img = x.createImageData(W, H); const r = rng(11);
  for (let i = 0; i < W * H; i++) { const n = (r() - .5) * 10; img.data[i * 4] = 22 + n; img.data[i * 4 + 1] = 16 + n; img.data[i * 4 + 2] = 12 + n; img.data[i * 4 + 3] = 255; } x.putImageData(img, 0, 0);
  const v = x.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, W * .7); v.addColorStop(0, 'rgba(90,55,20,0.35)'); v.addColorStop(1, 'rgba(0,0,0,0.8)'); x.fillStyle = v; x.fillRect(0, 0, W, H); }
const vign = createCanvas(W, H); { const x = vign.getContext('2d'); const v = x.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, W * .72); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.55)'); x.fillStyle = v; x.fillRect(0, 0, W, H); }
const DUST = (() => { const r = rng(5); return Array.from({ length: 160 }, () => ({ x: r() * W, y: r() * H, s: .5 + r() * 2.5, v: 5 + r() * 25, a: .1 + r() * .5 })); })();

// ---------- icons ----------
function icon(ctx, name, p, t) {
  ctx.save(); ctx.lineWidth = 4; ctx.strokeStyle = GOLD; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.shadowColor = 'rgba(227,180,95,0.5)'; ctx.shadowBlur = 14;
  ctx.beginPath(); ctx.rect(-220, -220, 440 * eout(p), 440); ctx.clip();
  const L = (pts, close) => { ctx.beginPath(); ctx.moveTo(...pts[0]); for (const q of pts.slice(1)) ctx.lineTo(...q); if (close) ctx.closePath(); ctx.stroke(); };
  if (name === 'council') {
    const g = ctx.createRadialGradient(0, 40, 10, 0, 40, 210); g.addColorStop(0, 'rgba(255,170,80,0.45)'); g.addColorStop(1, 'rgba(255,120,40,0)'); ctx.fillStyle = g; ctx.fillRect(-220, -220, 440, 440);
    L([[-205, -95], [0, -190], [205, -95]], true); ctx.fillStyle = 'rgba(227,180,95,0.2)'; for (const x of [-180, -64, 64, 180]) { ctx.beginPath(); ctx.rect(x - 11, -95, 22, 130); ctx.fill(); ctx.stroke(); }
    const sit = (x, y, k, c) => { const n = Math.sin(t * 1.3 + x) * 2; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y - 58 * k + n, 13 * k, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, y - 44 * k + n); ctx.quadraticCurveTo(x - 24 * k, y - 34 * k, x - 20 * k, y - 10 * k); ctx.lineTo(x - 36 * k, y); ctx.lineTo(x + 36 * k, y); ctx.lineTo(x + 20 * k, y - 10 * k); ctx.quadraticCurveTo(x + 24 * k, y - 34 * k, x, y - 44 * k + n); ctx.fill(); ctx.stroke(); };
    for (const x of [-130, -45, 45, 130]) sit(x, 70, .85, '#3a2614'); for (const x of [-165, -84, 84, 165]) sit(x, 135, 1, '#5a3518'); sit(0, 182, 1.15, '#b5562c'); ctx.beginPath(); ctx.ellipse(0, 190, 205, 16, 0, 0, 7); ctx.stroke();
  } else if (name === 'fort') {
    ctx.fillStyle = 'rgba(180,95,50,0.4)'; const tower = x => { ctx.beginPath(); ctx.moveTo(x - 46, 160); ctx.lineTo(x - 38, -80); ctx.lineTo(x + 38, -80); ctx.lineTo(x + 46, 160); ctx.closePath(); ctx.fill(); ctx.stroke(); for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.rect(x + k * 28 - 9, -104, 18, 24); ctx.fill(); ctx.stroke(); } };
    ctx.beginPath(); ctx.rect(-205, -20, 410, 180); ctx.fill(); ctx.stroke(); for (let x = -198; x < 190; x += 34) { ctx.beginPath(); ctx.rect(x, -42, 20, 22); ctx.fill(); ctx.stroke(); }
    ctx.save(); ctx.lineWidth = 1.6; ctx.globalAlpha *= .6; for (let r = 0; r < 8; r++) { const y = -20 + r * 22.5; L([[-205, y], [205, y]]); for (let c = 0; c < 11; c++) { const x = -205 + c * 40 + (r % 2) * 20; L([[x, y], [x, y + 22]]); } } ctx.restore();
    tower(-150); tower(150); ctx.fillStyle = '#120a05'; ctx.beginPath(); ctx.moveTo(-42, 160); ctx.lineTo(-42, 60); ctx.quadraticCurveTo(0, 10, 42, 60); ctx.lineTo(42, 160); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#4f9bb5'; for (let k = 0; k < 2; k++) { ctx.beginPath(); for (let x = -210; x <= 210; x += 10) { const y = 182 + k * 18 + Math.sin(x / 24 + t * 1.6 + k) * 4; x === -210 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); }
  } else if (name === 'coins') {
    const coin = (x, y, r, sq, c, k) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.fillStyle = c; ctx.beginPath(); if (sq) ctx.roundRect(-72, -60, 144, 120, 16); else ctx.ellipse(0, 0, 76, 68, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.strokeStyle = '#2a1d12'; ctx.shadowBlur = 0; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(-28, -20, 13, 0, 7); ctx.stroke(); for (let q = 0; q < 8; q++) { const a = q * Math.PI / 4; L([[-28 + Math.cos(a) * 16, -20 + Math.sin(a) * 16], [-28 + Math.cos(a) * 24, -20 + Math.sin(a) * 24]]); }
      if (k % 2) { for (const [a, b] of [[18, 22], [40, 22], [29, 6]]) { ctx.beginPath(); ctx.arc(a, b, 10, Math.PI, 0); ctx.closePath(); ctx.stroke(); } } else { L([[30, -36], [30, 8]]); L([[14, -22], [46, -22]]); L([[18, -6], [42, -6]]); } L([[-40, 24], [-16, 24], [-16, 42], [-40, 42]], true); ctx.restore(); };
    coin(-100, -90, -.15, true, '#b9b4a6', 0); coin(95, -100, .2, false, '#a8a294', 1); coin(-85, 75, .25, false, '#b8683a', 1); coin(100, 80, -.2 + Math.sin(t) * .03, true, '#cfc9b8', 0);
  } else if (name === 'nbpw') {
    const g = ctx.createLinearGradient(-180, 0, 180, 0); g.addColorStop(0, '#050506'); g.addColorStop(.3, '#4a4a55'); g.addColorStop(.42, '#15151a'); g.addColorStop(.8, '#0a0a0d'); g.addColorStop(1, '#2c2c34'); ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(-70, -150); ctx.lineTo(70, -150); ctx.quadraticCurveTo(50, -110, 60, -90); ctx.bezierCurveTo(190, -50, 190, 110, 60, 150); ctx.lineTo(-60, 150); ctx.bezierCurveTo(-190, 110, -190, -50, -60, -90); ctx.quadraticCurveTo(-50, -110, -70, -150); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, -150, 70, 14, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(0, 30, 118, Math.PI * (.95 + .04 * Math.sin(t)), Math.PI * 1.25); ctx.stroke(); ctx.strokeStyle = GOLD; ctx.lineWidth = 4; L([[-190, 172], [190, 172]]);
  } else if (name === 'door') {
    const g = ctx.createRadialGradient(0, 20, 10, 0, 20, 200); g.addColorStop(0, 'rgba(255,170,80,0.75)'); g.addColorStop(1, 'rgba(255,120,40,0.05)');
    ctx.fillStyle = g; ctx.globalAlpha *= .85 + .15 * Math.sin(t * 2); ctx.beginPath(); ctx.moveTo(-95, 170); ctx.lineTo(-95, -60); ctx.quadraticCurveTo(-95, -150, 0, -185); ctx.quadraticCurveTo(95, -150, 95, -60); ctx.lineTo(95, 170); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(227,180,95,0.18)'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.rect(s * 130 - 22, -110, 44, 280); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.rect(s * 130 - 32, -134, 64, 24); ctx.fill(); ctx.stroke(); }
    L([[-200, 170], [200, 170]]); L([[-170, 192], [170, 192]]);
    ctx.fillStyle = '#120a05'; ctx.beginPath(); ctx.arc(0, 48, 17, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-18, 70); ctx.lineTo(18, 70); ctx.lineTo(26, 130); ctx.lineTo(-26, 130); ctx.closePath(); ctx.fill(); ctx.stroke(); L([[-10, 130], [-10, 166]]); L([[10, 130], [10, 166]]);
  } else if (name === 'tree') {
    const sw = Math.sin(t * .8) * 3; ctx.fillStyle = 'rgba(120,130,60,0.38)'; ctx.beginPath();
    for (const [x, y, r] of [[-110, -80, 62], [-50, -135, 66], [40, -140, 68], [112, -84, 62], [0, -70, 80]]) { ctx.moveTo(x + sw + r, y); ctx.arc(x + sw, y, r, 0, 7); } ctx.fill();
    ctx.strokeStyle = '#9aa052'; ctx.beginPath(); ctx.arc(-110 + sw, -80, 62, Math.PI * .45, Math.PI * 1.35); ctx.stroke(); ctx.beginPath(); ctx.arc(-50 + sw, -135, 66, Math.PI * 1.0, Math.PI * 1.75); ctx.stroke(); ctx.beginPath(); ctx.arc(40 + sw, -140, 68, Math.PI * 1.3, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(112 + sw, -84, 62, Math.PI * 1.65, Math.PI * 2.55); ctx.stroke();
    ctx.strokeStyle = GOLD; ctx.fillStyle = 'rgba(140,90,50,0.55)'; ctx.beginPath(); ctx.moveTo(-26, 130); ctx.quadraticCurveTo(-10, 40, -34, -40); ctx.lineTo(34, -40); ctx.quadraticCurveTo(12, 40, 30, 130); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 3; for (const x of [-120, -88, 84, 118]) L([[x, -24], [x + sw, 34 + (x % 3) * 8]]);
    ctx.lineWidth = 4; L([[-205, 172], [205, 172]]); const sit = (x, y, k, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y - 58 * k, 13 * k, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, y - 44 * k); ctx.quadraticCurveTo(x - 22 * k, y - 34 * k, x - 20 * k, y - 10 * k); ctx.lineTo(x - 36 * k, y); ctx.lineTo(x + 36 * k, y); ctx.lineTo(x + 20 * k, y - 10 * k); ctx.quadraticCurveTo(x + 22 * k, y - 34 * k, x, y - 44 * k); ctx.fill(); ctx.stroke(); };
    sit(0, 170, 1.25, '#b5562c'); sit(-140, 170, .9, '#3a2614'); sit(-82, 170, .9, '#3a2614'); sit(92, 170, .9, '#3a2614'); sit(150, 170, .9, '#3a2614');
  } else if (name === 'weave') {
    ctx.lineWidth = 9; const n = 7, st = 46; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i - 3) * st, y = (j - 3) * st, over = (i + j) % 2; const wv = Math.sin(t * 1.5 + i * .6) * 3;
      const H1 = () => { ctx.strokeStyle = '#4f9bb5'; L([[x - st / 2, y + wv], [x + st / 2, y + wv]]); }, V1 = () => { ctx.strokeStyle = GOLD; L([[x, y - st / 2], [x, y + st / 2]]); }; if (over) { H1(); V1(); } else { V1(); H1(); } }
  } else if (name === 'salt') {
    ctx.fillStyle = 'rgba(79,155,181,0.35)'; ctx.beginPath(); ctx.moveTo(-138, -20); ctx.lineTo(138, -20); ctx.quadraticCurveTo(128, 130, 60, 150); ctx.lineTo(-60, 150); ctx.quadraticCurveTo(-128, 130, -138, -20); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-150, -60); ctx.quadraticCurveTo(-140, 130, -62, 156); ctx.lineTo(62, 156); ctx.quadraticCurveTo(140, 130, 150, -60); ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, -60, 150, 24, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#7fc3da'; ctx.beginPath(); ctx.ellipse(0, -20, 138, 18, 0, 0, 7); ctx.stroke(); ctx.strokeStyle = GOLD; L([[-70, 172], [70, 172]]);
    const r = rng(9); ctx.fillStyle = '#fff6e0'; for (let k = 0; k < 46; k++) { const c = (t * .16 + r()) % 1, x = (r() - .5) * 190 * (.35 + c * .65), y = -190 + c * 310, a = y < -20 ? 1 : Math.max(0, 1 - (y + 20) / 130); ctx.save(); ctx.globalAlpha *= a; ctx.fillRect(x * (y < -20 ? .4 : 1), y, 7, 7); ctx.restore(); }
  } else if (name === 'manuscript') {
    ctx.fillStyle = 'rgba(200,150,80,0.35)'; for (let k = 0; k < 4; k++) { const y = -130 + k * 70, o = Math.sin(t * .8 + k) * 4 + (k % 2 ? 10 : -10); ctx.beginPath(); ctx.roundRect(-195 + o, y, 390, 52, 10); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(o, y + 26, 7, 0, 7); ctx.stroke();
      ctx.save(); ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(243,230,204,0.75)'; const r = rng(k + 3); for (let q = 0; q < 2; q++) { const yy = y + 17 + q * 19; let x = -175 + o; while (x < 170 + o) { const w = 10 + r() * 22; if (Math.abs(x + w / 2 - o) > 30) L([[x, yy], [x + w, yy + (r() - .5) * 4]]); x += w + 8; } } ctx.restore(); }
    ctx.strokeStyle = '#c8643a'; L([[0, -150], [0, -134]]); L([[0, 136], [18, 180]]); L([[0, 136], [-14, 184]]);
  } else if (name === 'handaxe') {
    ctx.beginPath(); ctx.moveTo(0, -175); ctx.bezierCurveTo(70, -120, 115, 10, 95, 95); ctx.bezierCurveTo(75, 160, -75, 160, -95, 95); ctx.bezierCurveTo(-115, 10, -70, -120, 0, -175); ctx.closePath();
    ctx.fillStyle = 'rgba(120,90,50,0.35)'; ctx.fill(); ctx.stroke();
    ctx.lineWidth = 2.5; ctx.globalAlpha = .8; // flake scars
    [[[-60, 40], [-10, -20], [-40, -90]], [[60, 40], [10, -20], [40, -90]], [[-70, 110], [0, 60], [70, 110]], [[-20, -130], [0, -60], [20, -130]], [[-85, 60], [-30, 70]], [[85, 60], [30, 70]]].forEach(s => L(s));
  } else if (name === 'flakes') {
    const flake = (x, y, r, s) => { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.scale(s, s); ctx.beginPath(); ctx.moveTo(-40, -60); ctx.lineTo(45, -45); ctx.lineTo(55, 40); ctx.lineTo(0, 75); ctx.lineTo(-50, 30); ctx.closePath(); ctx.fillStyle = 'rgba(120,90,50,0.35)'; ctx.fill(); ctx.stroke();
      ctx.lineWidth = 2; L([[-20, -40], [10, 10], [-10, 50]]); L([[20, -30], [30, 20]]); ctx.restore(); };
    flake(-100, -20, -.3, 1.1); flake(40, -60, .4, .9); flake(90, 80, -.1, 1); flake(-40, 110, .8, .8);
  } else if (name === 'blades') {
    for (let k = 0; k < 4; k++) { ctx.save(); ctx.translate(-120 + k * 80, 0); ctx.rotate(-.15 + k * .1); ctx.beginPath(); ctx.moveTo(0, -170); ctx.lineTo(20, -120); ctx.lineTo(18, 150); ctx.lineTo(-18, 150); ctx.lineTo(-20, -120); ctx.closePath(); ctx.fillStyle = 'rgba(120,90,50,0.3)'; ctx.fill(); ctx.stroke(); ctx.lineWidth = 2; L([[0, -130], [0, 140]]); ctx.restore(); }
    ctx.strokeStyle = CREAM; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-170, 175); ctx.quadraticCurveTo(0, 150, 170, 175); ctx.stroke(); // bone tool
    ctx.beginPath(); ctx.arc(-175, 175, 10, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(175, 175, 10, 0, 7); ctx.stroke();
  } else if (name === 'skull') {
    ctx.beginPath(); ctx.moveTo(-150, 20); ctx.bezierCurveTo(-160, -120, -40, -175, 50, -160); ctx.bezierCurveTo(140, -145, 175, -70, 165, 0); ctx.lineTo(150, 30); ctx.lineTo(120, 40); ctx.lineTo(110, 90); ctx.lineTo(60, 95); ctx.lineTo(50, 60); ctx.lineTo(-20, 60); ctx.bezierCurveTo(-80, 70, -140, 60, -150, 20); ctx.closePath();
    ctx.fillStyle = 'rgba(200,170,120,0.18)'; ctx.fill(); ctx.stroke();
    ctx.lineWidth = 6; L([[60, -20], [150, -25]]); // brow ridge
    ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(110, 5, 26, 18, 0, 0, 7); ctx.stroke();
    ctx.setLineDash([8, 10]); ctx.globalAlpha = .6; ctx.beginPath(); ctx.moveTo(-150, 20); ctx.bezierCurveTo(-160, 120, 80, 140, 110, 90); ctx.stroke(); ctx.setLineDash([]); // missing jaw implied
    ctx.globalAlpha = 1; ctx.lineWidth = 2; L([[-60, -150], [-30, -60], [-70, 10]]); L([[20, -165], [0, -100]]);
  } else if (name === 'fire') {
    for (let k = 0; k < 3; k++) { const s = 1 - k * .28, f = Math.sin(t * 6 + k) * 8; ctx.strokeStyle = ['#e3b45f', '#e07a32', '#f3e6cc'][k]; ctx.fillStyle = ['rgba(227,180,95,0.25)', 'rgba(224,122,50,0.35)', 'rgba(243,230,204,0.4)'][k];
      ctx.beginPath(); ctx.moveTo(0, 120); ctx.bezierCurveTo(-110 * s, 100, -100 * s, -20, -30 * s + f, -60 * s); ctx.bezierCurveTo(-20 * s, -110 * s, 10 + f, -150 * s, 0 + f, -190 * s); ctx.bezierCurveTo(40 * s + f, -120 * s, 110 * s, -40, 90 * s, 40); ctx.bezierCurveTo(80 * s, 100, 40 * s, 120, 0, 120); ctx.fill(); ctx.stroke(); }
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 12; L([[-130, 170], [120, 130]]); L([[-120, 130], [130, 170]]);
  } else if (name === 'beads') {
    ctx.beginPath(); ctx.moveTo(-180, -60); ctx.quadraticCurveTo(0, 160, 180, -60); ctx.stroke();
    for (let k = 0; k < 9; k++) { const u = k / 8, x = lerp(-160, 160, u), y = -60 + 4 * 110 * u * (1 - u) + 10; ctx.save(); ctx.translate(x, y); ctx.fillStyle = 'rgba(243,230,204,0.85)'; ctx.beginPath(); ctx.arc(0, 0, 18, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#2a1d12'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, 7); ctx.fill(); ctx.restore(); }
    ctx.save(); ctx.translate(0, -120); ctx.fillStyle = 'rgba(243,230,204,0.25)'; ctx.beginPath(); ctx.moveTo(-90, 0); ctx.lineTo(-60, -50); ctx.lineTo(50, -55); ctx.lineTo(95, 5); ctx.lineTo(40, 40); ctx.lineTo(-50, 35); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 2; for (let k = -3; k <= 3; k++) L([[k * 18 - 15, -30], [k * 18 + 15, 25]]); ctx.restore();
  } else if (name === 'rock') {
    ctx.beginPath(); ctx.moveTo(-170, 150); ctx.bezierCurveTo(-180, -60, -100, -170, 0, -165); ctx.bezierCurveTo(110, -170, 185, -60, 170, 150); ctx.stroke(); L([[-190, 150], [190, 150]]);
    ctx.strokeStyle = OCHRE; ctx.shadowColor = 'rgba(200,100,58,0.6)'; ctx.lineWidth = 5;
    const hunter = (x, y, s) => { ctx.beginPath(); ctx.arc(x, y - 52 * s, 9 * s, 0, 7); ctx.stroke(); L([[x, y - 42 * s], [x, y]]); L([[x, y], [x - 16 * s, y + 34 * s]]); L([[x, y], [x + 18 * s, y + 32 * s]]); L([[x, y - 30 * s], [x + 30 * s, y - 34 * s]]); ctx.beginPath(); ctx.arc(x + 30 * s, y - 34 * s, 26 * s, -1.3, 1.3); ctx.stroke(); L([[x + 20 * s, y - 34 * s], [x + 62 * s, y - 34 * s]]); };
    hunter(-110, 40, 1); hunter(-40, 60, .85);
    const dx = 70 + Math.sin(t * 1.2) * 3, dy = 20; ctx.beginPath(); ctx.ellipse(dx, dy, 42, 18, 0, 0, 7); ctx.stroke(); L([[dx - 30, dy + 12], [dx - 34, dy + 55]]); L([[dx - 14, dy + 16], [dx - 10, dy + 55]]); L([[dx + 18, dy + 15], [dx + 22, dy + 55]]); L([[dx + 32, dy + 10], [dx + 38, dy + 55]]);
    L([[dx + 38, dy - 8], [dx + 58, dy - 38]]); ctx.beginPath(); ctx.arc(dx + 62, dy - 42, 9, 0, 7); ctx.stroke(); L([[dx + 60, dy - 50], [dx + 52, dy - 80]]); L([[dx + 56, dy - 66], [dx + 44, dy - 72]]); L([[dx + 66, dy - 50], [dx + 76, dy - 78]]);
  } else if (name === 'animals') {
    ctx.strokeStyle = OCHRE; ctx.fillStyle = 'rgba(200,100,58,0.35)'; ctx.shadowColor = 'rgba(200,100,58,0.6)'; ctx.lineWidth = 5;
    const bison = (x, y, s) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.beginPath(); ctx.moveTo(-70, 0); ctx.bezierCurveTo(-70, -50, -10, -70, 30, -55); ctx.bezierCurveTo(60, -50, 80, -30, 75, 0); ctx.lineTo(70, 15); ctx.bezierCurveTo(30, 25, -40, 25, -70, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-55, 15); ctx.lineTo(-60, 60); ctx.moveTo(-30, 20); ctx.lineTo(-28, 60); ctx.moveTo(40, 18); ctx.lineTo(38, 60); ctx.moveTo(62, 12); ctx.lineTo(66, 60); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(75, -20); ctx.lineTo(100, -10); ctx.lineTo(95, 15); ctx.lineTo(75, 10); ctx.stroke(); ctx.beginPath(); ctx.moveTo(90, -14); ctx.quadraticCurveTo(105, -40, 88, -48); ctx.stroke(); ctx.restore(); };
    bison(-60, -70, 1.1); bison(70, 90, .9);
    ctx.save(); ctx.translate(-110, 110); ctx.beginPath(); ctx.ellipse(0, 0, 45, 18, 0, 0, 7); ctx.fill(); ctx.stroke(); L([[-25, 12], [-30, 55]]); L([[25, 12], [30, 55]]); L([[40, -6], [58, -40]]); L([[56, -40], [48, -66]]); L([[60, -40], [70, -64]]); ctx.restore();
    ctx.strokeStyle = CREAM; ctx.shadowColor = 'rgba(243,230,204,0.5)'; ctx.lineWidth = 3; ctx.save(); ctx.translate(120, -110); for (let k = -2; k <= 2; k++) L([[k * 14 - 30, -20], [k * 14 + 30, 20]]); ctx.restore();
  } else if (name === 'dancers') {
    ctx.strokeStyle = OCHRE; ctx.shadowColor = 'rgba(200,100,58,0.6)'; ctx.lineWidth = 5;
    for (let k = 0; k < 6; k++) { const x = -150 + k * 60, y = 40 + Math.sin(t * 3 + k) * 4, sw = Math.sin(t * 3 + k) * .2; ctx.beginPath(); ctx.arc(x, y - 70, 10, 0, 7); ctx.stroke(); L([[x, y - 60], [x, y]]); L([[x - 28, y - 50 + sw * 30], [x, y - 40], [x + 28, y - 50 - sw * 30]]); L([[x, y], [x - 16, y + 45]]); L([[x, y], [x + 16, y + 45]]); }
    ctx.strokeStyle = CREAM; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(160, 110, 26, 36, 0, 0, 7); ctx.stroke(); L([[140, 80], [180, 80]]); // drum
    ctx.strokeStyle = GOLD; L([[-170, -120], [-170, -40]]); ctx.beginPath(); ctx.ellipse(-150, -100, 18, 26, 0, 0, 7); ctx.stroke(); // hive
  } else if (name === 'rider') {
    ctx.strokeStyle = '#ece4d4'; ctx.shadowColor = 'rgba(236,228,212,0.5)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-110, 10); ctx.bezierCurveTo(-110, -30, 60, -40, 90, -10); ctx.lineTo(80, 20); ctx.bezierCurveTo(30, 30, -80, 35, -110, 10); ctx.stroke();
    L([[-90, 25], [-110, 110]]); L([[-60, 28], [-50, 110]]); L([[40, 25], [30, 110]]); L([[70, 20], [90, 110]]); L([[90, -10], [130, -70], [150, -60], [120, -5]]); L([[-110, 0], [-150, 50]]);
    L([[0, -30], [0, -110]]); ctx.beginPath(); ctx.arc(0, -125, 15, 0, 7); ctx.stroke(); L([[0, -90], [60, -150]]); L([[0, -90], [-50, -80]]); ctx.beginPath(); ctx.arc(-60, -78, 24, 0, 7); ctx.stroke();
  } else if (name === 'pigments') {
    ctx.beginPath(); ctx.moveTo(-150, 20); ctx.quadraticCurveTo(-140, 150, 0, 150); ctx.quadraticCurveTo(140, 150, 150, 20); ctx.closePath(); ctx.fillStyle = 'rgba(120,90,50,0.35)'; ctx.fill(); ctx.stroke();
    ctx.lineWidth = 14; L([[60, 10], [150, -140]]);
    [['#a8402a', -90], ['#ece4d4', -10], ['#d6a636', 70]].forEach(([c, x]) => { ctx.fillStyle = c; ctx.shadowColor = c; ctx.beginPath(); ctx.moveTo(x - 45, 20); ctx.quadraticCurveTo(x, -45, x + 45, 20); ctx.closePath(); ctx.fill(); });
    ctx.shadowColor = 'rgba(227,180,95,0.5)'; ctx.lineWidth = 4; ctx.strokeStyle = OCHRE; ctx.save(); ctx.translate(-170, -130); for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(k * 36, 0, 10, 0, 7); ctx.stroke(); } ctx.restore();
  } else if (name === 'cupules') {
    ctx.beginPath(); ctx.moveTo(-190, 150); ctx.lineTo(-170, -80); ctx.quadraticCurveTo(-60, -170, 80, -140); ctx.lineTo(190, -60); ctx.lineTo(180, 150); ctx.closePath(); ctx.fillStyle = 'rgba(120,90,50,0.3)'; ctx.fill(); ctx.stroke();
    const r = rng(3); for (let k = 0; k < 14; k++) { const x = -130 + r() * 260, y = -90 + r() * 210, rr = 9 + r() * 12; const g = ctx.createRadialGradient(x - 3, y - 3, 1, x, y, rr); g.addColorStop(0, 'rgba(10,6,3,0.9)'); g.addColorStop(1, 'rgba(10,6,3,0.1)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rr, 0, 7); ctx.fill(); ctx.lineWidth = 2; ctx.stroke(); }
  } else if (name === 'forest') {
    const tree = (x, y, s) => { ctx.beginPath(); ctx.moveTo(x, y - 150 * s); ctx.lineTo(x + 55 * s, y - 40 * s); ctx.lineTo(x + 25 * s, y - 40 * s); ctx.lineTo(x + 70 * s, y + 40 * s); ctx.lineTo(x - 70 * s, y + 40 * s); ctx.lineTo(x - 25 * s, y - 40 * s); ctx.lineTo(x - 55 * s, y - 40 * s); ctx.closePath(); ctx.fillStyle = 'rgba(95,122,58,0.35)'; ctx.fill(); ctx.stroke(); L([[x, y + 40 * s], [x, y + 80 * s]]); };
    tree(-110, 20, 1); tree(10, -10, 1.2); tree(120, 30, .9);
    ctx.strokeStyle = '#7fb0c8'; ctx.shadowColor = 'rgba(127,176,200,0.5)'; ctx.beginPath(); ctx.moveTo(-200, 160); ctx.bezierCurveTo(-80, 120, 40, 190, 200, 140); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-200, 190); ctx.bezierCurveTo(-60, 160, 60, 215, 200, 175); ctx.stroke();
    ctx.strokeStyle = GOLD; ctx.beginPath(); ctx.arc(150, -150, 34, 0, 7); ctx.stroke(); for (let k = 0; k < 8; k++) { const an = k * Math.PI / 4 + t * .3; L([[150 + Math.cos(an) * 46, -150 + Math.sin(an) * 46], [150 + Math.cos(an) * 62, -150 + Math.sin(an) * 62]]); }
  } else if (name === 'microliths') {
    const sh = [[[-30, -20], [30, -20], [0, 40]], [[-12, -50], [12, -50], [12, 50], [-12, 50]], [[-40, 20], [0, -40], [40, 20]], [[-45, 0], [0, -30], [45, 0], [0, 10]], [[-10, -45], [10, -45], [20, 45], [-20, 45]], [[-35, -10], [35, -30], [25, 25]]];
    sh.forEach((pts, k) => { const x = -130 + (k % 3) * 130, y = -60 + Math.floor(k / 3) * 140, r = Math.sin(t * .8 + k) * .08 + k * .4; ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.beginPath(); ctx.moveTo(...pts[0]); for (const q of pts.slice(1)) ctx.lineTo(...q); ctx.closePath(); ctx.fillStyle = 'rgba(160,120,70,0.4)'; ctx.fill(); ctx.stroke(); ctx.restore(); });
    ctx.strokeStyle = CREAM; ctx.lineWidth = 3; ctx.setLineDash([6, 8]); ctx.beginPath(); ctx.ellipse(-130, 200, 22, 30, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]); // fingernail scale
  } else if (name === 'hafted') {
    ctx.strokeStyle = '#a8763e'; ctx.lineWidth = 12; L([[-190, 60], [150, -60]]);
    ctx.strokeStyle = GOLD; ctx.lineWidth = 4; ctx.fillStyle = 'rgba(160,120,70,0.5)';
    ctx.beginPath(); ctx.moveTo(150, -60); ctx.lineTo(205, -95); ctx.lineTo(178, -40); ctx.closePath(); ctx.fill(); ctx.stroke();
    for (let k = 0; k < 4; k++) { const x = 20 + k * 30, y = -15 - k * 10.5; ctx.beginPath(); ctx.moveTo(x, y - 8); ctx.lineTo(x - 6, y - 36); ctx.lineTo(x + 14, y - 14); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.strokeStyle = CREAM; ctx.lineWidth = 3; L([[-190, 60], [-210, 40]]); L([[-190, 60], [-210, 80]]); L([[-170, 53], [-190, 33]]); L([[-170, 53], [-190, 73]]);
    ctx.strokeStyle = '#a8763e'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-120, 170); ctx.quadraticCurveTo(-40, 90, 60, 120); ctx.stroke(); // sickle
    ctx.strokeStyle = GOLD; ctx.lineWidth = 3; for (let k = 0; k < 4; k++) { const x = -90 + k * 32, y = 140 - k * 9; ctx.beginPath(); ctx.moveTo(x - 10, y); ctx.lineTo(x + 12, y - 4); ctx.lineTo(x, y - 18); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  } else if (name === 'bow') {
    const pull = 20 + 15 * Math.sin(t * 1.5); ctx.strokeStyle = '#a8763e'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(-60, -170); ctx.quadraticCurveTo(70, 0, -60, 170); ctx.stroke();
    ctx.strokeStyle = CREAM; ctx.lineWidth = 2.5; L([[-60, -170], [-60 - pull, 0], [-60, 170]]);
    ctx.strokeStyle = GOLD; ctx.lineWidth = 5; L([[-60 - pull, 0], [190, 0]]); ctx.fillStyle = GOLD; ctx.beginPath(); ctx.moveTo(215, 0); ctx.lineTo(185, -14); ctx.lineTo(185, 14); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 3; L([[-60 - pull, 0], [-80 - pull, -16]]); L([[-60 - pull, 0], [-80 - pull, 16]]);
  } else if (name === 'fish') {
    ctx.strokeStyle = '#7fb0c8'; ctx.shadowColor = 'rgba(127,176,200,0.5)'; for (let k = 0; k < 3; k++) { ctx.beginPath(); for (let x = -200; x <= 200; x += 10) { const y = 80 + k * 35 + Math.sin(x / 30 + t * 2 + k) * 8; x === -200 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); }
    ctx.strokeStyle = GOLD; ctx.shadowColor = 'rgba(227,180,95,0.5)'; const fx = Math.sin(t) * 15; ctx.fillStyle = 'rgba(227,180,95,0.25)'; ctx.beginPath(); ctx.ellipse(fx - 60, -10, 80, 34, 0, 0, 7); ctx.fill(); ctx.stroke(); L([[fx + 20, -10], [fx + 70, -45], [fx + 70, 25], [fx + 20, -10]], true); ctx.beginPath(); ctx.arc(fx - 110, -18, 6, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#c9a646'; ctx.lineWidth = 3; L([[120, -40], [120, -180]]); for (let k = 0; k < 5; k++) { L([[120, -70 - k * 22], [140, -84 - k * 22]]); L([[120, -70 - k * 22], [100, -84 - k * 22]]); }
  } else if (name === 'camp') {
    ctx.fillStyle = 'rgba(120,90,50,0.35)'; ctx.beginPath(); ctx.moveTo(-170, 120); ctx.lineTo(-70, -90); ctx.lineTo(30, 120); ctx.closePath(); ctx.fill(); ctx.stroke(); L([[-70, -90], [-90, -130]]); L([[-70, -90], [-50, -130]]); L([[-90, 120], [-70, 40], [-50, 120]]);
    L([[-210, 120], [210, 120]]);
    for (let k = 0; k < 2; k++) { const s = 1 - k * .35, f = Math.sin(t * 6 + k) * 5; ctx.strokeStyle = ['#e07a32', '#f3e6cc'][k]; ctx.fillStyle = ['rgba(224,122,50,0.35)', 'rgba(243,230,204,0.4)'][k]; ctx.beginPath(); ctx.moveTo(130, 110); ctx.bezierCurveTo(130 - 50 * s, 100, 120 - 30 * s + f, 30, 130 + f, -20 * s); ctx.bezierCurveTo(140 + 30 * s, 30, 130 + 50 * s, 100, 130, 110); ctx.fill(); ctx.stroke(); }
    ctx.strokeStyle = GOLD; ctx.beginPath(); ctx.arc(140, -150, 30, -2, 1.6); ctx.stroke(); ctx.beginPath(); ctx.arc(155, -158, 28, -2.1, 1.7, true); ctx.stroke();
  } else if (name === 'goat') {
    const goat = (x, y, s, horn) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = 'rgba(200,170,120,0.25)'; ctx.beginPath(); ctx.ellipse(0, 0, 70, 34, 0, 0, 7); ctx.fill(); ctx.stroke();
      L([[-45, 25], [-50, 90]]); L([[-20, 30], [-18, 90]]); L([[30, 30], [28, 90]]); L([[52, 22], [56, 90]]); L([[60, -15], [90, -55]]); ctx.beginPath(); ctx.ellipse(100, -62, 22, 15, -.5, 0, 7); ctx.stroke();
      if (horn) { ctx.beginPath(); ctx.moveTo(92, -74); ctx.quadraticCurveTo(70, -125, 40, -110); ctx.stroke(); } else { ctx.beginPath(); ctx.arc(88, -76, 14, Math.PI, 0); ctx.stroke(); } L([[-70, -5], [-85, -25]]); ctx.restore(); };
    goat(-50, -40, 1.05, true); ctx.strokeStyle = CREAM; goat(60, 100, .85, false);
  } else if (name === 'dog') {
    ctx.save(); ctx.translate(-20, 10); ctx.fillStyle = 'rgba(200,140,80,0.25)'; ctx.beginPath(); ctx.moveTo(-110, -10); ctx.bezierCurveTo(-90, -50, 60, -55, 80, -20); ctx.lineTo(80, 15); ctx.bezierCurveTo(40, 30, -70, 30, -110, 10); ctx.closePath(); ctx.fill(); ctx.stroke();
    L([[-90, 15], [-100, 110]]); L([[-60, 20], [-55, 110]]); L([[40, 20], [35, 110]]); L([[70, 10], [80, 110]]);
    L([[75, -25], [105, -80]]); ctx.beginPath(); ctx.moveTo(100, -70); ctx.lineTo(150, -60); ctx.lineTo(145, -40); ctx.lineTo(110, -45); ctx.stroke(); L([[100, -78], [92, -115], [115, -88]]);
    const wag = Math.sin(t * 7) * .35; ctx.save(); ctx.translate(-110, -5); ctx.rotate(wag); L([[0, 0], [-40, -55]]); ctx.restore(); ctx.restore();
    ctx.strokeStyle = OCHRE; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(-170, -110, 9, 0, 7); ctx.stroke(); L([[-170, -100], [-170, -50]]); L([[-170, -50], [-185, -5]]); L([[-170, -50], [-155, -5]]); L([[-170, -85], [-135, -95]]); L([[-135, -95], [-100, -150]]);
  } else if (name === 'grave' || name === 'grave2') {
    ctx.fillStyle = 'rgba(90,60,30,0.45)'; ctx.beginPath(); ctx.ellipse(0, 20, 200, 120, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = CREAM; ctx.shadowColor = 'rgba(243,230,204,0.5)'; ctx.lineWidth = 5;
    const body = (y) => { ctx.beginPath(); ctx.arc(-120, y, 16, 0, 7); ctx.stroke(); L([[-102, y], [80, y]]); L([[-60, y], [-30, y - 22]]); L([[-60, y], [-30, y + 22]]); L([[80, y], [130, y - 16]]); L([[80, y], [130, y + 16]]); };
    if (name === 'grave') body(20); else { body(-20); body(60); }
    ctx.fillStyle = GOLD; ctx.strokeStyle = GOLD; ctx.lineWidth = 2; for (let k = 0; k < 7; k++) { const an = -2.6 + k * .32; ctx.beginPath(); ctx.arc(-120 + Math.cos(an) * 30, (name === 'grave' ? 20 : -20) + Math.sin(an) * 30 + 8, 5, 0, 7); ctx.fill(); }
    ctx.strokeStyle = '#d9c9a8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(150, -90); ctx.quadraticCurveTo(170, -140, 140, -170); ctx.stroke(); L([[158, -125], [185, -140]]);
  } else if (name === 'tooth') {
    ctx.fillStyle = 'rgba(243,230,204,0.18)'; ctx.beginPath(); ctx.moveTo(-110, -60); ctx.bezierCurveTo(-120, -150, -40, -160, 0, -120); ctx.bezierCurveTo(40, -160, 120, -150, 110, -60);
    ctx.bezierCurveTo(105, 0, 90, 30, 80, 60); ctx.lineTo(60, 170); ctx.bezierCurveTo(50, 190, 25, 180, 22, 150); ctx.lineTo(10, 60); ctx.lineTo(-10, 60); ctx.lineTo(-22, 150); ctx.bezierCurveTo(-25, 180, -50, 190, -60, 170); ctx.lineTo(-80, 60); ctx.bezierCurveTo(-90, 30, -105, 0, -110, -60); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1a1108'; ctx.strokeStyle = OCHRE; ctx.beginPath(); ctx.arc(-35, -95, 14, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(40, -90, 10, 0, 7); ctx.fill(); ctx.stroke();
  } else if (name === 'drill') {
    const sw = Math.sin(t * 5) * 30; ctx.strokeStyle = CREAM; L([[-160, -150 + sw * .3], [140, -110 - sw * .3]]); ctx.strokeStyle = GOLD;
    ctx.beginPath(); ctx.moveTo(-160, -150); ctx.quadraticCurveTo(-10, -230, 140, -110); ctx.stroke();
    ctx.lineWidth = 8; L([[0, -200], [0, 90]]); ctx.lineWidth = 4; ctx.fillStyle = OCHRE; ctx.beginPath(); ctx.moveTo(-12, 90); ctx.lineTo(12, 90); ctx.lineTo(0, 130); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(243,230,204,0.25)'; ctx.beginPath(); ctx.ellipse(0, 170, 90, 30, 0, 0, 7); ctx.fill(); ctx.stroke();
  } else if (name === 'grain') {
    const stalk = (x, lean, s) => { ctx.save(); ctx.translate(x, 180); ctx.rotate(lean); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(10, -150, 0, -260 * s); ctx.stroke();
      for (let k = 0; k < 7; k++) { const y = -150 * s - k * 22 * s; ctx.fillStyle = 'rgba(227,180,95,0.45)'; [-1, 1].forEach(d => { ctx.beginPath(); ctx.ellipse(d * 14, y, 9, 18, d * .5, 0, 7); ctx.fill(); ctx.stroke(); L([[d * 18, y - 14], [d * 34, y - 60]]); }); } ctx.restore(); };
    stalk(-90, -.25, 1); stalk(0, 0, 1.1); stalk(90, .25, 1);
  } else if (name === 'dates') {
    ctx.beginPath(); ctx.moveTo(0, -190); ctx.quadraticCurveTo(-20, -100, 0, -60); ctx.stroke(); const r = rng(3);
    for (let k = 0; k < 16; k++) { const a = r() * 6.28, d = 30 + r() * 110; ctx.fillStyle = k % 3 ? 'rgba(160,70,40,0.75)' : 'rgba(200,120,50,0.75)'; ctx.beginPath(); ctx.ellipse(Math.cos(a) * d * .9, 40 + Math.sin(a) * d * .7, 16, 26, a, 0, 7); ctx.fill(); ctx.stroke(); }
  } else if (name === 'zebu') {
    ctx.fillStyle = 'rgba(200,140,80,0.25)'; ctx.beginPath(); ctx.moveTo(-150, -20); ctx.bezierCurveTo(-140, -70, 0, -60, 40, -70); ctx.bezierCurveTo(50, -130, 100, -120, 100, -70); ctx.lineTo(120, -50); ctx.lineTo(180, -30); ctx.lineTo(175, 10); ctx.lineTo(120, 5); ctx.bezierCurveTo(110, 60, 80, 60, 60, 50); ctx.bezierCurveTo(0, 60, -110, 60, -150, 30); ctx.closePath(); ctx.fill(); ctx.stroke();
    L([[-130, 40], [-135, 150]]); L([[-90, 50], [-85, 150]]); L([[40, 50], [35, 150]]); L([[80, 50], [90, 150]]); L([[150, -38], [140, -95]]); L([[165, -35], [185, -85]]);
    const sw = Math.sin(t * 3) * .2; ctx.save(); ctx.translate(-150, -10); ctx.rotate(sw); L([[0, 0], [-30, 90]]); ctx.restore(); ctx.lineWidth = 2.5; L([[120, 5], [110, 60]]);
  } else if (name === 'boat') {
    ctx.strokeStyle = '#7fb0c8'; ctx.shadowColor = 'rgba(127,176,200,0.5)'; for (let k = 0; k < 3; k++) { ctx.beginPath(); for (let x = -200; x <= 200; x += 10) { const y = 110 + k * 30 + Math.sin(x / 30 + t * 2 + k) * 7; x === -200 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); }
    ctx.strokeStyle = GOLD; ctx.shadowColor = 'rgba(227,180,95,0.5)'; const by = Math.sin(t * 1.5) * 5; ctx.fillStyle = 'rgba(160,110,60,0.4)';
    ctx.beginPath(); ctx.moveTo(-170, 40 + by); ctx.quadraticCurveTo(0, 120 + by, 170, 40 + by); ctx.lineTo(130, 80 + by); ctx.quadraticCurveTo(0, 110 + by, -130, 80 + by); ctx.closePath(); ctx.fill(); ctx.stroke();
    L([[0, 70 + by], [0, -170 + by]]); ctx.fillStyle = 'rgba(243,230,204,0.25)'; ctx.beginPath(); ctx.moveTo(8, -160 + by); ctx.quadraticCurveTo(110, -60 + by, 10, 40 + by); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (name === 'tank') {
    ctx.fillStyle = 'rgba(160,100,60,0.3)'; ctx.beginPath(); ctx.moveTo(-200, -80); ctx.lineTo(200, -80); ctx.lineTo(150, 130); ctx.lineTo(-150, 130); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 2; for (let r = 0; r < 5; r++) { const y = -45 + r * 38, d = (y + 80) / 210 * 50; L([[-200 + d, y], [200 - d, y]]); for (let c = -3; c <= 3; c++) L([[c * 50 + (r % 2) * 25, y - 38], [c * 50 + (r % 2) * 25, y]]); }
    ctx.lineWidth = 4; ctx.strokeStyle = '#7fb0c8'; ctx.shadowColor = 'rgba(127,176,200,0.5)'; ctx.fillStyle = 'rgba(127,176,200,0.18)'; const lv = 40 + Math.sin(t) * 6; ctx.beginPath(); ctx.moveTo(-165 + (lv + 80) / 210 * 50 - 15, lv); for (let x = -150; x <= 150; x += 10) ctx.lineTo(x, lv + Math.sin(x / 20 + t * 2) * 3); ctx.lineTo(150, 130); ctx.lineTo(-150, 130); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = CREAM; ctx.lineWidth = 3; for (let k = 0; k < 4; k++) { const x = -120 + k * 80, y = -170 + ((t * 120 + k * 50) % 80); L([[x, y], [x - 6, y + 22]]); }
  } else if (name === 'signs') {
    ctx.fillStyle = 'rgba(160,110,60,0.3)'; ctx.beginPath(); ctx.roundRect(-215, -80, 430, 160, 10); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = CREAM; ctx.shadowColor = 'rgba(243,230,204,0.6)'; ctx.lineWidth = 5;
    const G = [(x) => { L([[x - 10, -40], [x - 10, 40]]); L([[x + 10, -40], [x + 10, 40]]); }, (x) => { ctx.beginPath(); ctx.arc(x, 0, 16, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(x, 0, 4, 0, 7); ctx.stroke(); for (let k = 0; k < 6; k++) { const a = k * 1.047; L([[x + Math.cos(a) * 18, Math.sin(a) * 18], [x + Math.cos(a) * 30, Math.sin(a) * 30]]); } }, (x) => { L([[x - 18, -40], [x, 40], [x + 18, -40]]); }, (x) => { L([[x, -40], [x, 40]]); L([[x - 16, -20], [x + 16, -20]]); L([[x - 16, 20], [x + 16, 20]]); }, (x) => { ctx.beginPath(); ctx.moveTo(x - 18, 40); ctx.lineTo(x - 18, -10); ctx.quadraticCurveTo(x, -50, x + 18, -10); ctx.lineTo(x + 18, 40); ctx.stroke(); }];
    for (let k = 0; k < 10; k++) { if (prog(p * 10, k, k + 1) <= 0) continue; G[[1, 0, 2, 1, 3, 4, 1, 2, 0, 1][k]](-180 + k * 40); }
  } else if (name === 'field') {
    ctx.fillStyle = 'rgba(120,80,40,0.35)'; ctx.beginPath(); ctx.moveTo(-210, -60); ctx.lineTo(210, -60); ctx.lineTo(170, 170); ctx.lineTo(-170, 170); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 3; for (let k = 1; k < 8; k++) { const u = k / 8; L([[-210 + 420 * u, -60], [-170 + 340 * u, 170]]); }
    ctx.strokeStyle = CREAM; ctx.lineWidth = 2; for (let k = 1; k < 4; k++) { const y = -60 + k * 57, d = 40 * k * 57 / 230; L([[-210 + d, y], [210 - d, y]]); }
    ctx.strokeStyle = '#a8763e'; ctx.lineWidth = 9; L([[-60, -100], [60, -190]]); L([[-60, -100], [-90, -60]]); ctx.lineWidth = 6; L([[60, -190], [140, -150]]);
  } else if (name === 'dna') {
    for (let k = 0; k < 2; k++) { ctx.strokeStyle = k ? GOLD : '#7fb0c8'; ctx.beginPath(); for (let y = -190; y <= 190; y += 5) { const x = Math.sin(y / 45 + t * 1.2 + k * Math.PI) * 90; y === -190 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); }
    ctx.strokeStyle = CREAM; ctx.lineWidth = 3; for (let y = -180; y <= 180; y += 24) { const x = Math.sin(y / 45 + t * 1.2) * 90; L([[x, y], [-x, y]]); }
  } else if (name === 'grid') {
    ctx.fillStyle = 'rgba(160,100,60,0.28)'; const xs = [-200, -70, 60, 130, 200], ys = [-190, -60, 40, 190];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const x0 = xs[c] + 10, x1 = xs[c + 1] - 10, y0 = ys[r] + 10, y1 = ys[r + 1] - 10; if (x1 - x0 < 20) continue; ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.fill(); ctx.stroke(); }
    ctx.strokeStyle = CREAM; ctx.lineWidth = 3; ctx.setLineDash([10, 12]); L([[-210, -50], [210, -50]]); L([[0, -200], [0, 200]]); ctx.setLineDash([]);
  } else if (name === 'well') {
    ctx.fillStyle = 'rgba(160,100,60,0.3)'; ctx.beginPath(); ctx.ellipse(0, -60, 150, 50, 0, 0, 7); ctx.fill(); ctx.stroke();
    L([[-150, -60], [-150, 150]]); L([[150, -60], [150, 150]]); ctx.beginPath(); ctx.ellipse(0, 150, 150, 50, 0, 0, Math.PI); ctx.stroke();
    ctx.lineWidth = 2; for (let r = 0; r < 6; r++) { const y = -30 + r * 30; ctx.beginPath(); ctx.ellipse(0, y, 150, 50, 0, 0, Math.PI); ctx.stroke(); }
    ctx.lineWidth = 4; ctx.strokeStyle = '#7fb0c8'; ctx.shadowColor = 'rgba(127,176,200,0.5)'; ctx.beginPath(); ctx.ellipse(0, -60, 110, 32, 0, 0, 7); ctx.stroke();
  } else if (name === 'drain') {
    ctx.fillStyle = 'rgba(160,100,60,0.3)'; ctx.beginPath(); ctx.rect(-200, -40, 400, 120); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 2; for (let c = 0; c < 8; c++) L([[-200 + c * 50, -40], [-200 + c * 50, -10]]); // cover bricks
    ctx.lineWidth = 4; ctx.fillStyle = '#1a1108'; ctx.beginPath(); ctx.rect(-180, 0, 360, 60); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#7fb0c8'; ctx.shadowColor = 'rgba(127,176,200,0.5)'; ctx.beginPath(); for (let x = -175; x <= 175; x += 5) { const y = 38 + Math.sin(x / 15 + t * 3) * 5; x === -175 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke();
    ctx.strokeStyle = GOLD; ctx.shadowColor = 'rgba(227,180,95,0.5)'; ctx.beginPath(); ctx.rect(-40, -150, 80, 110); ctx.stroke(); // inspection hole / house outlet
    ctx.beginPath(); ctx.rect(-180, -200, 120, 120); ctx.fillStyle = 'rgba(160,100,60,0.25)'; ctx.fill(); ctx.stroke(); L([[-120, -80], [-120, -40]]);
  } else if (name === 'bath') {
    ctx.fillStyle = 'rgba(160,100,60,0.3)'; ctx.beginPath(); ctx.rect(-200, -140, 400, 280); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(70,110,130,0.45)'; ctx.strokeStyle = '#7fb0c8'; ctx.beginPath(); ctx.rect(-130, -80, 260, 160); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2; for (let k = 0; k < 5; k++) { L([[-30 + k * 12, -140 + k * 12], [30 - k * 12 + 24, -140 + k * 12]]); L([[-30 + k * 12, 140 - k * 12], [30 - k * 12 + 24, 140 - k * 12]]); }
    ctx.strokeStyle = '#cfe3ec'; ctx.globalAlpha = .6; for (let k = 0; k < 3; k++) { ctx.beginPath(); for (let x = -110; x <= 110; x += 5) { const y = -40 + k * 40 + Math.sin(x / 20 + t * 2 + k) * 4; x === -110 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); }
  } else if (name === 'dancer') {
    ctx.strokeStyle = '#c8955a'; ctx.lineWidth = 9; ctx.shadowColor = 'rgba(200,149,90,0.6)';
    ctx.beginPath(); ctx.arc(0, -150, 30, 0, 7); ctx.stroke(); L([[0, -120], [5, 40]]); L([[5, 40], [-30, 190]]); L([[5, 40], [40, 190]]);
    L([[0, -100], [60, -40], [70, 20]]); ctx.beginPath(); ctx.moveTo(0, -100); ctx.quadraticCurveTo(-90, -60, -40, 10); ctx.stroke(); // hand on hip
    ctx.lineWidth = 3; ctx.strokeStyle = GOLD; for (let k = 0; k < 10; k++) { ctx.beginPath(); ctx.ellipse(-55 + k * 0.5, -90 + k * 10, 14, 5, 0, 0, 7); ctx.stroke(); } // bangles
  } else if (name === 'priest') {
    ctx.fillStyle = 'rgba(200,180,140,0.25)'; ctx.beginPath(); ctx.ellipse(0, -60, 85, 105, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-180, 190); ctx.quadraticCurveTo(-170, 50, -60, 30); ctx.lineTo(60, 30); ctx.quadraticCurveTo(170, 50, 180, 190); ctx.closePath(); ctx.fillStyle = 'rgba(160,100,60,0.3)'; ctx.fill(); ctx.stroke();
    ctx.lineWidth = 3; for (const [x, y] of [[-110, 90], [-40, 110], [30, 90], [100, 120], [-70, 160], [60, 165], [-140, 150], [140, 160]]) { ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.moveTo(x + 4, y); ctx.arc(x - 4, y, 4, 0, 7); ctx.stroke(); } // trefoil-like pattern
    L([[-80, -100], [80, -100]]); ctx.beginPath(); ctx.arc(0, -100, 10, 0, 7); ctx.stroke(); // headband
    L([[-35, -60], [-10, -55]]); L([[10, -55], [35, -60]]); // half-closed eyes
    for (let k = 0; k < 6; k++) L([[-50 + k * 20, 0], [-45 + k * 20, 25]]); // beard
  } else if (name === 'house') {
    ctx.fillStyle = 'rgba(160,100,60,0.3)'; ctx.beginPath(); ctx.rect(-180, -80, 360, 230); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 2; for (let r = 0; r < 7; r++) { const y = -80 + r * 33; L([[-180, y], [180, y]]); for (let c = 0; c < 6; c++) { const x = -180 + c * 72 + (r % 2) * 36; if (x > -180 && x < 180) L([[x, y], [x, y + 33]]); } }
    ctx.lineWidth = 4; L([[-200, -80], [0, -170], [200, -80]]); ctx.fillStyle = '#1a1108'; ctx.beginPath(); ctx.rect(-30, 50, 60, 100); ctx.fill(); ctx.stroke();
  } else if (name === 'granary') {
    ctx.fillStyle = 'rgba(160,100,60,0.25)'; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const x = -180 + c * 90, y = -150 + r * 100; ctx.beginPath(); ctx.rect(x, y, 90, 100); ctx.fill(); ctx.stroke();
      ctx.save(); ctx.fillStyle = 'rgba(227,180,95,0.6)'; for (let k = 0; k < 6; k++) { ctx.beginPath(); ctx.ellipse(x + 18 + (k % 3) * 27, y + 70 + Math.floor(k / 3) * 14, 6, 4, 0, 0, 7); ctx.fill(); } ctx.restore(); }
  } else if (name === 'pot') {
    ctx.fillStyle = 'rgba(180,90,50,0.35)'; ctx.beginPath(); ctx.moveTo(-60, -150); ctx.lineTo(60, -150); ctx.bezierCurveTo(60, -110, 170, -60, 150, 40); ctx.bezierCurveTo(130, 140, 60, 160, 0, 160); ctx.bezierCurveTo(-60, 160, -130, 140, -150, 40); ctx.bezierCurveTo(-170, -60, -60, -110, -60, -150); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#1a1108'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-140, -10); ctx.bezierCurveTo(-60, 20, 60, 20, 140, -10); ctx.stroke(); for (let k = -4; k <= 4; k++) L([[k * 28 - 10, 30], [k * 28 + 10, 60]]);
    ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.save(); ctx.translate(0, 195); ctx.rotate(t * 2); ctx.beginPath(); ctx.ellipse(0, 0, 150, 20, 0, 0, 7); ctx.restore(); ctx.beginPath(); ctx.ellipse(0, 195, 170, 22, 0, 0, 7); ctx.stroke();
  } else if (name === 'copper') {
    ctx.strokeStyle = '#d9824a'; ctx.shadowColor = 'rgba(217,130,74,0.6)'; ctx.fillStyle = 'rgba(184,98,52,0.45)';
    ctx.beginPath(); ctx.moveTo(-150, -160); ctx.lineTo(-60, -150); ctx.lineTo(-40, 40); ctx.quadraticCurveTo(-95, 70, -170, 40); ctx.closePath(); ctx.fill(); ctx.stroke();
    const sh = (t * .5) % 1; ctx.save(); ctx.clip(); const g = ctx.createLinearGradient(-180, -170 + sh * 260, -30, -120 + sh * 260); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,220,180,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(-200, -200, 200, 300); ctx.restore();
    ctx.lineWidth = 9; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.ellipse(90, -90 + k * 34, 85, 26, 0, 0, 7); ctx.stroke(); }
    ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(40, 120, 34, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(140, 125, 28, 0, 7); ctx.stroke();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.fillStyle = 'rgba(160,140,110,0.4)'; ctx.beginPath(); ctx.moveTo(-170, 110); ctx.lineTo(-60, 100); ctx.lineTo(-70, 130); ctx.lineTo(-175, 135); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (name === 'brware') {
    ctx.fillStyle = '#7a2a1a'; ctx.beginPath(); ctx.moveTo(-170, -40); ctx.lineTo(170, -40); ctx.quadraticCurveTo(160, 150, 0, 160); ctx.quadraticCurveTo(-160, 150, -170, -40); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#14100c'; ctx.beginPath(); ctx.moveTo(-170, -40); ctx.lineTo(170, -40); ctx.lineTo(166, 0); ctx.quadraticCurveTo(0, 15, -166, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -40, 170, 26, 0, 0, 7); ctx.fillStyle = '#0d0a07'; ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#f3ecdf'; ctx.shadowColor = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 3; for (let k = -4; k <= 4; k++) { ctx.beginPath(); ctx.moveTo(k * 34 - 12, -12); ctx.lineTo(k * 34, 8); ctx.lineTo(k * 34 + 12, -12); ctx.stroke(); }
    ctx.beginPath(); for (let x = -140; x <= 140; x += 5) { const y = 60 + Math.sin(x / 18) * 12; x === -140 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke();
  } else if (name === 'wall') {
    ctx.fillStyle = 'rgba(160,100,60,0.3)'; ctx.beginPath(); ctx.ellipse(0, 40, 200, 120, 0, 0, 7); ctx.fill(); ctx.lineWidth = 10; ctx.strokeStyle = '#a8763e'; ctx.stroke();
    ctx.lineWidth = 4; ctx.strokeStyle = '#7fb0c8'; ctx.shadowColor = 'rgba(127,176,200,0.5)'; ctx.beginPath(); ctx.ellipse(0, 40, 222, 140, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = GOLD; ctx.shadowColor = 'rgba(227,180,95,0.5)'; ctx.fillStyle = 'rgba(120,80,40,0.5)';
    [[-110, 20], [-40, -20], [40, 10], [110, 40], [-60, 90], [40, 100]].forEach(([x, y], k) => { ctx.beginPath(); if (k % 2) { ctx.rect(x - 24, y - 18, 48, 36); } else { ctx.arc(x, y, 22, 0, 7); } ctx.fill(); ctx.stroke(); L([[x - 26, y - (k % 2 ? 18 : 16)], [x, y - 44], [x + 26, y - (k % 2 ? 18 : 16)]]); });
  } else if (name === 'urns') {
    L([[-210, -120], [210, -120]]); ctx.fillStyle = 'rgba(90,60,30,0.4)'; ctx.fillRect(-200, -118, 400, 290);
    ctx.strokeStyle = '#c86a3a'; ctx.fillStyle = 'rgba(184,98,52,0.5)';
    const pot = (x, d) => { ctx.save(); ctx.translate(x, 40); ctx.scale(d, 1); ctx.beginPath(); ctx.moveTo(0, -38); ctx.quadraticCurveTo(-30, -70, -100, -60); ctx.quadraticCurveTo(-140, 0, -100, 60); ctx.quadraticCurveTo(-30, 70, 0, 38); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); };
    pot(0, 1); pot(0, -1); ctx.strokeStyle = GOLD; L([[0, -45], [0, 45]]);
  } else if (name === 'chariot') {
    ctx.strokeStyle = '#b5a06a'; ctx.shadowColor = 'rgba(181,160,106,0.6)'; ctx.fillStyle = 'rgba(120,110,70,0.4)';
    ctx.beginPath(); ctx.arc(-70, 110, 50, 0, 7); ctx.stroke(); for (let k = 0; k < 4; k++) { const an = k * Math.PI / 4 + t * .4; L([[-70 + Math.cos(an) * 50, 110 + Math.sin(an) * 50], [-70 - Math.cos(an) * 50, 110 - Math.sin(an) * 50]]); }
    ctx.beginPath(); ctx.rect(-140, 30, 130, 40); ctx.fill(); ctx.stroke(); L([[-10, 50], [200, 50]]);
    ctx.beginPath(); ctx.arc(-80, -60, 14, 0, 7); ctx.stroke(); L([[-80, -46], [-80, 30]]); L([[-80, -20], [-20, 0]]);
    const ox = (x) => { ctx.beginPath(); ctx.ellipse(x, 85, 55, 26, 0, 0, 7); ctx.fill(); ctx.stroke(); L([[x - 35, 105], [x - 38, 160]]); L([[x + 35, 105], [x + 38, 160]]); L([[x + 50, 70], [x + 75, 45]]); L([[x + 75, 45], [x + 70, 20]]); };
    ox(110);
  } else if (name === 'pit') {
    ctx.strokeStyle = GOLD; L([[-210, -40], [210, -40]]);
    ctx.fillStyle = 'rgba(90,60,30,0.55)'; ctx.beginPath(); ctx.moveTo(-60, -40); ctx.lineTo(-150, 170); ctx.lineTo(150, 170); ctx.lineTo(60, -40); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 2; ctx.globalAlpha = .6; for (let k = 0; k < 6; k++) L([[-190 + k * 70, -10], [-170 + k * 70, 30]]); ctx.globalAlpha = 1; ctx.lineWidth = 4;
    ctx.strokeStyle = '#a8763e'; L([[-90, -40], [0, -150], [90, -40]]); L([[-50, -40], [0, -150], [50, -40]]); // birch roof poles
    ctx.strokeStyle = CREAM; ctx.lineWidth = 3; L([[30, -40], [70, 150]]); for (let k = 1; k < 6; k++) L([[30 + k * 6.5, -40 + k * 31], [52 + k * 6.5, -40 + k * 31]]); // ladder
    ctx.strokeStyle = OCHRE; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(-60, 100, 9, 0, 7); ctx.stroke(); L([[-60, 110], [-60, 150]]); L([[-60, 150], [-72, 170]]); L([[-60, 150], [-48, 170]]);
    const f = Math.sin(t * 6) * 4; ctx.strokeStyle = '#e07a32'; ctx.beginPath(); ctx.moveTo(-10, 168); ctx.quadraticCurveTo(-20 + f, 140, -5, 120); ctx.quadraticCurveTo(10 + f, 140, 0, 168); ctx.stroke();
    ctx.strokeStyle = CREAM; ctx.globalAlpha = .7; for (let k = 0; k < 14; k++) { const x = -200 + ((k * 37 + t * 20) % 400), y = -200 + ((k * 53 + t * 40) % 150); ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.stroke(); } ctx.globalAlpha = 1; // snow
  } else if (name === 'celt') {
    ctx.fillStyle = 'rgba(110,120,110,0.45)'; ctx.beginPath(); ctx.moveTo(-40, -170); ctx.quadraticCurveTo(0, -185, 40, -170); ctx.lineTo(85, 130); ctx.quadraticCurveTo(0, 175, -85, 130); ctx.closePath(); ctx.fill(); ctx.stroke();
    const sh = (t * .6) % 1; const g = ctx.createLinearGradient(-90, -180 + sh * 360, 90, -120 + sh * 360); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,245,220,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save(); ctx.clip(); ctx.fillStyle = g; ctx.fillRect(-100, -200, 200, 400); ctx.restore();
    ctx.lineWidth = 2; ctx.globalAlpha = .6; ctx.beginPath(); ctx.moveTo(-70, 120); ctx.quadraticCurveTo(0, 150, 70, 120); ctx.stroke(); ctx.globalAlpha = 1;
  } else if (name === 'bonetools') {
    ctx.strokeStyle = CREAM; ctx.fillStyle = 'rgba(243,230,204,0.25)';
    const bone = (x, r, len, kind) => { ctx.save(); ctx.translate(x, 0); ctx.rotate(r); ctx.beginPath(); ctx.moveTo(-12, -len / 2); ctx.lineTo(12, -len / 2); ctx.lineTo(8, len / 2 - 30); ctx.lineTo(0, len / 2); ctx.lineTo(-8, len / 2 - 30); ctx.closePath(); ctx.fill(); ctx.stroke();
      if (kind === 1) { ctx.beginPath(); ctx.ellipse(0, -len / 2 + 18, 4, 9, 0, 0, 7); ctx.stroke(); } if (kind === 2) { L([[-12, len / 2 - 60], [-26, len / 2 - 40]]); L([[12, len / 2 - 60], [26, len / 2 - 40]]); } ctx.restore(); };
    bone(-150, -.15, 300, 1); bone(-60, .05, 340, 0); bone(30, -.08, 280, 2); bone(120, .12, 320, 0);
    ctx.strokeStyle = '#d9c9a8'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(150, -170); ctx.quadraticCurveTo(200, -100, 170, -20); ctx.stroke(); L([[178, -120], [215, -140]]);
  } else if (name === 'rice') {
    ctx.fillStyle = 'rgba(180,90,50,0.35)'; ctx.beginPath(); ctx.moveTo(-170, 40); ctx.lineTo(-120, -60); ctx.lineTo(110, -80); ctx.lineTo(180, 20); ctx.lineTo(100, 150); ctx.lineTo(-90, 160); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#1a1108'; ctx.lineWidth = 3; const r = rng(9); for (let k = 0; k < 14; k++) { const x = -110 + r() * 230, y = -40 + r() * 170, a = r() * 3; ctx.beginPath(); ctx.ellipse(x, y, 16, 6, a, 0, 7); ctx.stroke(); }
    ctx.strokeStyle = GOLD; ctx.lineWidth = 4; ctx.save(); ctx.translate(150, -60); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-30, -80, -80, -150); ctx.stroke(); ctx.fillStyle = 'rgba(227,180,95,0.6)';
    for (let k = 0; k < 6; k++) { const u = .35 + k * .11, x = -80 * u * u - 30 * 2 * u * (1 - u) * 0, y = -150 * u; ctx.beginPath(); ctx.ellipse(x - 16, y, 7, 13, .6, 0, 7); ctx.fill(); ctx.stroke(); } ctx.restore();
  } else if (name === 'skullhole') {
    ctx.fillStyle = 'rgba(243,230,204,0.18)'; ctx.beginPath(); ctx.ellipse(0, -30, 150, 135, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-90, 70); ctx.quadraticCurveTo(-80, 160, 0, 165); ctx.quadraticCurveTo(80, 160, 90, 70); ctx.stroke();
    ctx.fillStyle = '#1a1108'; ctx.beginPath(); ctx.ellipse(-55, 20, 32, 26, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(55, 20, 32, 26, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 55); ctx.lineTo(-14, 90); ctx.lineTo(14, 90); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = OCHRE; ctx.fillStyle = '#1a1108'; ctx.beginPath(); ctx.arc(40, -110, 22, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(-50, -95, 14, 0, 7); ctx.fill(); ctx.stroke();
  } else if (name === 'dolmen') {
    ctx.fillStyle = 'rgba(120,90,50,0.35)';
    const slab = (x, w, h) => { ctx.beginPath(); ctx.moveTo(x, 150); ctx.lineTo(x + 6, 150 - h); ctx.lineTo(x + w, 150 - h + 6); ctx.lineTo(x + w - 4, 150); ctx.closePath(); ctx.fill(); ctx.stroke(); };
    slab(-150, 50, 170); slab(-25, 55, 180); slab(100, 50, 165);
    ctx.beginPath(); ctx.moveTo(-200, -30); ctx.lineTo(-170, -75); ctx.lineTo(160, -95); ctx.lineTo(210, -45); ctx.lineTo(180, -15); ctx.lineTo(-180, 0); ctx.closePath(); ctx.fillStyle = 'rgba(150,110,60,0.45)'; ctx.fill(); ctx.stroke();
    ctx.lineWidth = 3; L([[-210, 150], [215, 150]]); ctx.globalAlpha = .6; L([[-120, -40], [-40, -55]]); L([[40, -60], [130, -70]]);
  } else if (name === 'cist') {
    ctx.fillStyle = 'rgba(120,90,50,0.3)'; ctx.lineWidth = 3; L([[-210, -60], [210, -60]]); ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-150, -20); ctx.lineTo(150, -20); ctx.lineTo(150, 160); ctx.lineTo(-150, 160); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-170, -45); ctx.lineTo(170, -45); ctx.lineTo(170, -20); ctx.lineTo(-170, -20); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1a1108'; ctx.beginPath(); ctx.arc(0, 70, 34, 0, 7); ctx.fill(); ctx.stroke();
    ctx.globalAlpha = .7; ctx.lineWidth = 2; L([[-100, -20], [-100, 160]]); L([[100, -20], [100, 160]]);
    ctx.globalAlpha = 1; ctx.strokeStyle = CREAM; for (let k = 0; k < 5; k++) { const x = -190 + k * 95; ctx.beginPath(); ctx.ellipse(x, -95, 26, 18, 0, 0, 7); ctx.stroke(); }
  } else if (name === 'ring') {
    ctx.fillStyle = 'rgba(150,110,60,0.4)'; for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; ctx.beginPath(); ctx.ellipse(Math.cos(a) * 170, Math.sin(a) * 90 + 20, 28, 20, a, 0, 7); ctx.fill(); ctx.stroke(); }
    ctx.globalAlpha = .5; ctx.setLineDash([8, 10]); ctx.beginPath(); ctx.ellipse(0, 20, 90, 45, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]);
  } else if (name === 'menhir') {
    ctx.fillStyle = 'rgba(150,110,60,0.4)'; ctx.beginPath(); ctx.moveTo(-55, 170); ctx.lineTo(-62, -60); ctx.lineTo(-30, -180); ctx.lineTo(25, -195); ctx.lineTo(55, -90); ctx.lineTo(60, 170); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 3; L([[-200, 170], [200, 170]]); ctx.globalAlpha = .6; L([[-20, -120], [-10, 40]]); ctx.strokeStyle = CREAM; ctx.beginPath(); ctx.arc(150, -130, 30, 0, 7); ctx.stroke();
  } else if (name === 'umbrella') {
    ctx.fillStyle = 'rgba(150,110,60,0.4)';
    for (const [x, s] of [[-95, 1], [110, .8]]) { ctx.save(); ctx.translate(x, 20); ctx.scale(s, s);
      [-60, -20, 20, 60].forEach(px => L([[px * .9, 150], [px * .25, -40]]));
      ctx.beginPath(); ctx.moveTo(-120, -30); ctx.quadraticCurveTo(0, -170, 120, -30); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
    ctx.lineWidth = 3; L([[-210, 172], [210, 172]]);
  } else if (name === 'seal') {
    ctx.fillStyle = 'rgba(200,170,120,0.16)'; ctx.beginPath(); ctx.roundRect(-170, -170, 340, 340, 26); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 2.5; ctx.beginPath(); ctx.roundRect(-150, -150, 300, 300, 18); ctx.stroke(); ctx.lineWidth = 4;
    // signs along the top
    L([[-110, -125], [-110, -85]]); L([[-95, -125], [-95, -85]]); ctx.beginPath(); ctx.ellipse(-45, -105, 16, 22, 0, 0, 7); ctx.stroke(); L([[-45, -127], [-45, -83]]);
    L([[5, -125], [5, -85], [30, -85]]); L([[55, -125], [75, -105], [55, -85], [35, -105]], true); L([[100, -125], [100, -85]]); L([[115, -125], [115, -85]]); L([[90, -105], [125, -105]]);
    // bull
    ctx.beginPath(); ctx.moveTo(-95, 10); ctx.bezierCurveTo(-90, -40, 40, -45, 70, -20); ctx.lineTo(95, -40); ctx.lineTo(120, -30); ctx.lineTo(118, 0); ctx.lineTo(90, 10); ctx.bezierCurveTo(80, 40, 60, 55, 40, 55); ctx.lineTo(-60, 55); ctx.bezierCurveTo(-90, 50, -100, 35, -95, 10); ctx.closePath(); ctx.fillStyle = 'rgba(227,180,95,0.18)'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(100, -38); ctx.quadraticCurveTo(95, -75, 130, -80); ctx.stroke(); // horn
    L([[-70, 55], [-75, 125]]); L([[-40, 55], [-38, 125]]); L([[25, 55], [20, 125]]); L([[50, 52], [58, 125]]); L([[-95, 15], [-120, 60]]);
    L([[-130, 95], [-110, 95], [-115, 130], [-125, 130]], true); // small stand in front
  } else if (name === 'train') {
    ctx.fillStyle = 'rgba(200,170,120,0.16)';
    ctx.beginPath(); ctx.roundRect(-170, -40, 220, 90, 20); ctx.fill(); ctx.stroke(); // boiler
    ctx.beginPath(); ctx.rect(50, -110, 110, 160); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.rect(75, -85, 60, 50); ctx.stroke(); // cab
    L([[35, -120], [175, -120]]); ctx.beginPath(); ctx.moveTo(-140, -40); ctx.lineTo(-150, -105); ctx.lineTo(-105, -105); ctx.lineTo(-115, -40); ctx.stroke(); // chimney
    L([[-170, 50], [-200, 80], [-170, 80]]);
    [[-120, 85, 32], [-40, 85, 32], [90, 80, 42]].forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill(); });
    L([[-120, 85], [90, 80]]);
    ctx.lineWidth = 3; L([[-220, 130], [220, 130]]); for (let k = -200; k <= 200; k += 40) L([[k, 122], [k + 14, 142]]);
    ctx.strokeStyle = 'rgba(243,230,204,0.55)'; for (let k = 0; k < 3; k++) { const r = 22 + k * 10, x = -130 - k * 35 - (t * 20 % 30), y = -140 - k * 30; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); }
  } else if (name === 'bricks') {
    ctx.fillStyle = 'rgba(180,100,60,0.22)';
    for (let r = 0; r < 6; r++) for (let c = -1; c < 4; c++) { const x = -200 + c * 120 + (r % 2 ? 60 : 0), y = -165 + r * 55; const x0 = Math.max(x, -200), x1 = Math.min(x + 110, 200); if (x1 - x0 < 20) continue; ctx.beginPath(); ctx.rect(x0, y, x1 - x0, 45); ctx.fill(); ctx.stroke(); }
    ctx.globalAlpha = .9; ctx.strokeStyle = CREAM; ctx.lineWidth = 3; L([[-200, 175], [200, 175]]); L([[-150, 175], [-120, 145], [-80, 175]]); L([[30, 175], [70, 150], [110, 175]]);
  } else if (name === 'newspaper') {
    ctx.fillStyle = 'rgba(243,230,204,0.10)'; ctx.beginPath(); ctx.rect(-160, -190, 320, 380); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 6; L([[-130, -150], [130, -150]]); ctx.lineWidth = 2.5; L([[-130, -125], [130, -125]]); L([[-130, -118], [130, -118]]);
    ctx.lineWidth = 5; L([[-120, -85], [120, -85]]); L([[-90, -60], [90, -60]]); ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.rect(-130, -35, 150, 120); ctx.stroke(); L([[-130, 85], [20, -35]]); L([[-130, -35], [20, 85]]);
    for (let k = 0; k < 6; k++) L([[40, -30 + k * 20], [130, -30 + k * 20]]);
    for (let k = 0; k < 4; k++) L([[-130, 110 + k * 20], [130, 110 + k * 20]]);
  } else if (name === 'weights') {
    ctx.fillStyle = 'rgba(200,170,120,0.2)';
    [[-150, 60, 110], [-10, 90, 80], [100, 110, 58], [180, 125, 40]].forEach(([x, y, s]) => { ctx.beginPath(); ctx.rect(x - s / 2, y - s, s, s); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - s / 2, y - s); ctx.lineTo(x - s / 2 + s * .3, y - s * 1.3); ctx.lineTo(x + s / 2 + s * .3, y - s * 1.3); ctx.lineTo(x + s / 2, y - s); ctx.moveTo(x + s / 2 + s * .3, y - s * 1.3); ctx.lineTo(x + s / 2 + s * .3, y - s * .3); ctx.lineTo(x + s / 2, y); ctx.stroke(); });
    ctx.lineWidth = 3; L([[-220, 140], [220, 140]]); L([[0, -170], [0, -60]]); L([[-150, -150], [150, -150]]); L([[-150, -150], [-180, -100], [-120, -100], [-150, -150]]); L([[150, -150], [120, -100], [180, -100], [150, -150]]);
  } else if (name === 'gulfseal') {
    ctx.fillStyle = 'rgba(227,180,95,0.16)'; ctx.beginPath(); ctx.arc(0, 0, 150, 0, 7); ctx.fill(); ctx.stroke(); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, 132, 0, 7); ctx.stroke();
    ctx.lineWidth = 4; L([[-90, 40], [-50, -50], [-10, 40]]); L([[-50, -50], [-50, -90]]); ctx.beginPath(); ctx.arc(60, -10, 34, 0, 7); ctx.stroke(); L([[30, 60], [95, 60]]); L([[60, 24], [60, 60]]);
    for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(-80 + k * 50, 95, 6, 0, 7); ctx.stroke(); }
  } else if (name === 'cylinder') {
    ctx.fillStyle = 'rgba(200,170,120,0.18)'; ctx.beginPath(); ctx.rect(-170, -120, 120, 240); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(-110, -120, 60, 18, 0, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.ellipse(-110, 120, 60, 18, 0, 0, Math.PI); ctx.stroke();
    ctx.lineWidth = 2.5; for (let k = 0; k < 5; k++) L([[-160, -80 + k * 40], [-60, -80 + k * 40]]);
    ctx.fillStyle = 'rgba(243,230,204,0.10)'; ctx.beginPath(); ctx.rect(-20, -110, 210, 220); ctx.fill(); ctx.stroke(); // rolled impression
    ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(40, -50, 18, 0, 7); ctx.stroke(); L([[40, -32], [40, 40]]); L([[10, 0], [70, 0]]); L([[40, 40], [20, 90]]); L([[40, 40], [60, 90]]);
    ctx.beginPath(); ctx.arc(140, -50, 18, 0, 7); ctx.stroke(); L([[140, -32], [140, 40]]); L([[110, 0], [170, 0]]); L([[140, 40], [120, 90]]); L([[140, 40], [160, 90]]);
    for (let k = 0; k < 4; k++) L([[75 + k * 6, -90], [75 + k * 6, -70]]);
  } else if (name === 'pashupati') {
    ctx.fillStyle = 'rgba(200,170,120,0.16)'; ctx.beginPath(); ctx.roundRect(-190, -190, 380, 380, 26); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 3; L([[-150, -150], [-150, -120]]); L([[-120, -150], [-120, -120]]); ctx.beginPath(); ctx.arc(-80, -135, 13, 0, 7); ctx.stroke(); L([[-40, -150], [-25, -120], [-10, -150]]); L([[30, -150], [30, -120]]); ctx.beginPath(); ctx.ellipse(80, -135, 12, 17, 0, 0, 7); ctx.stroke(); L([[130, -150], [150, -120]]);
    ctx.lineWidth = 4; ctx.fillStyle = 'rgba(160,110,60,0.3)';
    ctx.beginPath(); ctx.ellipse(0, -55, 30, 36, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-25, -80); ctx.quadraticCurveTo(-90, -95, -95, -140); ctx.moveTo(25, -80); ctx.quadraticCurveTo(90, -95, 95, -140); ctx.stroke(); L([[0, -92], [0, -125]]);
    ctx.beginPath(); ctx.moveTo(-28, -20); ctx.lineTo(-40, 50); ctx.lineTo(40, 50); ctx.lineTo(28, -20); ctx.closePath(); ctx.fill(); ctx.stroke();
    L([[-40, 50], [-90, 75], [0, 80], [90, 75], [40, 50]]); L([[-28, -10], [-70, 20], [-55, 55]]); L([[28, -10], [70, 20], [55, 55]]);
    ctx.beginPath(); ctx.rect(-75, 82, 150, 30); ctx.stroke(); L([[-60, 112], [-60, 135]]); L([[60, 112], [60, 135]]);
    ctx.lineWidth = 3; ctx.globalAlpha = .85;
    ctx.beginPath(); ctx.ellipse(-130, -40, 30, 22, 0, 0, 7); ctx.stroke(); L([[-155, -30], [-165, 5]]); // elephant
    ctx.beginPath(); ctx.ellipse(-130, 40, 34, 16, 0, 0, 7); ctx.stroke(); L([[-160, 35], [-170, 15]]); // tiger
    ctx.beginPath(); ctx.ellipse(130, -40, 32, 20, 0, 0, 7); ctx.stroke(); L([[100, -50], [90, -75]]); L([[160, -50], [170, -75]]); // buffalo
    ctx.beginPath(); ctx.ellipse(130, 40, 34, 20, 0, 0, 7); ctx.stroke(); L([[165, 35], [180, 15]]); // rhino
    ctx.beginPath(); ctx.ellipse(-30, 160, 18, 10, 0, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.ellipse(30, 160, 18, 10, 0, 0, 7); ctx.stroke();
  } else if (name === 'figurine') {
    ctx.fillStyle = 'rgba(190,110,60,0.3)';
    ctx.beginPath(); ctx.moveTo(-70, -120); ctx.quadraticCurveTo(0, -200, 70, -120); ctx.lineTo(55, -95); ctx.lineTo(-55, -95); ctx.closePath(); ctx.fill(); ctx.stroke(); // fan headdress
    ctx.beginPath(); ctx.arc(-70, -95, 20, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(70, -95, 20, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -70, 30, 34, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-35, -35); ctx.lineTo(-60, 60); ctx.lineTo(-45, 190); ctx.lineTo(45, 190); ctx.lineTo(60, 60); ctx.lineTo(35, -35); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 3; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(0, -40 + k * 4, 40 + k * 14, .3, Math.PI - .3); ctx.stroke(); }
    L([[-35, -30], [-90, 40], [-60, 60]]); L([[35, -30], [90, 40], [60, 60]]); L([[-50, 100], [50, 100]]);
  } else if (name === 'cone') {
    ctx.fillStyle = 'rgba(160,120,80,0.3)'; for (const [x, s] of [[-110, .8], [10, 1.1], [130, .7]]) { ctx.save(); ctx.translate(x, 140); ctx.scale(s, s); ctx.beginPath(); ctx.moveTo(-55, 0); ctx.quadraticCurveTo(-50, -150, 0, -190); ctx.quadraticCurveTo(50, -150, 55, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, 0, 55, 12, 0, 0, 7); ctx.stroke(); ctx.restore(); }
  } else if (name === 'sack') {
    ctx.fillStyle = 'rgba(170,130,80,0.3)'; ctx.beginPath(); ctx.moveTo(-40, -90); ctx.bezierCurveTo(-170, -40, -170, 170, 0, 170); ctx.bezierCurveTo(170, 170, 170, -40, 40, -90); ctx.closePath(); ctx.fill(); ctx.stroke();
    L([[-40, -90], [-60, -150]]); L([[40, -90], [60, -150]]); L([[-45, -95], [45, -95]]);
    ctx.fillStyle = 'rgba(200,110,60,0.6)'; ctx.beginPath(); ctx.ellipse(0, -100, 48, 34, 0, 0, 7); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 2.5; ctx.beginPath(); ctx.roundRect(-22, -118, 44, 36, 4); ctx.stroke(); L([[-12, -110], [-12, -92]]); L([[0, -110], [0, -92]]); L([[12, -110], [12, -92]]);
  } else if (name === 'rtl') {
    ctx.fillStyle = 'rgba(160,110,60,0.3)'; ctx.beginPath(); ctx.roundRect(-215, -110, 430, 140, 10); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = CREAM; ctx.lineWidth = 5; for (let k = 0; k < 6; k++) { if (prog(p * 6, k, k + 1) <= 0) continue; const x = 170 - k * 68; if (k % 3 === 0) { L([[x - 10, -75], [x - 10, -5]]); L([[x + 10, -75], [x + 10, -5]]); } else if (k % 3 === 1) { ctx.beginPath(); ctx.ellipse(x, -40, 18, 28, 0, 0, 7); ctx.stroke(); } else { L([[x - 18, -75], [x, -5], [x + 18, -75]]); } }
    ctx.strokeStyle = GOLD; ctx.lineWidth = 6; L([[180, 110], [-180, 110]]); L([[-150, 85], [-185, 110], [-150, 135]]);
  } else if (name === 'board') {
    ctx.fillStyle = 'rgba(110,70,35,0.45)'; ctx.beginPath(); ctx.roundRect(-230, -70, 460, 140, 8); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = CREAM; ctx.lineWidth = 5; const n = 10; for (let k = 0; k < n; k++) { if (prog(p * n, k, k + 1) <= 0) continue; const x = 200 - k * 44; const g = [0, 1, 0, 2, 0, 3, 1, 0, 2, 3][k];
      if (g === 0) { ctx.beginPath(); ctx.arc(x, 0, 16, 0, 7); ctx.stroke(); L([[x - 16, 0], [x + 16, 0]]); L([[x, -16], [x, 16]]); } else if (g === 1) { L([[x, -35], [x, 35]]); } else if (g === 2) { L([[x - 14, -30], [x, 30], [x + 14, -30]]); } else { ctx.beginPath(); ctx.ellipse(x, 0, 12, 30, 0, 0, 7); ctx.stroke(); } }
    ctx.strokeStyle = GOLD; ctx.lineWidth = 3; L([[-230, 120], [230, 120]]); L([[-230, 105], [-230, 135]]); L([[230, 105], [230, 135]]);
  } else if (name === 'horse') {
    const b = Math.sin(t * 3) * 5; ctx.translate(0, b); ctx.fillStyle = 'rgba(227,180,95,0.28)';
    ctx.beginPath(); ctx.moveTo(-120, -20); ctx.bezierCurveTo(-60, -55, 20, -30, 62, -62); ctx.bezierCurveTo(78, -105, 100, -150, 128, -168); ctx.lineTo(134, -188); ctx.lineTo(146, -164);
    ctx.bezierCurveTo(165, -150, 180, -125, 194, -104); ctx.bezierCurveTo(192, -88, 176, -86, 164, -94); ctx.bezierCurveTo(146, -106, 132, -98, 126, -78); ctx.bezierCurveTo(124, -30, 120, 10, 92, 32);
    ctx.bezierCurveTo(50, 44, 0, 28, -50, 40); ctx.bezierCurveTo(-90, 48, -130, 40, -136, 10); ctx.closePath(); ctx.fill(); ctx.stroke();
    L([[-120, 34], [-150, 88], [-118, 130], [-128, 168]]); L([[-92, 42], [-82, 96], [-124, 140], [-112, 174]]); L([[72, 38], [112, 84], [164, 74], [184, 98]]); L([[92, 30], [142, 58], [186, 34], [204, 58]]);
    ctx.beginPath(); ctx.moveTo(-134, 2); ctx.bezierCurveTo(-180, -30, -196, 20, -214, 46); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-130, -8); ctx.bezierCurveTo(-176, -50, -204, -8, -216, 18); ctx.stroke();
    for (let k = 0; k < 5; k++) { const x = 118 - k * 14, y = -164 + k * 24; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - 26, y - 6, x - 42, y + 10); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(152, -134, 4, 0, 7); ctx.stroke(); ctx.strokeStyle = '#c8643a'; ctx.beginPath(); ctx.moveTo(98, -70); ctx.quadraticCurveTo(112, -52, 130, -62); ctx.stroke();
  } else if (name === 'crown') {
    ctx.fillStyle = 'rgba(227,180,95,0.3)'; ctx.beginPath(); ctx.moveTo(-150, 90); ctx.lineTo(-170, -60); ctx.lineTo(-85, 10); ctx.lineTo(0, -140); ctx.lineTo(85, 10); ctx.lineTo(170, -60); ctx.lineTo(150, 90); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.rect(-150, 90, 300, 42); ctx.fill(); ctx.stroke(); for (const [x, y] of [[-170, -76], [0, -158], [170, -76]]) { ctx.beginPath(); ctx.arc(x, y, 14, 0, 7); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#c8643a'; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.arc(k * 58, 111, 9, 0, 7); ctx.fill(); }
  } else if (name === 'forge') {
    ctx.fillStyle = 'rgba(120,110,100,0.4)'; ctx.beginPath(); ctx.moveTo(-190, 20); ctx.lineTo(120, 20); ctx.lineTo(120, 60); ctx.bezierCurveTo(60, 66, 50, 90, 50, 120); ctx.lineTo(100, 160); ctx.lineTo(-100, 160); ctx.lineTo(-50, 120); ctx.bezierCurveTo(-50, 80, -120, 70, -190, 20); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.save(); ctx.strokeStyle = '#ff9a3c'; ctx.fillStyle = 'rgba(255,130,40,0.85)'; ctx.shadowColor = '#ff8020'; ctx.shadowBlur = 40; ctx.beginPath(); ctx.rect(-110, -2, 260, 20); ctx.fill(); ctx.stroke(); ctx.restore();
    const h = Math.abs(Math.sin(t * 2.2)); ctx.save(); ctx.translate(170, -20); ctx.rotate(h * .5 - .05); ctx.fillStyle = 'rgba(227,180,95,0.3)'; ctx.beginPath(); ctx.rect(-190, -16, 190, 14); ctx.stroke(); ctx.beginPath(); ctx.rect(-230, -52, 56, 80); ctx.fill(); ctx.stroke(); ctx.restore();
    const r = rng(4); ctx.strokeStyle = '#ffc46a'; ctx.lineWidth = 3; for (let k = 0; k < 18; k++) { const a = -Math.PI * r(), d0 = 30 + ((t * 120 + r() * 160) % 160), al = 1 - d0 / 200; ctx.save(); ctx.globalAlpha *= Math.max(0, al); L([[-40 + Math.cos(a) * d0, -8 + Math.sin(a) * d0], [-40 + Math.cos(a) * (d0 + 16), -8 + Math.sin(a) * (d0 + 16)]]); ctx.restore(); }
  } else if (name === 'plough') {
    ctx.lineWidth = 12; L([[-190, -40], [60, 60]]); ctx.lineWidth = 10; L([[60, 60], [130, -130], [170, -140]]); ctx.lineWidth = 4;
    ctx.fillStyle = 'rgba(200,100,58,0.5)'; ctx.beginPath(); ctx.moveTo(80, 20); ctx.lineTo(-30, 130); ctx.lineTo(40, 110); ctx.lineTo(100, 60); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.lineWidth = 8; L([[-190, -110], [-190, 30]]); ctx.lineWidth = 4; ctx.strokeStyle = '#8a5a2b'; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-200, 140 + k * 18); ctx.bezierCurveTo(-80, 120 + k * 18, 60, 160 + k * 18, 200, 138 + k * 18); ctx.stroke(); }
  } else if (name === 'greybowl') {
    ctx.fillStyle = 'rgba(150,150,148,0.55)'; ctx.beginPath(); ctx.moveTo(-180, -70); ctx.bezierCurveTo(-176, 40, -110, 130, 0, 130); ctx.bezierCurveTo(110, 130, 176, 40, 180, -70); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(90,90,88,0.7)'; ctx.beginPath(); ctx.ellipse(0, -70, 180, 34, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.shadowBlur = 0; ctx.strokeStyle = '#0c0a08'; ctx.fillStyle = '#0c0a08'; ctx.lineWidth = 5;
    for (let k = -5; k <= 5; k++) L([[k * 30, -28], [k * 28, 8]]); for (let k = -4; k <= 4; k++) { ctx.beginPath(); ctx.arc(k * 30, 30, 5, 0, 7); ctx.fill(); } for (const x of [-60, 0, 60]) { ctx.beginPath(); ctx.arc(x, 72, 20, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(x, 72, 9, 0, 7); ctx.stroke(); }
  } else if (name === 'magnifier') {
    ctx.beginPath(); ctx.arc(-25, -25, 95, 0, 7); ctx.stroke(); ctx.lineWidth = 16; L([[45, 45], [130, 130]]);
  }
  ctx.restore();
}

// ---------- drawing ----------
const canvas = createCanvas(W, H), ctx = canvas.getContext('2d');
function landPath() { ctx.beginPath(); for (const r of rings) { ctx.moveTo(...r[0]); for (const p of r) ctx.lineTo(...p); ctx.closePath(); } }
function camAt(seg, u) { const prev = seg.i > 0 ? S[seg.i - 1].cam : OV, cur = S[seg.i].cam; const k = eio(prog(u, 0, 1.6)); return { x: lerp(prev.c[0], cur.c[0], k), y: lerp(prev.c[1], cur.c[1], k), z: lerp(prev.z, cur.z, k) }; }
function mapAlpha(seg, u) { const prev = seg.i > 0 ? S[seg.i - 1].map : 0; return lerp(prev, S[seg.i].map, eio(prog(u, 0, .9))); }
const firstMark = {}; for (const s of SEG) for (const m of (S[s.i].marks || [])) if (!(m in firstMark)) firstMark[m] = s.i;
const firstDots = (SEG.find(s => S[s.i].dots) || { i: -1 }).i;

function drawMap(seg, u, t, a) {
  if (a <= 0.003) return; const c = camAt(seg, u); const sp = S[seg.i];
  const toS = ([x, y]) => [W / 2 + (x - c.x) * c.z, H / 2 + (y - c.y) * c.z];
  ctx.save(); ctx.globalAlpha = a; ctx.translate(W / 2, H / 2); ctx.scale(c.z, c.z); ctx.translate(-c.x, -c.y);
  landPath(); const g = ctx.createRadialGradient(W / 2, H / 2, 50, W / 2, H / 2, 600); g.addColorStop(0, '#6b4a22'); g.addColorStop(1, '#2e1f10'); ctx.fillStyle = g; ctx.fill('evenodd');
  const dp = sp.draw ? eio(prog(u, 0, 2.6)) : 1;
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.5 / c.z; ctx.shadowColor = GOLD; ctx.shadowBlur = 14; ctx.lineJoin = 'round';
  rings.forEach((r, i) => { ctx.beginPath(); ctx.moveTo(...r[0]); for (const q of r) ctx.lineTo(...q); ctx.closePath(); if (dp < 1) ctx.setLineDash([ringLen[i] * dp, ringLen[i] + 10]); ctx.stroke(); }); ctx.setLineDash([]); ctx.shadowBlur = 0;
  // Toba
  if (sp.toba) { const [tx, ty] = P(TOBA); const ep = sp.toba === 'erupt' ? eout(prog(u, .8, seg.speak)) : 1;
    if (sp.toba === 'erupt') { const fl = .5 + .5 * Math.sin(t * 14); const gl = ctx.createRadialGradient(tx, ty, 0, tx, ty, 70); gl.addColorStop(0, `rgba(255,140,60,${.9 * fl})`); gl.addColorStop(1, 'rgba(255,90,30,0)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(tx, ty, 70, 0, 7); ctx.fill(); }
    const R = 60 + ep * 900; const ash = ctx.createRadialGradient(tx, ty, R * .2, tx, ty, R); ash.addColorStop(0, `rgba(150,145,140,${.45 * Math.max(ep, .4)})`); ash.addColorStop(1, 'rgba(150,145,140,0)'); ctx.fillStyle = ash; ctx.beginPath(); ctx.arc(tx, ty, R, 0, 7); ctx.fill();
    if (sp.toba === 'ash') { ctx.save(); landPath(); ctx.clip(); ctx.fillStyle = 'rgba(160,155,150,0.18)'; ctx.fillRect(0, 0, W, H); ctx.restore(); } }
  // routes
  (sp.routes || []).forEach((route, ri) => { const pts = [route.from, ...route.via, route.to].map(P); const rp = eio(prog(u, .5 + ri * .7, 2.8 + ri * .7));
    let tot = 0; const sl = pts.slice(1).map((q, k) => { const d = Math.hypot(q[0] - pts[k][0], q[1] - pts[k][1]); tot += d; return d; });
    ctx.strokeStyle = CREAM; ctx.lineWidth = 3 / c.z; ctx.setLineDash([10 / c.z, 8 / c.z]); ctx.lineDashOffset = -t * 30 / c.z;
    ctx.beginPath(); let rem = tot * rp; ctx.moveTo(...pts[0]); let head = pts[0], dir = [1, 0];
    for (let k = 1; k < pts.length && rem > 0; k++) { const d = sl[k - 1], f = Math.min(1, rem / d); head = [lerp(pts[k - 1][0], pts[k][0], f), lerp(pts[k - 1][1], pts[k][1], f)]; dir = [(pts[k][0] - pts[k - 1][0]) / d, (pts[k][1] - pts[k - 1][1]) / d]; ctx.lineTo(...head); rem -= d; }
    ctx.stroke(); ctx.setLineDash([]);
    if (rp > .02) { ctx.fillStyle = CREAM; ctx.save(); ctx.translate(...head); ctx.rotate(Math.atan2(dir[1], dir[0])); const s = 1 / c.z; ctx.beginPath(); ctx.moveTo(14 * s, 0); ctx.lineTo(-10 * s, 9 * s); ctx.lineTo(-10 * s, -9 * s); ctx.closePath(); ctx.fill(); ctx.restore(); } });
  // tool-site dots
  if (sp.dots) TOOLSITES.forEach((e, k) => { const st = seg.i === firstDots ? .4 + k * (seg.speak * .7 / TOOLSITES.length) : -1; const ea = prog(u, st, st + .4); if (!ea) return; const [x, y] = P(e);
    ctx.fillStyle = `rgba(255,236,200,${ea})`; ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4); const s = 5.5 / c.z * (1 + (1 - eout(ea)) * 2); ctx.fillRect(-s, -s, 2 * s, 2 * s); ctx.restore(); });
  // marks
  for (const m of (sp.marks || [])) { const [x, y] = P(SITES[m].ll); const st = firstMark[m] === seg.i ? .9 : -1; const ma = prog(u, st, st + .6); if (!ma) continue;
    const R = 60 / Math.sqrt(c.z), pulse = 1 + .08 * Math.sin(t * 2.4); const gl = ctx.createRadialGradient(x, y, 0, x, y, R * pulse); gl.addColorStop(0, `rgba(255,200,110,${.8 * ma})`); gl.addColorStop(1, 'rgba(255,200,110,0)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(x, y, R * pulse, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff3d6'; ctx.beginPath(); ctx.arc(x, y, 7 / c.z, 0, 7); ctx.fill(); }
  ctx.restore();
  // labels (screen space, bilingual)
  if (sp.labels) for (const [m, sub] of Object.entries(sp.labels)) { const la = prog(u, 1.2, 1.8) * a; const [sx, sy] = toS(P(SITES[m].ll));
    if (sub === 'B') { text(ctx, SITES[m].n, sx, sy + 62, '52px Playfair', CREAM, 'center', la, { glow: '#000', blur: 18 }); text(ctx, SITES[m].h, sx, sy + 106, hiF(34), HIC, 'center', la, { glow: '#000', blur: 14 }); continue; }
    if (sub === 'T') { text(ctx, SITES[m].n, sx, sy - 92, '52px Playfair', CREAM, 'center', la, { glow: '#000', blur: 18 }); text(ctx, SITES[m].h, sx, sy - 46, hiF(34), HIC, 'center', la, { glow: '#000', blur: 14 }); continue; }
    const right = sub === 'R' || sub !== 'L' && sx < W * .62 && !(sp.ov && (sp.ov.t === 'fact' || sp.ov.t === 'icon')); const lx = sx + (right ? 44 : -44), al = right ? 'left' : 'right';
    text(ctx, SITES[m].n, lx, sy - 30, '52px Playfair', CREAM, al, la, { glow: '#000', blur: 18 });
    text(ctx, SITES[m].h, lx, sy + 18, hiF(34), HIC, al, la, { glow: '#000', blur: 14 });
    if (Array.isArray(sub)) { text(ctx, sub[0].toUpperCase(), lx, sy + 62, '22px InterB', GOLD, al, la, { spacing: '4px', glow: '#000', blur: 12 }); text(ctx, sub[1], lx, sy + 96, hiS(24), GOLD, al, la * .9, { glow: '#000', blur: 12 }); } }
  (sp.routes || []).forEach((route, ri) => { if (!route.lab) return; const [sx, sy] = toS(P(route.from)); const ra = prog(u, .4 + ri * .7, 1.0 + ri * .7) * a; const x = Math.max(80, Math.min(W - 460, sx));
    text(ctx, route.lab, x, sy + 40, '24px InterB', CREAM, 'left', ra, { spacing: '5px', glow: '#000', blur: 12 }); text(ctx, route.hi, x, sy + 72, hiS(24), HIC, 'left', ra, { glow: '#000', blur: 12 }); });
  if (sp.toba === 'erupt') { const [sx, sy] = toS(P(TOBA)); const ta = prog(u, .8, 1.4) * a; text(ctx, 'TOBA', sx, sy + 60, '30px InterB', CREAM, 'center', ta, { spacing: '6px', glow: '#000', blur: 12 }); text(ctx, 'टोबा', sx, sy + 96, hiS(26), HIC, 'center', ta, { glow: '#000', blur: 12 }); }
}

function sidePanel(alpha, x0 = .48) { ctx.save(); ctx.globalAlpha = alpha * .6; const g = ctx.createLinearGradient(W * x0, 0, W, 0); g.addColorStop(0, 'rgba(10,7,5,0)'); g.addColorStop(.25, 'rgba(10,7,5,0.85)'); g.addColorStop(1, 'rgba(10,7,5,0.95)'); ctx.fillStyle = g; ctx.fillRect(W * x0, 0, W * (1 - x0), H); ctx.restore(); }

function drawOverlay(seg, u) {
  const sp = S[seg.i], ov = sp.ov; if (!ov) return; const D = seg.i === 0 ? seg.speak + .4 : seg.dur, out = 1 - prog(u, D - .35, D), inn = prog(u, .1, .7), a = Math.min(inn, out);
  if (ov.t === 'hook') ov.lines.forEach((s, k) => { const st = k * seg.speak * .25; const la = Math.min(prog(u, st, st + .6), out); const sc = 1 + .04 * prog(u, 0, D);
    ctx.save(); ctx.translate(W / 2 - 220, 360 + k * 130); ctx.scale(sc, sc); text(ctx, s, 0, 0, '72px Playfair', CREAM, 'center', la, { glow: 'rgba(227,180,95,0.6)', blur: 30 }); ctx.restore();
    ctx.save(); ctx.translate(W / 2 + 260, 364 + k * 130); ctx.scale(sc, sc); text(ctx, ov.hi[k], 0, 0, hiF(64), GOLD, 'center', la, { glow: 'rgba(227,180,95,0.5)', blur: 26 }); ctx.restore(); });
  else if (ov.t === 'bigq') { const n = ov.lines.length; ov.lines.forEach((s, k) => text(ctx, s, W / 2, H / 2 - 60 - (n - 1) * 42 + k * 84, 'italic 64px PlayfairI', GOLD, 'center', a, { glow: 'rgba(227,180,95,0.7)', blur: 35 }));
    text(ctx, ov.hi, W / 2, H / 2 + 40 + (n - 1) * 42, hiF(54), CREAM, 'center', Math.min(prog(u, .4, 1.0), out), { glow: 'rgba(227,180,95,0.4)', blur: 24 }); }
  else if (ov.t === 'kicker') { text(ctx, ov.s, 120, LB + 56, '26px InterB', GOLD, 'left', a, { spacing: '7px', glow: '#000', blur: 10 }); text(ctx, ov.hi, 120, LB + 98, hiS(28), HIC, 'left', a, { glow: '#000', blur: 10 });
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = GOLD; ctx.fillRect(120, LB + 126, 90 * eout(inn), 3); ctx.restore(); }
  else if (ov.t === 'title') { text(ctx, ov.k, W / 2, 300, '28px InterB', GOLD, 'center', a, { spacing: '14px' });
    const z = 1.06 - .06 * eout(prog(u, .2, D)); ctx.save(); ctx.translate(W / 2, 395); ctx.scale(z, z); text(ctx, ov.s, 0, 0, '96px Playfair', CREAM, 'center', a, { glow: 'rgba(227,180,95,0.55)', blur: 36, maxW: 1500 }); ctx.restore();
    text(ctx, ov.hi, W / 2, 485, hiF(58), GOLD, 'center', Math.min(prog(u, .5, 1.1), out), { glow: 'rgba(227,180,95,0.4)', blur: 24 });
    ctx.save(); ctx.translate(W / 2, 700); ctx.scale(.55, .55); ctx.globalAlpha = a * .9; icon(ctx, ov.icon, prog(u, .3, 1.5), u); ctx.restore(); }
  else if (ov.t === 'stages') { text(ctx, ov.k, W / 2, 270, '28px InterB', GOLD, 'center', a, { spacing: '14px' }); text(ctx, ov.kh, W / 2, 320, hiS(32), HIC, 'center', a);
    const nI = ov.items.length, spI = nI > 4 ? .92 / nI : .25, bw = Math.min(380, W * spI - 22), tf = nI > 4 ? .62 : 1; ov.items.forEach(([e, h, lab], k) => { const x = W * (.5 + (k - (nI - 1) / 2) * spI), st = .3 + k * seg.speak * (nI > 4 ? .75 / nI : .19), sa = Math.min(prog(u, st, st + .6), out);
      ctx.save(); ctx.globalAlpha = sa; ctx.strokeStyle = 'rgba(227,180,95,0.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x - bw / 2, 400, bw, 300, 18); if (k === 1) { ctx.fillStyle = 'rgba(227,180,95,0.12)'; ctx.fill(); ctx.strokeStyle = GOLD; } ctx.stroke(); ctx.restore();
      text(ctx, e, x, 500, `${Math.round(64 * (tf < 1 ? .7 : 1))}px Playfair`, CREAM, 'center', sa, { glow: 'rgba(227,180,95,0.5)', blur: 26, maxW: bw - 40 }); text(ctx, h, x, 575, hiF(Math.round(52 * (tf < 1 ? .75 : 1))), GOLD, 'center', sa, { maxW: bw - 40 }); text(ctx, lab, x, 645, '20px InterB', GOLD, 'center', sa * .8, { spacing: '5px', maxW: bw - 30 }); });
    if (!ov.noline) { ctx.save(); ctx.globalAlpha = a * .5; ctx.fillStyle = GOLD; ctx.fillRect(W * .2, 760, W * .6 * eout(prog(u, .3, seg.speak)), 3); ctx.restore(); text(ctx, 'OLDEST', W * .2, 800, '18px InterB', GOLD, 'left', a * .7, { spacing: '4px' }); text(ctx, 'NEWEST', W * .8, 800, '18px InterB', GOLD, 'right', a * .7, { spacing: '4px' }); } }
  else if (ov.t === 'icon') { const ia = ov.cont ? out : a, ip = ov.cont ? 1 : prog(u, .1, 1.6), cx = W * .72, cy = 450; sidePanel(ia);
    ctx.save(); ctx.translate(cx, cy); ctx.scale(.9, .9); ctx.globalAlpha = ia; icon(ctx, ov.icon, ip, u); ctx.restore();
    const capA = Math.min(prog(u, ov.cont ? 0 : .6, ov.cont ? .5 : 1.2), out);
    text(ctx, ov.cap, cx, 700, '54px Playfair', CREAM, 'center', capA, { glow: 'rgba(227,180,95,0.4)', blur: 24 }); text(ctx, ov.hi, cx, 768, hiF(44), GOLD, 'center', capA);
    if (ov.sub) text(ctx, ov.sub.toUpperCase(), cx, 830, '22px InterB', HIC, 'center', capA, { spacing: '5px' }); }
  else if (ov.t === 'fact') { const fx = ov.left ? W * .24 : W * .74; if (!ov.left) sidePanel(a, .5);
    const fy = ov.left ? 330 : 460; const z = 1.15 - .15 * eout(prog(u, .1, .9)); ctx.save(); ctx.translate(fx, fy); ctx.scale(z, z); text(ctx, ov.big, 0, 0, '150px Playfair', GOLD, 'center', a, { glow: 'rgba(227,180,95,0.6)', blur: 40, maxW: 760 }); ctx.restore();
    const sa = Math.min(prog(u, .5, 1.1), out); text(ctx, ov.small.toUpperCase(), fx, fy + 125, '28px InterB', CREAM, 'center', sa, { spacing: '6px', glow: '#000', blur: 10 }); text(ctx, ov.hi, fx, fy + 180, hiF(42), GOLD, 'center', sa, { glow: '#000', blur: 10 }); }
  else if (ov.t === 'layers') { text(ctx, 'LAYER UPON LAYER', W / 2, 250, '28px InterB', GOLD, 'center', a, { spacing: '14px' }); text(ctx, 'परत-दर-परत', W / 2, 300, hiS(32), HIC, 'center', a);
    const L = [['Historical times', 'ऐतिहासिक काल', '#d9c9a8'], ['Later Stone Age', 'बाद का पाषाण काल', '#c79a5a'], ['Middle Stone Age', 'मध्य पाषाण काल', '#b5653a'], ['End of Old Stone Age', 'पुरापाषाण काल का अंत', '#8c3b22']];
    L.forEach(([e, h, col], k) => { const kk = 3 - k, st = .3 + kk * seg.speak * .2, la = Math.min(prog(u, st, st + .6), out), y = 400 + k * 110;
      ctx.save(); ctx.globalAlpha = la * .9; ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(W / 2 - 520, y, 1040 * eout(la), 90, 12); ctx.fill(); ctx.restore();
      text(ctx, e, W / 2 - 480, y + 45, '40px Playfair', '#1a1108', 'left', la); text(ctx, h, W / 2 + 480, y + 47, hiF(36), '#1a1108', 'right', la); });
    text(ctx, 'NEWEST ↑   OLDEST ↓', W / 2, 870, '20px InterB', GOLD, 'center', a * .8, { spacing: '5px' }); }
  else if (ov.t === 'palette') { text(ctx, 'THE PALETTE', W / 2, 270, '28px InterB', GOLD, 'center', a, { spacing: '14px' }); text(ctx, 'रंग', W / 2, 320, hiS(32), HIC, 'center', a);
    [['Red', 'लाल', '#a8402a', 'Most used'], ['White', 'सफ़ेद', '#ece4d4', 'Most used'], ['Yellow', 'पीला', '#d6a636', ''], ['Green', 'हरा', '#5f7a3a', '']].forEach(([e, h, col, note], k) => { const x = W * (.2 + k * .2), st = .3 + k * seg.speak * .2, pa = Math.min(prog(u, st, st + .6), out);
      ctx.save(); ctx.globalAlpha = pa; ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 30; ctx.beginPath(); ctx.arc(x, 520, 95 * (.6 + .4 * eout(pa)), 0, 7); ctx.fill(); ctx.restore();
      text(ctx, e, x, 680, '48px Playfair', CREAM, 'center', pa); text(ctx, h, x, 740, hiF(40), GOLD, 'center', pa); if (note) text(ctx, note.toUpperCase(), x, 795, '18px InterB', GOLD, 'center', pa * .8, { spacing: '4px' }); }); }
  else if (ov.t === 'quiz') { text(ctx, `QUESTION ${ov.n} OF 3  ·  सवाल ${ov.n}`, W / 2, 200, '26px InterB', GOLD, 'center', a, { spacing: '6px' });
    text(ctx, ov.q, W / 2, 280, '50px Playfair', CREAM, 'center', a, { glow: 'rgba(227,180,95,0.4)', blur: 24 }); text(ctx, ov.qh, W / 2, 350, hiF(40), GOLD, 'center', a);
    ov.o.forEach((s, k) => { const oa = Math.min(prog(u, .8 + k * .25, 1.3 + k * .25), out); const x = W / 2 + (k % 2 ? 30 : -630), y = 460 + Math.floor(k / 2) * 130;
      ctx.save(); ctx.globalAlpha = oa; ctx.strokeStyle = 'rgba(227,180,95,0.7)'; ctx.lineWidth = 2; ctx.fillStyle = 'rgba(30,20,10,0.75)'; ctx.beginPath(); ctx.roundRect(x, y, 600, 100, 14); ctx.fill(); ctx.stroke(); ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(x + 55, y + 50, 28, 0, 7); ctx.fill(); ctx.restore();
      text(ctx, 'ABCD'[k], x + 55, y + 52, '30px InterB', '#1a1108', 'center', oa); text(ctx, s, x + 105, y + 52, '38px InterM', CREAM, 'left', oa, { maxW: 470 }); });
    const tu = u - seg.speak, tl = 4.5; if (tu > 0) { const rem = clamp(1 - tu / tl), ta = Math.min(prog(tu, 0, .3), out), cx = W / 2, cy = 820;
      ctx.save(); ctx.globalAlpha = ta; ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(227,180,95,0.2)'; ctx.beginPath(); ctx.arc(cx, cy, 44, 0, 7); ctx.stroke(); ctx.strokeStyle = GOLD; ctx.beginPath(); ctx.arc(cx, cy, 44, -Math.PI / 2, -Math.PI / 2 + rem * Math.PI * 2); ctx.stroke(); ctx.restore();
      text(ctx, String(Math.max(0, Math.ceil(tl - tu))), cx, cy + 2, '40px InterB', CREAM, 'center', ta); } }
  else if (ov.t === 'end') { text(ctx, 'NEXT ON INDIA: THE FULL STORY', W / 2, 290, '28px InterB', GOLD, 'center', a, { spacing: '12px' });
    const z = 1.06 - .06 * eout(prog(u, .2, D)); ctx.save(); ctx.translate(W / 2, 400); ctx.scale(z, z); text(ctx, EP.next, 0, 0, '92px Playfair', CREAM, 'center', a, { glow: 'rgba(227,180,95,0.55)', blur: 36 }); ctx.restore();
    text(ctx, EP.nexthi, W / 2, 495, hiF(56), GOLD, 'center', Math.min(prog(u, .5, 1.1), out));
    const ba = Math.min(prog(u, 1.5, 2.2), out), pulse = 1 + .04 * Math.sin(u * 4); ctx.save(); ctx.globalAlpha = ba; ctx.translate(W / 2, 640); ctx.scale(pulse, pulse); ctx.fillStyle = '#b8282a'; ctx.beginPath(); ctx.roundRect(-230, -48, 460, 96, 48); ctx.fill(); ctx.restore();
    text(ctx, 'SUBSCRIBE · सब्सक्राइब', W / 2, 642, '36px InterB', '#fff', 'center', ba);
    text(ctx, 'Share with your history-buff friend', W / 2, 770, 'italic 38px PlayfairI', CREAM, 'center', ba * .9); text(ctx, 'अपने इतिहास-प्रेमी दोस्त के साथ शेयर करें', W / 2, 830, hiF(36), GOLD, 'center', ba * .9); }
}

function sting(t) { const LEAD = STL; const a = Math.min(prog(t, .2, .9), 1 - prog(t, LEAD - .6, LEAD - .05)); if (a <= 0) return;
  text(ctx, `INDIA: THE FULL STORY  ·  EPISODE ${EP.n}`, W / 2, 380, '30px InterB', GOLD, 'center', a, { spacing: '12px' });
  const z = 1.08 - .08 * eout(prog(t, .6, LEAD)); ctx.save(); ctx.translate(W / 2, 500); ctx.scale(z, z); text(ctx, EP.big, 0, 0, '88px Playfair', CREAM, 'center', Math.min(prog(t, .3, 1.1), 1 - prog(t, LEAD - .6, LEAD - .05)), { glow: 'rgba(227,180,95,0.6)', blur: 44 }); ctx.restore();
  text(ctx, EP.hi, W / 2, 650, hiF(54), GOLD, 'center', Math.min(prog(t, .7, 1.4), 1 - prog(t, LEAD - .6, LEAD - .05)), { glow: 'rgba(227,180,95,0.4)', blur: 24 });
  text(ctx, EP.title, W / 2, 580, 'italic 52px PlayfairI', CREAM, 'center', Math.min(prog(t, .5, 1.2), 1 - prog(t, LEAD - .6, LEAD - .05)));
  const rl = eout(prog(t, .8, 2)); ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = GOLD; ctx.fillRect(W / 2 - 220 * rl, 715, 440 * rl, 3); ctx.restore(); }

function segAt(t) { let s = SEG[0]; for (const x of SEG) if (t >= x.start) s = x; return s; }
function frame(t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(bg, 0, 0);
  const STA = SEG[0].start + SEG[0].speak + .45;
  if (t >= STA && t < STA + STL) sting(t - STA);
  else if (t >= SEG[0].start) { const seg = segAt(t), u = t - seg.start; drawMap(seg, u, t, mapAlpha(seg, u)); drawOverlay(seg, u);
    const pseg = seg.i > 0 ? SEG[seg.i - 1] : null;
    if (S[seg.i].im) { if (pseg && S[pseg.i].im && u < .6) drawImg(pseg, u + pseg.dur, 1); drawImg(seg, u, seg.i === 0 ? 1 : clamp(u / .6)); }
    else if (pseg && S[pseg.i].im && u < .6) drawImg(pseg, u + pseg.dur, 1 - u / .6); }
  for (const d of DUST) { const y = (d.y - t * d.v + H * 100) % H; ctx.fillStyle = `rgba(255,220,160,${d.a * .5})`; ctx.beginPath(); ctx.arc(d.x + Math.sin(t + d.y) * 10, y, d.s, 0, 7); ctx.fill(); }
  ctx.drawImage(vign, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, LB); ctx.fillRect(0, H - LB, W, LB);
  const wa = .75 * prog(t, LEAD, LEAD + 1) * (t >= STA && t < STA + STL ? 0 : 1); if (wa > 0) { text(ctx, 'INDIA: THE FULL STORY', 60, LB / 2, '20px InterB', GOLD, 'left', wa, { spacing: '6px' }); text(ctx, `EPISODE ${EP.n}  ·  ${EP.en}`, W - 60, LB / 2, '20px InterB', 'rgba(243,230,204,0.8)', 'right', wa, { spacing: '3px' }); }
  const fi = Math.min(1, t / .8, (TOTAL - t) / 1.0); if (fi < 1) { ctx.fillStyle = `rgba(0,0,0,${1 - fi})`; ctx.fillRect(0, 0, W, H); }
}

if (process.argv[2] === 'thumb') {
  const T = process.argv[3] === 'alt' ? ['BEFORE IRON,', 'COPPER', 'AHAR · MALWA · JORWE', 'ताँबे का युग'] : ['A TOWN NAMED', 'AFTER COPPER', 'THE COPPER AGE', 'ताम्र-पाषाण युग'];
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(bg, 0, 0);
  const gl = ctx.createRadialGradient(W * .72, H * .55, 50, W * .72, H * .55, 650); gl.addColorStop(0, 'rgba(255,170,80,0.35)'); gl.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.translate(W * .8, H * .53); ctx.scale(1.9, 1.9); icon(ctx, 'copper', 1, 1.3); ctx.restore();
  const g = ctx.createLinearGradient(0, 0, W * .6, 0); g.addColorStop(0, 'rgba(8,5,3,0.92)'); g.addColorStop(1, 'rgba(8,5,3,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W * .6, H);
  ctx.drawImage(vign, 0, 0);
  ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.strokeStyle = GOLD; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(70, 60, 230, 100, 50); ctx.fill(); ctx.stroke(); ctx.restore();
  text(ctx, 'EP 7', 185, 112, '64px InterB', GOLD, 'center');
  const big = (s, y, c) => { ctx.save(); ctx.font = '170px InterB'; let sz = 170; while (ctx.measureText(s).width > 1050 && sz > 90) { sz -= 6; ctx.font = sz + 'px InterB'; } ctx.restore(); text(ctx, s, 80, y, sz + 'px InterB', c, 'left', 1, { glow: 'rgba(0,0,0,0.9)', blur: 30 }); };
  big(T[0], 360, CREAM); big(T[1], 540, GOLD);
  ctx.save(); ctx.font = '52px InterB'; const pw = ctx.measureText(T[2]).width + 90; ctx.fillStyle = GOLD; ctx.beginPath(); ctx.roundRect(80, 660, pw, 100, 50); ctx.fill(); ctx.restore();
  text(ctx, T[2], 80 + 45, 712, '52px InterB', '#1a1108', 'left');
  text(ctx, T[3], 85, 860, '84px NotoDevB', CREAM, 'left', 1, { glow: 'rgba(0,0,0,0.9)', blur: 24 });
  fs.writeFileSync(D2 + (process.argv[3] === 'alt' ? 'thumb_alt.jpg' : 'thumb.jpg'), canvas.toBuffer('image/jpeg', 92)); process.exit(0);
}
const arg = process.argv[2] || 'chunk';
if (arg === 'stills') { fs.mkdirSync(D2 + 'stills', { recursive: true }); for (const p of process.argv[3].split(',')) { const [i, f] = p.split(':').map(Number); const t = i < 0 ? f : SEG[i].start + SEG[i].dur * f; frame(t); fs.writeFileSync(`${D2}stills/s${i}_${f}.jpg`, canvas.toBuffer('image/jpeg', 85)); } }
else { const k = +process.argv[3], n = +process.argv[4]; const NF = Math.ceil(TOTAL * FPS); const a = Math.floor(NF * k / n), b = Math.floor(NF * (k + 1) / n);
  fs.mkdirSync(D2 + 'parts', { recursive: true }); const tmp = `${D2}parts/p${k}.part.mp4`;
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', `${FPS}`, '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-pix_fmt', 'yuv420p', '-f', 'mp4', tmp], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = a; f < b; f++) { frame(f / FPS); if (!ff.stdin.write(Buffer.from(canvas.data()))) await new Promise(r => ff.stdin.once('drain', r)); }
  ff.stdin.end(); ff.on('close', c => { if (c === 0) fs.renameSync(tmp, `${D2}parts/p${k}.mp4`); console.log('chunk', k, c); }); }
console.error('TOTAL', TOTAL.toFixed(2));
