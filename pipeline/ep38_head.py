import json, os, re
D='/home/claude/ep38/'; os.makedirs(D, exist_ok=True)
def st(k,kh,items): return "{map:.12, ov:{t:'stages', noline:true, k:'%s', kh:'%s', items:%s}}"%(k,kh,json.dumps(items,ensure_ascii=False))
def fact(b,s,h): return "{map:.12, ov:{t:'fact', big:'%s', small:'%s', hi:'%s'}}"%(b,s,h)
def big(a,b,h): return "{map:.12, ov:{t:'bigq', lines:['%s','%s'], hi:'%s'}}"%(a,b,h)
def mp(ll,z,marks,s,h,lab=None): return "{map:1, cam:cam([%s],%s), marks:%s,%s ov:{t:'kicker', s:'%s', hi:'%s'}}"%(ll,z,json.dumps(marks),(' labels:%s,'%json.dumps(lab)) if lab else '',s,h)
CR={
'hathi':'Hathigumpha inscription of Kharavela, Udayagiri hill, Odisha · CC0 · Wikimedia Commons',
'hathi2':'Hathigumpha inscription: 17 lines of Prakrit in Brahmi · CC0 · Wikimedia Commons',
'manchapuri':'Manchapuri cave relief: worship of the Kalinga Jina · Public domain (pre-1923 photo) · Wikimedia Commons',
'jayavijaya':'Jaya-Vijaya cave relief, Udayagiri: tree worship · Public domain (pre-1923 photo) · Wikimedia Commons',
'ananta':'Ananta Gumpha relief, Khandagiri · Public domain (pre-1923 photo) · Wikimedia Commons',
'coin':'Coin of the Mahameghavahana dynasty with Brahmi legend · CC0 · Wikimedia Commons',
'council':'Modern artwork: Kharavela at a Jain council, Udayagiri · CC0 · Wikimedia Commons',
'prinsep':'Brahmi consonants as read by James Prinsep, JASB, March 1838 · Public domain · Wikimedia Commons',
'raniplan':'Plans of both storeys of Rani Gumpha, Udayagiri · Public domain · Wikimedia Commons',
}
def im(k,en,hi,**x):
    if not os.path.exists(D+'img/'+k+'.jpg'): return big(en.split(':')[0][:26], '', hi)
    d={'k':k,'en':en,'hi':hi,'cr':CR[k]}; d.update(x)
    return "{map:0, im:%s}"%json.dumps(d,ensure_ascii=False)
