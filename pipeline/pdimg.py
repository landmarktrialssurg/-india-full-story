#!/usr/bin/env python3
"""Find and download public-domain / CC0 images for an episode.
Sources that work from the build workspace (tested 25 Dec 2026):
  - Wikimedia Commons via its normal web pages (search page + file page; the API is often rate-limited);
    files from upload.wikimedia.org. Only files whose page carries a Public-domain or CC0 licence are taken.
  - Cleveland Museum of Art open access API (cc0=1), Art Institute of Chicago API (is_public_domain).
  - Library of Congress (loc.gov ?fo=json, "No known restrictions"), Internet Archive (pre-1929 books).
Usage:
  python3 pdimg.py commons "<query>" [n]        -> list PD/CC0 matches: title | licence | image url | author
  python3 pdimg.py cma "<query>" [n]            -> Cleveland CC0 matches
  python3 pdimg.py aic "<query>" [n]            -> Art Institute of Chicago public-domain matches
  python3 pdimg.py article "<Wikipedia article>" [n] -> PD/CC0 images used in that article (Commons search is often 'too busy')
  python3 pdimg.py category "<Commons category>" [n] -> PD/CC0 files in a Commons category
  python3 pdimg.py get <url> <out.jpg>          -> download (with a proper User-Agent)
"""
import json, re, sys, time, urllib.parse, urllib.request, html

UA = 'IndiaFullStoryEdu/1.0 (educational history series; github.com/landmarktrialssurg/-india-full-story)'

def fetch(url, tries=3):
    for k in range(tries):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.read()
        except Exception as e:
            if k == tries - 1: raise
            time.sleep(3 + 4 * k)

PD = re.compile(r'(public domain|PD-old|PD-India|PD-US|PD-Art|PD-self|PD-scan|PD-ineligible|CC0|Creative Commons Zero|No known copyright restrictions)', re.I)

def _files_from(url):
    s = fetch(url).decode('utf8', 'ignore'); out = []
    for t in re.findall(r'href="(?:https://[a-z.]+\.org)?/wiki/(File:[^"#?]+)"', s):
        t = urllib.parse.unquote(t)
        if t not in out and re.search(r'\.(jpe?g|png|tiff?)$', t, re.I): out.append(t)
    return out

def check(titles, n=12):
    out = []
    for t in titles:
        try: p = fetch('https://commons.wikimedia.org/wiki/' + urllib.parse.quote(t.replace(' ', '_'))).decode('utf8', 'ignore')
        except Exception: continue
        lic = ' / '.join(html.unescape(x) for x in re.findall(r'class="licensetpl(?:_|&#95;)short"[^>]*>([^<]+)', p))
        if not PD.search(lic) or (re.search(r'CC[- ]BY', lic) and not re.search(r'CC0|[Pp]ublic domain', lic)): continue
        img = re.search(r'<div class="fullImageLink"[^>]*><a href="([^"]+)"', p)
        dsc = re.search(r'class="description[^"]*"[^>]*>(.*?)</div>', p, re.S)
        dsc = re.sub('<[^>]+>', '', dsc.group(1)).strip()[:100] if dsc else ''
        if img:
            u = html.unescape(img.group(1)).split('?')[0]; u = 'https:' + u if u.startswith('//') else u
            out.append((t, lic, u, dsc))
        if len(out) >= n: break
        time.sleep(.5)
    return out

def article(name, n=12, wiki='en.wikipedia.org'):
    return check(_files_from(f'https://{wiki}/wiki/' + urllib.parse.quote(name.replace(' ', '_'))), n)

def category(name, n=12):
    return check(_files_from('https://commons.wikimedia.org/wiki/Category:' + urllib.parse.quote(name.replace(' ', '_'))), n)

def commons(q, n=12):
    url = 'https://commons.wikimedia.org/w/index.php?' + urllib.parse.urlencode({'search': q, 'title': 'Special:MediaSearch', 'type': 'image'})
    s = fetch('https://commons.wikimedia.org/w/index.php?' + urllib.parse.urlencode({'search': q, 'title': 'Special:Search', 'ns6': 1, 'fulltext': 1, 'limit': 40})).decode('utf8', 'ignore')
    titles = []
    for t in re.findall(r'<a href="/wiki/(File:[^"]+)" title="File:[^"]+"', s):
        t = urllib.parse.unquote(t)
        if t not in titles and re.search(r'\.(jpe?g|png|tif?f)$', t, re.I): titles.append(t)
    out = []
    for t in titles[:n * 2]:
        try:
            p = fetch('https://commons.wikimedia.org/wiki/' + urllib.parse.quote(t)).decode('utf8', 'ignore')
        except Exception:
            continue
        lic = re.search(r'class="licensetpl_short"[^>]*>([^<]+)', p)
        lic = html.unescape(lic.group(1)) if lic else ''
        if not (PD.search(lic) or ('licensetpl_short' not in p and PD.search(p[:200000]))): continue
        if re.search(r'CC[- ]BY', lic, re.I) and not re.search('CC0', lic, re.I): continue
        img = re.search(r'<div class="fullImageLink"[^>]*><a href="([^"]+)"', p)
        auth = re.search(r'id="fileinfotpl_aut"[^>]*>.*?<td[^>]*>(.*?)</td>', p, re.S)
        auth = re.sub('<[^>]+>', '', auth.group(1)).strip()[:80] if auth else ''
        if img:
            u = img.group(1); u = 'https:' + u if u.startswith('//') else u
            out.append((t, lic, u, auth))
        if len(out) >= n: break
        time.sleep(.6)
    return out

def cma(q, n=10):
    d = json.loads(fetch('https://openaccess-api.clevelandart.org/api/artworks/?' + urllib.parse.urlencode({'q': q, 'cc0': 1, 'has_image': 1, 'limit': n})))
    return [(a['title'], 'CC0 (Cleveland Museum of Art)', (a.get('images') or {}).get('print', (a.get('images') or {}).get('web', {})).get('url'), a.get('creation_date')) for a in d['data']]

def aic(q, n=10):
    d = json.loads(fetch('https://api.artic.edu/api/v1/artworks/search?' + urllib.parse.urlencode({'q': q, 'query[term][is_public_domain]': 'true', 'fields': 'id,title,image_id,date_display', 'limit': n})))
    return [(a['title'], 'Public domain (Art Institute of Chicago)', f"https://www.artic.edu/iiif/2/{a['image_id']}/full/1686,/0/default.jpg", a['date_display']) for a in d['data'] if a.get('image_id')]

if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'get':
        u = sys.argv[2]
        m = re.match(r'https://upload\.wikimedia\.org/wikipedia/commons/([0-9a-f])/([0-9a-f]{2})/([^/?]+)$', u)
        if m:  # Wikimedia asks bots to fetch standard thumbnail widths, not originals
            w = sys.argv[4] if len(sys.argv) > 4 else '1920'
            name = m.group(3); ext = '.jpg' if re.search(r'\.(tiff?|png)$', name, re.I) and name.lower().endswith(('tif','tiff')) else ''
            u = f'https://upload.wikimedia.org/wikipedia/commons/thumb/{m.group(1)}/{m.group(2)}/{name}/{w}px-{name}{ext}'
            time.sleep(1.5)
        try: data = fetch(u)
        except Exception:
            if m: data = fetch(u.replace(f'/{w}px-', '/1280px-'))  # smaller than the original width
            else: raise
        open(sys.argv[3], 'wb').write(data); print('ok', sys.argv[3])
    else:
        n = int(sys.argv[3]) if len(sys.argv) > 3 else 10
        for r in {'commons': commons, 'cma': cma, 'aic': aic, 'article': article, 'category': category}[cmd](sys.argv[2], n):
            print(' | '.join(str(x) for x in r))
