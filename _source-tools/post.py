import os, re, json, sys, hashlib, base64, html
sys.path.insert(0, os.path.dirname(__file__))
from catalog import ALT
from images import IDMAP, fname, all_tokens, PAGE_BANNERS, PROJECTS
from services import HOME, OFFICE_BASE, OFFICE_IMGS, COMM_IMGS, OFFICE_TEXT, COMM_TEXT
OUT = sys.argv[1]
SITEURL = 'https://harishprasun.github.io/interior-demo2/'
pages = json.load(open('/tmp/work/pages.json'))
# ---- pages.json for admin (sections + editable keys)
out = []
for path, title in pages:
    f = os.path.join(OUT, path, 'index.html')
    s = open(f).read()
    secs = re.findall(r'data-s="([^"]+)" data-label="([^"]+)"', s)
    seen = []; [seen.append({'key': k, 'label': l}) for k, l in secs if k not in [x['key'] for x in seen]]
    out.append({'id': path or 'home', 'title': title.split(' | ')[0] if path else 'Home page', 'sections': seen})
json.dump(out, open(os.path.join(OUT, 'data', 'pages.json'), 'w'), indent=0)
# ---- sitemap.xml
today = '2026-12-20'
urls = ''.join(f'<url><loc>{SITEURL}{p + "/" if p else ""}</loc><lastmod>{today}</lastmod><changefreq>monthly</changefreq><priority>{"1.0" if not p else ("0.8" if p.count("/")==0 else "0.6")}</priority></url>\n' for p, t in pages)
open(os.path.join(OUT, 'sitemap.xml'), 'w').write(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{urls}</urlset>\n')
# ---- robots.txt (search engines allowed, AI training / scraping bots blocked, admin hidden)
bots = ['GPTBot', 'ChatGPT-User', 'OAI-SearchBot', 'CCBot', 'ClaudeBot', 'Claude-Web', 'anthropic-ai', 'Google-Extended', 'PerplexityBot', 'Perplexity-User', 'Bytespider', 'Amazonbot',
        'Applebot-Extended', 'FacebookBot', 'Meta-ExternalAgent', 'Diffbot', 'ImagesiftBot', 'Omgilibot', 'cohere-ai', 'YouBot', 'Timpibot', 'DataForSeoBot', 'magpie-crawler', 'HTTrack', 'WebCopier', 'WebZIP', 'Offline Explorer', 'SiteSnagger', 'TeleportPro', 'wget', 'Scrapy']
r = '# Search engines are welcome. AI training crawlers and site copiers are not.\n' + ''.join(f'User-agent: {b}\nDisallow: /\n\n' for b in bots)
r += 'User-agent: *\nDisallow: /admin/\nDisallow: /data/\nDisallow: /media/\nAllow: /\n\nSitemap: ' + SITEURL + 'sitemap.xml\n'
open(os.path.join(OUT, 'robots.txt'), 'w').write(r)
# ---- services.json
def svc(cat, items):
    return [{'slug': i['slug'], 'name': i['name'], 'url': f'{cat}/{i["slug"]}/', 'summary': i['intro'], 'includes': i['points'], 'images': [f'assets/images/photos/{fname(t)}-card.jpg' for t in i['imgs']]} for i in items]
data = {'home-interior': svc('home-interior', HOME),
        'office-interior': svc('office-interior', [dict(slug=s, name=n, intro=OFFICE_TEXT[s][0], points=OFFICE_TEXT[s][1], imgs=OFFICE_IMGS[s]) for s, n, i in OFFICE_BASE]),
        'commercial-interior': svc('commercial-interior', [dict(slug=s, name=n, intro=COMM_TEXT[s][0], points=COMM_TEXT[s][1], imgs=COMM_IMGS[s]) for s, n, i in OFFICE_BASE])}
json.dump(data, open(os.path.join(OUT, 'data', 'services.json'), 'w'), indent=1, ensure_ascii=False)
# ---- image-manifest.json
used = {}
for cat, items in data.items():
    for it in items:
        for p in it['images']: used.setdefault(p.split('/')[-1].replace('-card.jpg', ''), []).append(f'{cat}/{it["slug"]}')
man = []
for t in all_tokens():
    n = fname(t)
    files = sorted(f for f in os.listdir(os.path.join(OUT, 'assets/images/photos')) if f.startswith(n + '-'))
    man.append({'id': t, 'alt': ALT[t], 'source': f'https://images.unsplash.com/photo-{IDMAP[t]}', 'licence': 'Unsplash Licence (free to use, attribution appreciated)', 'files': ['assets/images/photos/' + f for f in files], 'used_by_services': used.get(n, []),
                'note': 'Closest available licensed image; replace with real project photography when available.'})
json.dump(man, open(os.path.join(OUT, 'data', 'image-manifest.json'), 'w'), indent=1)
open(os.path.join(OUT, 'IMAGE-CREDITS.md'), 'w').write('# Image credits\n\nAll photographs are from Unsplash and used under the Unsplash Licence (https://unsplash.com/license). They were downloaded and stored in `assets/images/photos/` in mobile (828x1104), tablet (1280x960), desktop (1920x1080), card (800x600) and large (1400 wide) sizes.\n\nThe showreel videos in `assets/media/` were created from these photographs.\n\n| File prefix | Description | Original |\n|---|---|---|\n' + ''.join(f'| {fname(m["id"])} | {m["alt"]} | {m["source"]} |\n' for m in man))
# ---- 404.html with a hashed inline script (allowed by CSP via its sha256)
js = """(function(){var seg=location.pathname.split('/').filter(Boolean),host=location.hostname;
function go(base){var rest=location.pathname.slice(base.length).replace(/\\/(index\\.html)?$/,'');
if(/^[a-z0-9][a-z0-9-]{1,39}$/.test(rest)){location.replace(base+'index.html?c='+rest);return;}
var l=document.createElement('link');l.rel='stylesheet';l.href=base+'assets/css/styles.css';document.head.appendChild(l);
function fix(){document.querySelectorAll('[data-home]').forEach(function(a){a.href=base+a.getAttribute('data-home');});document.documentElement.classList.add('ok');}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',fix);else fix();}
if(seg.length&&/\\.github\\.io$/.test(host)){fetch('/'+seg[0]+'/assets/js/site-config.js',{method:'HEAD'}).then(function(r){go(r.ok?'/'+seg[0]+'/':'/');}).catch(function(){go('/');});}else go('/');})();"""
h = base64.b64encode(hashlib.sha256(js.encode()).digest()).decode()
csp = f"default-src 'self'; script-src 'sha256-{h}'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self'; base-uri 'none'; object-src 'none'"
page404 = f'''<!DOCTYPE html>
<html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="{csp}"><meta name="robots" content="noindex">
<title>Page not found</title><script>{js}</script></head>
<body class="has-hero"><main id="main" class="sec banner banner--plain" style="min-height:100vh"><div class="wrap"><span class="eyebrow">Error 404</span><h1>This page could not be found</h1>
<p>The page may have moved. Use the links below to continue.</p><p class="mt"><a class="btn btn--light" data-home="index.html" href="/">Go to the home page</a> <a class="btn btn--ghost" data-home="contact/index.html" href="/contact/">Contact us</a> <a class="btn btn--ghost" data-home="sitemap/index.html" href="/sitemap/">Sitemap</a></p></div></main></body></html>'''
page404 = page404.replace(' style="min-height:100vh"', '')
open(os.path.join(OUT, '404.html'), 'w').write(page404)
print('post ok', len(out))
