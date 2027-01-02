"""Ep44 Kaz-style clip specs. python3 ep44_kaz.py <episode dir> -> writes kaz_<id>.json with each clip's duration from segments.json."""
import json, sys, os
D = sys.argv[1]
seg = {s['i']: s for s in json.load(open(os.path.join(D, 'segments.json')))}
kaz = {int(k): v for k, v in json.load(open(os.path.join(D, 'kaz.json'))).items()}
HDR = 'EPISODE 44  ·  THE HUNS AND THE FALL OF THE GUPTAS'
SPECS = {
 'flat1': dict(type='flat', center=[70, 33],
   pills=[['Central Asia', 'मध्य एशिया', [64, 42], '#c8643a', 1.6, -250, -80], ['Khyber Pass', 'ख़ैबर दर्रा', [71.1, 34.1], '#8a5a2b', 3.0, -260, 60], ['India', 'भारत', [79, 23], '#b8862f', 4.4, 200, 0]],
   arc=[[64, 41], [76, 27]], arcT=2.2, tag=['The Hunas', 'हूण', 5.2],
   caps=[['The Hunas', 'हूण', .3], ['Central Asian tribes, via the Khyber Pass', 'मध्य एशिया की जनजातियाँ, ख़ैबर दर्रे से', 2.6]]),
 'route1': dict(type='route', years=[380, 460], card=['THE ALCHONS MOVE SOUTH', 'KHINGILA TAKES GANDHARA'],
   stops=[{'n': 'Bactria (Balkh)', 'h': 'बल्ख', 'll': [66.9, 36.76]}, {'n': 'Kabul', 'h': 'काबुल', 'll': [69.17, 34.53], 'side': -1}, {'n': 'Gandhara', 'h': 'गांधार', 'll': [71.58, 34.01]}],
   regions=[['HINDU KUSH', 'हिंदुकुश', [68.2, 35.6]], ['PUNJAB', 'पंजाब', [74.2, 31.0]]], zoom=150,
   dest=['Gandhara · c. 460 CE', 'गांधार · लगभग 460 ईसवी', 'PESHAWAR VALLEY, PAKISTAN']),
 'route2': dict(type='route', years=[496, 510], card=["TORAMANA'S ADVANCE", 'TORAMANA REACHES ERAN'],
   stops=[{'n': 'Gandhara', 'h': 'गांधार', 'll': [71.58, 34.01]}, {'n': 'Sakala (Sialkot)', 'h': 'शाकल (सियालकोट)', 'll': [74.53, 32.49], 'side': 1}, {'n': 'Eran', 'h': 'एरण', 'll': [78.22, 24.09]}],
   regions=[['PUNJAB', 'पंजाब', [74.6, 30.6]], ['MALWA', 'मालवा', [76.2, 23.3]], ['GUJARAT', 'गुजरात', [71.8, 22.6]]],
   dest=['Eran · Sagar, M.P.', 'एरण · सागर, मध्य प्रदेश', "TORAMANA'S BOAR INSCRIPTION"]),
 'route3': dict(type='route', years=[520, 528], card=["MIHIRAKULA'S LAST WAR", 'DEFEATED AT SONDANI'],
   stops=[{'n': 'Sakala (Sialkot)', 'h': 'शाकल (सियालकोट)', 'll': [74.53, 32.49]}, {'n': 'Gwalior', 'h': 'ग्वालियर', 'll': [78.17, 26.23], 'side': 1}, {'n': 'Sondani (Mandsaur)', 'h': 'सोंडानी (मंदसौर)', 'll': [75.07, 24.07], 'side': -1}],
   regions=[['MALWA', 'मालवा', [76.6, 23.0]], ['PUNJAB', 'पंजाब', [74.6, 30.6]]],
   dest=['Sondani · Mandsaur, M.P.', 'सोंडानी · मंदसौर, मध्य प्रदेश', "YASHODHARMAN'S VICTORY PILLARS · 528 CE"]),
 'cards1': dict(type='cards', bg='#150c05', big='AFTER SKANDAGUPTA', h='स्कंदगुप्त के बाद',
   rows=[['c. 467', 'Purugupta', 'पुरुगुप्त'], ['c. 473', 'Kumaragupta II', 'कुमारगुप्त द्वितीय'], ['c. 476–495', 'Budhagupta', 'बुधगुप्त']]),
 'cards2': dict(type='cards', bg='#2a1808', big='c. {Y} CE', y0=495, y1=550, t='Vishnugupta, the last of the main line', h='विष्णुगुप्त, मुख्य वंश के अंतिम राजा', chip='The Gupta empire fades'),
 'cards3': dict(type='cards', bg='#0f0804', big='WHY THE GUPTAS FELL', h='गुप्तों का पतन क्यों हुआ?',
   chips=[['Huna wars', 'हूण युद्ध'], ['Weak successors', 'कमज़ोर उत्तराधिकारी'], ['Feudatories break away', 'सामंत अलग हुए']]),
 'flat2': dict(type='flat', center=[80, 26], R=360, asia=False,
   pills=[['Thanesar · Pushyabhutis', 'थानेसर · पुष्यभूति', [76.82, 29.97], '#8a5a2b', 1.8, -300, -70], ['Kannauj · Maukharis', 'कन्नौज · मौखरि', [79.92, 27.05], '#c8643a', 3.2, 330, -40], ['Magadha · Later Guptas', 'मगध · उत्तर गुप्त', [85.4, 25.0], '#b8862f', 4.6, 280, 90]],
   tag=['After the Guptas', 'गुप्तों के बाद', 5.6],
   caps=[['New powers in the Ganga valley', 'गंगा घाटी में नई शक्तियाँ', .4]]),
}
for i, k in kaz.items():
    span = {'route2': 2}.get(k, 1); s = dict(SPECS[k]); s['dur'] = round(sum(seg[i + j]['dur'] for j in range(span)), 3); s['header'] = HDR; s['start'] = seg[i]['start']
    json.dump(s, open(os.path.join(D, f'kaz_{k}.json'), 'w'), ensure_ascii=False)
    print(k, i, s['start'], s['dur'])
