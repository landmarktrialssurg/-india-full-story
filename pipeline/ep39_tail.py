DROPL=set(json.loads(os.environ.get('DROPL','[]')))
L=[x for i,x in enumerate(L) if i not in DROPL]
json.dump([x[0] for x in L], open(D+'script.json','w'), ensure_ascii=False, indent=0)
json.dump([x[1] for x in L], open(D+'script_hi.json','w'), ensure_ascii=False, indent=0)
REP={'Sangam':'Sung-um','Tamilakam':'Tamil-akam','Cheras':'Chay-ras','Chera':'Chay-ra','Cholas':'Cho-las','Chola':'Cho-la','Pandyas':'Paand-yas','Pandya':'Paand-ya',
 'Ettuthogai':'Ettu-tho-gai','Pattuppattu':'Pattup-paattu','Tolkappiyam':'Thol-kaap-piyam','Tolkappiyar':'Thol-kaap-piyar','Akam':'Ah-kam','akam':'ah-kam','Puram':'Puh-ram','puram':'puh-ram','Pukal':'Puh-kal',
 'tinais':'thi-nais','Kurinji':'Ku-rin-ji','Mullai':'Mul-lai','Marutam':'Maru-tham','Neytal':'Ney-thal','Palai':'Paa-lai','Korravai':'Kor-ra-vai','Mayon':'Maa-yon','Murugan':'Muru-gan',
 'Satiyaputras':'Sati-ya-putras','Keralaputras':'Kerala-putras','Megasthenes':'Meg-as-thenees','Kharavela':'Khaa-ra-vela','Hathigumpha':'Haa-thee-goom-pha','Kalinga':'Ka-ling-a',
 'Vanji':'Van-ji','Kodungallur':'Ko-dun-gal-loor','Karur':'Ka-roor','Muziris':'Mu-zi-ris','Pugalur':'Pu-ga-loor','Senguttuvan':'Sen-gut-tu-van','Gajabahu':'Gaja-baahu',
 'Uraiyur':'U-rai-yoor','Tiruchirappalli':'Tiru-chi-rap-palli','Puhar':'Pu-haar','Kaveripattinam':'Kaa-veri-pat-tinam','Kaveri':'Kaa-veri','Karikala':'Kari-kaala','Venni':'Ven-ni','Kallanai':'Kal-la-nai','Thanjavur':'Than-ja-voor',
 'Madurai':'Ma-dhu-rai','Vaigai':'Vai-gai','Korkai':'Kor-kai','Nedunjeliyan':'Ne-dun-je-li-yan','Talaiyalanganam':'Thalai-yaa-lan-gaa-nam','Maduraikkanchi':'Ma-dhu-raik-kaan-chi','Mangudi':'Maan-gu-di','Maruthanar':'Maru-tha-naar','velir':'vay-lir',
 'Arikamedu':'Ari-ka-medu','Puducherry':'Pu-du-cherry','Kodumanal':'Ko-du-manal','Arretine':'Arre-tine','Kalabhras':'Ka-lab-hras','Silappatikaram':'Si-lap-pa-thi-kaaram','Ilango':'I-lan-go','Adigal':'Adi-gal','Manimekalai':'Mani-may-ka-lai','Sittalai':'Sit-ta-lai','Sattanar':'Saat-ta-naar',
 'Kanyakumari':'Kanya-kumari','Satavahanas':'Saata-vaahanas','Deccan':'Deck-an','Periplus':'Peri-plus','Erythraean':'Ery-three-an','Girnar':'Gir-naar','Ashoka':'Ashoka','Richthofen':'Rikht-hofen','Kushanas':'Ku-shaa-nas','Begram':'Beg-raam','Myos Hormos':'Mee-os Hor-mos','Periplus':'Peri-plus','Erythraean':'Ery-three-an','Barbaricum':'Bar-bari-kum','Barygaza':'Bary-gaa-za','Bharuch':'Bha-rooch','Periyar':'Peri-yaar','Pattanam':'Pat-ta-nam','Yavanas':'Ya-va-nas','Yavana':'Ya-va-na','Arikamedu':'Ari-ka-medu','Poduke':'Po-doo-kay','Arretine':'Arre-tine','Begley':'Beg-lee','Vimala':'Vi-ma-la','sesterces':'ses-ter-sees','Strabo':'Stray-bo','Pliny':'Plinny','Taxila':'Tak-shi-la','Mathura':'Ma-thu-ra'}
def sp(s):
    for a in sorted(REP,key=len,reverse=True): s=re.sub(r'\b'+re.escape(a)+r'\b',REP[a],s)
    return s
json.dump([sp(x[0]) for x in L], open(D+'speak_en.json','w'), ensure_ascii=False, indent=0)
open(D+'S.js','w').write("const S = {\n" + "\n".join(f"  {i}: {x[2]}," for i,x in enumerate(L)) + "\n};\n")
print(len(L), sum(len(x[0].split()) for x in L), [i for i,x in enumerate(L) if "t:'quiz'" in x[2]], [i for i,x in enumerate(L) if 'im:' in x[2]])
