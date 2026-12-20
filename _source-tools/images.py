import json, re, os, sys, subprocess, concurrent.futures as cf
sys.path.insert(0, os.path.dirname(__file__))
from catalog import ALT
from services import HOME, OFFICE_IMGS, COMM_IMGS

IDMAP = json.load(open(os.path.join(os.path.dirname(__file__), 'idmap.json')))

# Extra images used by non-service pages
PAGE_BANNERS = {
 'home': 'A104', 'about': 'A67', 'home-interior': 'A111', 'office-interior': 'C34', 'commercial-interior': 'C7',
 'projects': 'A98', 'gallery': 'A125', 'portfolio': 'A102', 'process': 'A16', 'testimonials': 'A70',
 'faq': 'A129', 'pricing': 'A57', 'contact': 'A137', 'services': 'A115',
}
PROJECTS = [
 dict(slug='teak-and-terrazzo-residence', name='Teak and Terrazzo Residence', kind='3 BHK Apartment', style='Warm contemporary',
      imgs=['A115','A102','A119','A112','A117','A78'], blurb='A calm family apartment built around teak joinery, terrazzo-look floors and soft daylight.'),
 dict(slug='courtyard-villa', name='Courtyard Villa', kind='Independent Villa', style='Tropical modern',
      imgs=['A108','A96','A104','A99','A109','A140'], blurb='An open villa plan that pulls the garden and pool into every living space.'),
 dict(slug='mandir-and-marble-home', name='Mandir and Marble Home', kind='4 BHK Duplex', style='Indo-modern',
      imgs=['B2','B10','B5','B4','B24','B32'], blurb='A duplex that pairs a white marble pooja room with rich textures and warm lighting.'),
 dict(slug='studio-workplace', name='Studio Workplace', kind='Office, 6,000 sq ft', style='Industrial calm',
      imgs=['A29','C13','A10','C29','B14','C34'], blurb='An open studio office with glass cabins, acoustic ceilings and a flexible boardroom.'),
 dict(slug='boutique-and-cafe', name='Boutique and Cafe', kind='Retail and F&B', style='Earthy luxe',
      imgs=['C18','C17','A37','C14','A24','C33'], blurb='A boutique and cafe pairing where timber slat walls lead shoppers to a sunny cafe corner.'),
 dict(slug='hotel-lobby-refresh', name='Hotel Lobby Refresh', kind='Hospitality', style='Classic contemporary',
      imgs=['C22','C21','C7','C16','C25','A76'], blurb='A lobby refresh with layered ceilings, marble reception and a softer lounge.'),
]
PORTFOLIO_HOME = {  # homepage curated preview
 'Modular Kitchen': ['A4','A102','B4','B6'],
 'Pooja Shelves': ['B10','B11','B19','B15'],
 'Wardrobe': ['B3','A61','A79','B5'],
}
INSTA = ['A36','B8','A56','A120','B11','A131','A135','A92','A100']

def all_tokens():
    s = set()
    for h in HOME: s.update(h['imgs'])
    for v in OFFICE_IMGS.values(): s.update(v)
    for v in COMM_IMGS.values(): s.update(v)
    s.update(PAGE_BANNERS.values())
    for p in PROJECTS: s.update(p['imgs'])
    for v in PORTFOLIO_HOME.values(): s.update(v)
    s.update(INSTA)
    # gallery extra
    s.update(['A13','A17','A55','A70','A73','A83','A84','A88','A90','A95','A105','A111','A113','A122','A124','A126','A127','A128','A129','A133','A134','A137','A138','A143','A86','A97','A98','A103','A116','C9','C12','C39','A93','A57','A16','A67'])
    return sorted(s)

def banner_tokens():
    s = set(PAGE_BANNERS.values())
    for h in HOME: s.add(h['imgs'][0])
    for v in OFFICE_IMGS.values(): s.add(v[0])
    for v in COMM_IMGS.values(): s.add(v[0])
    for p in PROJECTS: s.add(p['imgs'][0])
    return sorted(s)

def fname(tok):
    words = re.sub(r'[^a-z0-9 ]', '', ALT[tok].lower()).split()
    stop = {'a','an','the','with','and','in','of','on','for','from','by','at','to','beside','above'}
    w = [x for x in words if x not in stop][:5]
    return '-'.join(w) + '-' + tok.lower()

SIZES = {'card': 'w=800&h=600&fit=crop&crop=entropy&q=68', 'full': 'w=1600&q=70&fit=max',
         'm': 'w=828&h=1104&fit=crop&crop=entropy&q=66', 't': 'w=1280&h=960&fit=crop&crop=entropy&q=66',
         'd': 'w=1920&h=1080&fit=crop&crop=entropy&q=66'}

def download(out):
    os.makedirs(out, exist_ok=True)
    jobs = []
    for t in all_tokens():
        for k in ('card', 'full'): jobs.append((t, k))
    for t in banner_tokens():
        for k in ('m', 't', 'd'): jobs.append((t, k))
    def go(j):
        t, k = j
        path = os.path.join(out, f'{fname(t)}-{k}.jpg')
        if os.path.exists(path) and os.path.getsize(path) > 5000: return None
        url = f'https://images.unsplash.com/photo-{IDMAP[t]}?{SIZES[k]}&fm=jpg&auto=format'
        r = subprocess.run(['curl', '-s', '-f', '-o', path, url])
        return None if r.returncode == 0 else (t, k)
    with cf.ThreadPoolExecutor(16) as ex:
        errs = [e for e in ex.map(go, jobs) if e]
    print('jobs', len(jobs), 'errors', errs)

if __name__ == '__main__':
    download(sys.argv[1])
