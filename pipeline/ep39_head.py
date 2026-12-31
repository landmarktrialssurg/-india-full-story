import json, os, re
D='/home/claude/ep39/'; os.makedirs(D, exist_ok=True)
def st(k,kh,items): return "{map:.12, ov:{t:'stages', noline:true, k:'%s', kh:'%s', items:%s}}"%(k,kh,json.dumps(items,ensure_ascii=False))
def fact(b,s,h): return "{map:.12, ov:{t:'fact', big:'%s', small:'%s', hi:'%s'}}"%(b,s,h)
def big(a,b,h): return "{map:.12, ov:{t:'bigq', lines:['%s','%s'], hi:'%s'}}"%(a,b,h)
def mp(ll,z,marks,s,h,lab=None): return "{map:1, cam:cam([%s],%s), marks:%s,%s ov:{t:'kicker', s:'%s', hi:'%s'}}"%(ll,z,json.dumps(marks),(' labels:%s,'%json.dumps(lab)) if lab else '',s,h)
CR={
'tabula':'Muziris on the Tabula Peutingeriana, medieval copy of a Roman road map · Public domain · Wikimedia Commons',
'ortelius':'Map for the Periplus of the Erythraean Sea, Abraham Ortelius, 16th c. · Public domain · Wikimedia Commons',
'arikamedu':'Arikamedu, near Puducherry · CC0 · Wikimedia Commons',
'begram':'Begram ivory, 1st c. CE, Musée Guimet · Public domain · Wikimedia Commons',
'coffret':'Ivory casket panel from the Begram hoard, 1st c. CE · Public domain · Wikimedia Commons',
'hackin':'Joseph Hackin studying a Begram ivory, photo by Ria Hackin, 1930s · Public domain · Wikimedia Commons',
'pepper':'Piper nigrum (black pepper), Köhler\'s Medizinal-Pflanzen, 1887 · Public domain · Wikimedia Commons',
'tiberius':'Gold aureus of Emperor Tiberius, 14–37 CE · Public domain · Art Institute of Chicago',
'claudius':'Gold aureus of Emperor Claudius, 47–48 CE · CC0 · Cleveland Museum of Art',
}
def im(k,en,hi,**x):
    if not os.path.exists(D+'img/'+k+'.jpg'): return big(en.split(':')[0][:26], '', hi)
    d={'k':k,'en':en,'hi':hi,'cr':CR[k]}; d.update(x)
    return "{map:0, im:%s}"%json.dumps(d,ensure_ascii=False)

