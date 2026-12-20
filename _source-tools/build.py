#!/usr/bin/env python3
"""Static site generator for the interior design website.
Usage: python3 tools/build.py <out_dir> <image_cache_dir>
Produces plain HTML/CSS/JS that runs on GitHub Pages with no build step."""
import os, sys, json, html, shutil, re
sys.path.insert(0, os.path.dirname(__file__))
from catalog import ALT
from services import HOME, OFFICE_BASE, OFFICE_IMGS, COMM_IMGS, OFFICE_TEXT, COMM_TEXT
from images import PAGE_BANNERS, PROJECTS, PORTFOLIO_HOME, INSTA, all_tokens, banner_tokens, fname, IDMAP
from icons import svg, SOCIAL
import content as C

OUT = sys.argv[1]; CACHE = sys.argv[2]
NAME = 'Mayura Interiors'
SITEURL = 'https://harishprasun.github.io/interior-demo2/'
E = html.escape
PAGES = []  # (path, title, group)

# ---------------------------------------------------------------- data model
CATS = {
 'home-interior': dict(name='Home Interior', icon='home', banner=PAGE_BANNERS['home-interior'],
   intro='Complete interiors for apartments, villas and independent houses, from kitchens and wardrobes to pooja rooms and painting.',
   items=[dict(slug=h['slug'], name=h['name'], icon=h['icon'], imgs=h['imgs'], intro=h['intro'], points=h['points']) for h in HOME]),
 'office-interior': dict(name='Office Interior', icon='building', banner=PAGE_BANNERS['office-interior'],
   intro='Workplaces that help teams focus and collaborate, with every service from glazing and ceilings to networks and video conferencing.',
   items=[dict(slug=s, name=n, icon=i, imgs=OFFICE_IMGS[s], intro=OFFICE_TEXT[s][0], points=OFFICE_TEXT[s][1]) for s, n, i in OFFICE_BASE]),
 'commercial-interior': dict(name='Commercial Interior', icon='store', banner=PAGE_BANNERS['commercial-interior'],
   intro='Showrooms, retail, restaurants, clinics and hospitality spaces designed to attract customers and work hard every day.',
   items=[dict(slug=s, name=n, icon=i, imgs=COMM_IMGS[s], intro=COMM_TEXT[s][0], points=COMM_TEXT[s][1]) for s, n, i in OFFICE_BASE]),
}
LEGAL = C.legal()

def page_url(R, p):
    return R + ('' if p in ('', 'home') else p + '/') + 'index.html'

def pid(p):  # edit-key safe page id
    return 'home' if p in ('', 'home') else p.replace('/', ':')

def img_path(R, tok, kind):
    return f'{R}assets/images/photos/{fname(tok)}-{kind}.jpg'

def B():  # bound business name
    return f'<span data-b="name">{NAME}</span>'

# ---------------------------------------------------------------- media helpers
def picture(R, tok, key, alt=None, hero=False, cls=''):
    alt = E(alt if alt is not None else ALT[tok])
    pr = ' fetchpriority="high"' if hero else ''
    c = f' class="{cls}"' if cls else ''
    return (f'<picture{c} data-m="{key}">'
            f'<source media="(max-width: 767px)" srcset="{img_path(R,tok,"m")}" width="828" height="1104" data-bp="m">'
            f'<source media="(max-width: 1279px)" srcset="{img_path(R,tok,"t")}" width="1280" height="960" data-bp="t">'
            f'<img src="{img_path(R,tok,"d")}" width="1920" height="1080" alt="{alt}" loading="eager" decoding="{"sync" if hero else "async"}"{pr} draggable="false"></picture>')

def img(R, tok, key, alt=None, cls='', sizes='(min-width: 1024px) 33vw, (min-width: 600px) 50vw, 100vw'):
    alt = E(alt if alt is not None else ALT[tok])
    c = f' class="{cls}"' if cls else ''
    return (f'<img{c} data-m="{key}" src="{img_path(R,tok,"card")}" srcset="{img_path(R,tok,"card")} 800w, {img_path(R,tok,"full")} 1400w" '
            f'sizes="{sizes}" width="800" height="600" alt="{alt}" loading="eager" decoding="async" draggable="false">')

def tile(R, tok, key, cat='', cls='', cap=True):
    a = ALT[tok]
    capt = f'<figcaption>{E(a)}</figcaption>' if cap else ''
    dc = f' data-cat="{E(cat)}"' if cat else ''
    return (f'<figure class="tile ph {cls}"{dc}>{img(R,tok,key,sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw")}{capt}'
            f'<button type="button" data-full="{img_path(R,tok,"full")}" aria-label="View larger: {E(a)}"></button></figure>')

# ---------------------------------------------------------------- layout pieces
CSP = ("default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; "
       "img-src 'self' data: blob: https://i.ytimg.com; media-src 'self' blob:; frame-src https://www.google.com https://maps.google.com https://www.youtube-nocookie.com; "
       "connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self' https://wa.me https://formspree.io")

def head(R, p, title, desc, og_tok=None, extra_ld='', noindex=False):
    canon = SITEURL + ('' if p in ('', 'home') else p + '/')
    og = (SITEURL + f'assets/images/photos/{fname(og_tok)}-d.jpg') if og_tok else SITEURL + 'assets/images/og-image.jpg'
    robots = 'noindex, nofollow' if noindex else 'index, follow, max-image-preview:standard'
    return f'''<!DOCTYPE html>
<html lang="en-IN" class="no-js" data-page="{'home' if p in ('','home') else p}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="{CSP}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
<meta name="robots" content="{robots}">
<meta name="robots" content="noai, noimageai">
<link rel="canonical" href="{canon}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="{NAME}">
<meta property="og:title" content="{E(title)}">
<meta property="og:description" content="{E(desc)}">
<meta property="og:url" content="{canon}">
<meta property="og:image" content="{og}">
<meta property="og:locale" content="en_IN">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{E(title)}">
<meta name="twitter:description" content="{E(desc)}">
<meta name="twitter:image" content="{og}">
<meta name="theme-color" content="#14211f">
<meta name="format-detection" content="telephone=no">
<link rel="icon" href="{R}assets/images/favicon.svg" type="image/svg+xml">
<link rel="preload" href="{R}assets/fonts/source-sans-3.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="{R}assets/fonts/montserrat.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{R}assets/css/styles.css">
<link rel="stylesheet" href="{R}assets/css/responsive.css">
<noscript><link rel="stylesheet" href="{R}assets/css/noscript.css"></noscript>
<script src="{R}assets/js/site-config.js"></script>
<script src="{R}assets/js/core.js"></script>
<script id="ld-business" type="application/ld+json">{json.dumps(ld_business())}</script>
{extra_ld}
</head>'''

def ld_business():
    return {"@context": "https://schema.org", "@type": ["LocalBusiness", "ProfessionalService"], "name": NAME,
            "description": "Interior design and execution for homes, offices and commercial spaces in Tamil Nadu.",
            "url": SITEURL, "telephone": "+91 90000 00000", "image": SITEURL + "assets/images/og-image.jpg", "priceRange": "₹₹-₹₹₹",
            "address": {"@type": "PostalAddress", "addressLocality": "Chennai", "addressRegion": "Tamil Nadu", "addressCountry": "IN"},
            "areaServed": [{"@type": "City", "name": c} for c in ['Chennai', 'Coimbatore', 'Madurai', 'Tiruchirappalli', 'Salem', 'Tirunelveli', 'Vellore', 'Puducherry']]}

def ld(obj):
    return f'<script type="application/ld+json">{json.dumps(obj)}</script>'

def crumbs_ld(trail):
    return ld({"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, "item": SITEURL + ('' if p in ('', 'home') else p + '/')} for i, (n, p) in enumerate(trail)]})

def faq_ld(qs):
    return ld({"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in qs]})

LOGO = '<svg class="logo__mark" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="M20 2L38 20 20 38 2 20z"/><path d="M20 9L31 20 20 31 9 20z"/><path d="M20 2v36M2 20h36" opacity=".35"/><circle cx="20" cy="20" r="3.2" fill="currentColor"/></svg>'

def logo(R):
    return (f'<a class="logo" href="{page_url(R,"home")}" aria-label="Home">{LOGO}<span class="logo__txt">'
            f'<span class="logo__name" data-b="name">{NAME}</span><span class="logo__tag" data-b="tagline">Spaces, thoughtfully crafted</span></span></a>')

def header(R, active):
    mega = ''
    items = []
    def li_link(label, p):
        cur = ' aria-current="page"' if active == p else ''
        return f'<li class="nav__item" data-page="{p}"><a class="nav__link" href="{page_url(R,p)}"{cur}>{label}</a></li>'
    items.append(li_link('Home', 'home'))
    items.append(li_link('About', 'about'))
    for key, cat in CATS.items():
        links = ''.join(f'<li data-page="{key}/{s["slug"]}"><a href="{page_url(R, key+"/"+s["slug"])}"><span class="ico">{svg(s["icon"])}</span><span>{E(s["name"])}</span></a></li>' for s in cat['items'])
        cur = ' aria-current="page"' if active.startswith(key) else ''
        items.append(f'''<li class="nav__item" data-page="{key}"><button class="nav__link" type="button" data-menu aria-expanded="false" aria-controls="mega-{key}"{cur}>{cat["name"]}<svg class="chev" viewBox="0 0 10 10" fill="none" stroke="currentColor" aria-hidden="true"><path d="M1 3l4 4 4-4"/></svg></button>
<div class="mega" id="mega-{key}"><div class="wrap mega__in"><div class="mega__intro"><span class="eyebrow">{cat["name"]}</span><h3>{cat["name"]}</h3><p>{E(cat["intro"])}</p>
<div class="mega__img ph"><img src="{img_path(R,cat["banner"],"card")}" width="800" height="600" alt="" loading="eager" decoding="async"></div><a class="link-arrow" href="{page_url(R,key)}">View all {cat["name"].lower()}</a></div>
<ul class="mega__grid">{links}</ul></div></div></li>''')
    items.append(li_link('Projects', 'projects'))
    items.append(li_link('Gallery', 'gallery'))
    items.append(f'''<li class="nav__item nav__item--rel" data-page="contact"><button class="nav__link" type="button" data-menu aria-expanded="false" aria-controls="drop-contact">Contact<svg class="chev" viewBox="0 0 10 10" fill="none" stroke="currentColor" aria-hidden="true"><path d="M1 3l4 4 4-4"/></svg></button>
<ul class="drop" id="drop-contact"><li><a href="{page_url(R,"contact")}">Contact Us</a></li><li><a href="{page_url(R,"privacy-policy")}">Privacy Policy</a></li><li><a href="{page_url(R,"terms-and-conditions")}">Terms &amp; Conditions</a></li><li><a href="{page_url(R,"sitemap")}">Sitemap</a></li></ul></li>''')
    nav = '<nav class="nav" aria-label="Main"><ul class="nav__list">' + ''.join(items) + '</ul></nav>'
    return f'''<a class="skip" href="#main">Skip to content</a>
<header class="hdr" id="top"><div class="wrap hdr__in">{logo(R)}{nav}
<a class="icon-btn hdr__call" data-href="tel" href="#" aria-label="Call us">{svg("phone")}</a>
<a class="btn btn--brass hdr__cta" href="{page_url(R,"contact")}#book" data-e="global.hdr.cta">Book a visit</a>
<button class="burger" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="drawer"><span></span></button></div></header>
{drawer(R)}'''

def drawer(R):
    acc = ''
    for key, cat in CATS.items():
        sub = ''.join(f'<li data-page="{key}/{s["slug"]}"><a href="{page_url(R,key+"/"+s["slug"])}"><span class="ico">{svg(s["icon"])}</span>{E(s["name"])}</a></li>' for s in cat['items'])
        acc += (f'<li data-page="{key}"><button class="m-acc" type="button" aria-expanded="false" aria-controls="m-{key}">{cat["name"]}<span class="plus" aria-hidden="true"></span></button>'
                f'<ul class="m-sub" id="m-{key}" hidden><li><a href="{page_url(R,key)}"><span class="ico">{svg(cat["icon"])}</span>All {cat["name"].lower()}</a></li>{sub}</ul></li>')
    simple = lambda label, p: f'<li data-page="{p}"><a class="m-link" href="{page_url(R,p)}">{label}</a></li>'
    return f'''<div class="drawer" id="drawer" hidden aria-hidden="true"><div class="drawer__scrim" data-close></div>
<div class="drawer__panel" role="dialog" aria-modal="true" aria-label="Menu"><div class="pat pat--dia"></div>
<div class="drawer__top"><span class="logo">{LOGO}<span class="logo__txt"><span class="logo__name" data-b="name">{NAME}</span></span></span><button class="drawer__close" type="button" data-close aria-label="Close menu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
<div class="drawer__body"><ul class="m-list">{simple("Home","home")}{simple("About Us","about")}{acc}{simple("Projects","projects")}{simple("Gallery","gallery")}
<li data-page="contact"><button class="m-acc" type="button" aria-expanded="false" aria-controls="m-contact">Contact<span class="plus" aria-hidden="true"></span></button><ul class="m-sub" id="m-contact" hidden>
<li><a href="{page_url(R,"contact")}"><span class="ico">{svg("mail")}</span>Contact Us</a></li><li><a href="{page_url(R,"privacy-policy")}"><span class="ico">{svg("shield")}</span>Privacy Policy</a></li>
<li><a href="{page_url(R,"terms-and-conditions")}"><span class="ico">{svg("check")}</span>Terms &amp; Conditions</a></li><li><a href="{page_url(R,"sitemap")}"><span class="ico">{svg("plan")}</span>Sitemap</a></li></ul></li></ul></div>
<div class="drawer__foot"><a class="btn btn--light" data-href="tel" href="#">{svg("phone")}Call</a><a class="btn btn--wa" data-href="wa" href="#">{svg("whatsapp")}WhatsApp</a></div></div></div>'''

def footer(R):
    col = lambda key: ''.join(f'<li data-page="{key}/{s["slug"]}"><a href="{page_url(R,key+"/"+s["slug"])}">{E(s["name"])}</a></li>' for s in CATS[key]['items'][:7])
    soc = ''.join(f'<a data-href="{k}" data-optional href="#" aria-label="{k.title()}">{svg(k)}</a>' for k in ('facebook', 'instagram', 'youtube', 'pinterest', 'linkedin'))
    return f'''<footer class="ftr" data-s="global.footer" data-label="Footer"><div class="pat pat--lines"></div><div class="wrap">
<div class="ftr__grid"><div>{logo(R)}<p data-e="global.footer.about">Interior design and turnkey execution for homes, offices and commercial spaces across Tamil Nadu.</p>
<div class="social">{soc}</div></div>
<div><h4>Home Interior</h4><ul>{col("home-interior")}<li><a href="{page_url(R,"home-interior")}">View all</a></li></ul></div>
<div><h4>Explore</h4><ul><li data-page="about"><a href="{page_url(R,"about")}">About Us</a></li><li data-page="office-interior"><a href="{page_url(R,"office-interior")}">Office Interior</a></li><li data-page="commercial-interior"><a href="{page_url(R,"commercial-interior")}">Commercial Interior</a></li>
<li data-page="projects"><a href="{page_url(R,"projects")}">Projects</a></li><li data-page="portfolio"><a href="{page_url(R,"portfolio")}">Portfolio</a></li><li data-page="gallery"><a href="{page_url(R,"gallery")}">Gallery</a></li><li data-page="process"><a href="{page_url(R,"process")}">Our Process</a></li>
<li data-page="pricing"><a href="{page_url(R,"pricing")}">Pricing</a></li><li data-page="testimonials"><a href="{page_url(R,"testimonials")}">Testimonials</a></li><li data-page="faq"><a href="{page_url(R,"faq")}">FAQ</a></li></ul></div>
<div><h4>Reach us</h4><ul class="info">
<li><span class="ico">{svg("pin")}</span><div><strong>Studio</strong><a data-href="map" href="#" target="_blank" rel="noopener"><span data-b="fulladdress"></span></a></div></li>
<li><span class="ico">{svg("phone")}</span><div><strong>Call</strong><a data-href="tel" href="#"><span data-b="phone">+91 90000 00000</span></a></div></li>
<li><span class="ico">{svg("mail")}</span><div><strong>Email</strong><a data-href="mail" href="#"><span data-b="email">hello@example.com</span></a></div></li>
<li><span class="ico">{svg("clock")}</span><div><strong>Hours</strong><span data-b="hours">Mon to Sat, 9:30 AM to 7:00 PM</span></div></li></ul></div></div>
<div class="ftr__bottom"><span>&copy; <span data-b="year">2026</span> <span data-b="name">{NAME}</span>. All rights reserved.</span>
<nav class="ftr__legal" aria-label="Legal"><a href="{page_url(R,"privacy-policy")}">Privacy</a><a href="{page_url(R,"terms-and-conditions")}">Terms</a><a href="{page_url(R,"cookie-policy")}">Cookies</a><a href="{page_url(R,"disclaimer")}">Disclaimer</a><a href="{page_url(R,"refund-and-return-policy")}">Refunds</a><a href="{page_url(R,"sitemap")}">Sitemap</a><a href="{R}admin/index.html" data-no-carry rel="nofollow">Owner login</a></nav></div></div></footer>
<nav class="abar" aria-label="Quick contact"><a class="is-wa" data-href="wa" href="#">{svg("whatsapp")}WhatsApp</a><a data-href="tel" href="#">{svg("phone")}Call</a><a class="is-book" href="{page_url(R,"contact")}#book">{svg("calendar")}Book visit</a></nav>
<div class="fab"><a class="is-wa" data-href="wa" href="#" aria-label="Chat on WhatsApp">{svg("whatsapp")}<span>Chat on WhatsApp</span></a><a class="is-call" data-href="tel" href="#" aria-label="Call us">{svg("phone")}<span>Call us</span></a></div>
<script src="{R}assets/js/navigation.js" defer></script>
<script src="{R}assets/js/gallery.js" defer></script>
<script src="{R}assets/js/main.js" defer></script>
</body></html>'''

def page(R, p, title, desc, body, og_tok=None, extra_ld='', hero=False, active=None):
    path = p if p not in ('', 'home') else ''
    PAGES.append((path, title))
    cls = ' class="has-hero"' if hero else ''
    doc = head(R, p, title, desc, og_tok, extra_ld) + f'\n<body{cls}>\n' + header(R, active or p) + f'\n<main id="main">\n{body}\n</main>\n' + footer(R)
    d = os.path.join(OUT, path)
    os.makedirs(d, exist_ok=True)
    with open(os.path.join(d, 'index.html'), 'w') as f:
        f.write(doc)

def banner(R, p, h1, sub, tok, trail):
    k = pid(p)
    cr = ''.join(f'<li><a href="{page_url(R,pp)}">{E(n)}</a></li>' for n, pp in trail[:-1]) + f'<li aria-current="page">{E(trail[-1][0])}</li>'
    pic = picture(R, tok, f'{k}.banner.img', hero=True) if tok else ''
    cls = '' if tok else ' banner--plain'
    pat = '' if tok else '<div class="pat"></div>'
    return (f'<section class="banner{cls}" data-s="{k}.banner" data-label="Page banner">{pic}{pat}<div class="wrap"><nav aria-label="Breadcrumb"><ol class="crumbs">{cr}</ol></nav>'
            f'<h1 data-e="{k}.banner.title" data-split>{E(h1)}</h1><p data-e="{k}.banner.sub">{E(sub)}</p></div></section>')

def cta(R, k):
    return f'''<section class="sec cta" data-s="{k}.cta" data-label="Call to action"><div class="pat pat--arcs"></div><div class="wrap">
<span class="eyebrow eyebrow--light">Let's begin</span>
<h2 data-e="{k}.cta.title" data-split>Tell us about your space. We will take it from there.</h2>
<p class="lead" data-e="{k}.cta.text">Share a few details on WhatsApp and we will call you back to plan a visit.</p>
<div class="cta__btns"><a class="btn btn--light" data-href="wa" href="#">{svg("whatsapp")}WhatsApp us</a><a class="btn btn--ghost" data-href="tel" href="#">{svg("phone")}Call now</a></div></div></section>'''

def faq_block(k, qs, title='Questions, answered', eyebrow='FAQ'):
    items = ''.join(f'<details><summary data-e="{k}.faq.q{i}">{E(q)}</summary><p data-e="{k}.faq.a{i}">{E(a)}</p></details>' for i, (q, a) in enumerate(qs))
    return f'''<section class="sec" data-s="{k}.faq" data-label="FAQ"><div class="wrap split split--top"><div class="sec-head"><span class="eyebrow">{eyebrow}</span>
<h2 class="line-draw" data-e="{k}.faq.title">{title}</h2><p data-e="{k}.faq.text">Still unsure about something? Message us and we will answer personally.</p><a class="link-arrow" data-href="wa" href="#">Ask on WhatsApp</a></div>
<div class="faq">{items}</div></div></section>'''

def options():
    out = ''
    for key, cat in CATS.items():
        out += f'<optgroup label="{cat["name"]}">' + ''.join(f'<option>{E(s["name"])}</option>' for s in cat['items']) + '</optgroup>'
    return out

def contact_block(R, k, heading='Plan your space with us'):
    return f'''<section class="sec" id="book" data-s="{k}.contact" data-label="Contact and booking"><div class="wrap contact">
<div><div class="sec-head"><span class="eyebrow">Book a consultation</span><h2 class="line-draw" data-e="{k}.contact.title">{heading}</h2>
<p data-e="{k}.contact.text">Fill in a few details. Your enquiry opens in WhatsApp so it reaches us instantly.</p></div>
<form class="form" data-wa-form novalidate><div class="field"><label for="f-name-{k}">Your name</label><input id="f-name-{k}" name="name" autocomplete="name" required maxlength="80"><span class="err" aria-live="polite"></span></div>
<div class="field"><label for="f-phone-{k}">Phone number</label><input id="f-phone-{k}" name="phone" type="tel" inputmode="tel" autocomplete="tel" required maxlength="18"><span class="err" aria-live="polite"></span></div>
<div class="field"><label for="f-svc-{k}">Service</label><select id="f-svc-{k}" name="service" required><option value="">Choose a service</option>{options()}</select><span class="err" aria-live="polite"></span></div>
<div class="field"><label for="f-date-{k}">Preferred site-visit date</label><input id="f-date-{k}" name="date" type="date"></div>
<div class="field"><label for="f-loc-{k}">Project location</label><input id="f-loc-{k}" name="location" autocomplete="address-level2" maxlength="80"></div>
<div class="field"><label for="f-msg-{k}">Message</label><textarea id="f-msg-{k}" name="message" maxlength="800"></textarea></div>
<button class="btn btn--wa" type="submit">{svg("whatsapp")}Send on WhatsApp</button><p class="form__note form__status" role="status">This form opens WhatsApp with your details. Nothing is stored on this website.</p></form></div>
<div class="stack"><ul class="info">
<li><span class="ico">{svg("phone")}</span><div><strong>Call</strong><a data-href="tel" href="#"><span data-b="phone">+91 90000 00000</span></a></div></li>
<li><span class="ico">{svg("whatsapp")}</span><div><strong>WhatsApp</strong><a data-href="wa" href="#">Chat with us</a></div></li>
<li><span class="ico">{svg("mail")}</span><div><strong>Email</strong><a data-href="mail" href="#"><span data-b="email">hello@example.com</span></a></div></li>
<li><span class="ico">{svg("pin")}</span><div><strong>Studio</strong><a data-href="map" href="#"><span data-b="fulladdress"></span></a></div></li></ul>
<div class="map"><iframe data-map title="Map showing our studio location" loading="eager" referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q=Chennai%2C%20Tamil%20Nadu&amp;z=14&amp;output=embed"></iframe></div></div></div></section>'''

def map_band(k):
    return f'''<section class="sec--tight" data-s="{k}.map" data-label="Map"><div class="wrap"><div class="map map--wide"><iframe data-map title="Map showing our studio location" loading="eager" referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q=Chennai%2C%20Tamil%20Nadu&amp;z=14&amp;output=embed"></iframe></div></div></section>'''

def process_block(k, ink=True):
    steps = ''.join(f'<li class="step rv"><h3 data-e="{k}.process.t{i}">{t}</h3><p data-e="{k}.process.d{i}">{d}</p></li>' for i, (t, d, ic) in enumerate(C.PROCESS))
    cls = 'sec sec--ink' if ink else 'sec'
    return f'''<section class="{cls}" data-s="{k}.process" data-label="Process"><div class="pat pat--dia"></div><div class="wrap"><div class="sec-head"><span class="eyebrow">How we work</span>
<h2 data-e="{k}.process.title" data-split>Five calm steps from idea to handover</h2></div><ol class="steps">{steps}</ol></div></section>'''

def why_block(k):
    items = ''.join(f'<div class="why__item rv">{svg(ic)}<h3 data-e="{k}.why.t{i}">{t}</h3><p data-e="{k}.why.d{i}">{d}</p></div>' for i, (t, d, ic) in enumerate(C.WHY))
    return f'''<section class="sec" data-s="{k}.why" data-label="Why choose us"><div class="wrap"><div class="sec-head center"><span class="eyebrow">Why clients choose us</span>
<h2 data-e="{k}.why.title" data-split>Clarity at every stage</h2></div><div class="why">{items}</div></div></section>'''

def testimonials_block(k):
    cards = ''
    for i, (n, w, q) in enumerate(C.TESTIMONIALS):
        cards += (f'<article class="tst__card"><span class="tag">Sample, replace with a real review</span><p class="tst__q" data-e="{k}.tst.q{i}">{E(q)}</p>'
                  f'<div class="tst__who"><span class="avatar" aria-hidden="true">{n[0]}</span><div><strong data-e="{k}.tst.n{i}">{n}</strong><span data-e="{k}.tst.w{i}">{w}</span></div></div></article>')
    return f'''<section class="sec sec--mist" data-s="{k}.testimonials" data-label="Testimonials"><div class="wrap"><div class="sec-head"><span class="eyebrow">Client stories</span>
<h2 data-e="{k}.tst.title" data-split>Words from the homes we shaped</h2><p data-e="{k}.tst.text">Real names, photos and video reviews can be added from the admin dashboard.</p></div>
<div class="tst" tabindex="0" aria-label="Testimonials, scroll sideways">{cards}</div></div></section>'''

def pricing_block(R, k):
    cards = ''
    for i, (n, amt, unit, sub, pts, pop) in enumerate(C.PLANS):
        flag = '<span class="plan__flag">Popular</span>' if pop else ''
        li = ''.join(f'<li data-e="{k}.price.p{i}.{j}">{E(p)}</li>' for j, p in enumerate(pts))
        cls = 'plan plan--pop' if pop else 'plan'
        btn = 'btn btn--brass' if pop else 'btn'
        cards += (f'<article class="{cls} rv">{flag}<h3 data-e="{k}.price.n{i}">{n}</h3><p class="muted" data-e="{k}.price.s{i}">{E(sub)}</p>'
                  f'<p class="plan__price"><small>Starting from </small><span data-e="{k}.price.a{i}">₹{amt} {unit}</span></p><ul>{li}</ul>'
                  f'<a class="{btn}" href="{page_url(R,"contact")}#book">Get a quote</a></article>')
    return f'''<section class="sec" data-s="{k}.pricing" data-label="Pricing"><div class="wrap"><div class="sec-head center"><span class="eyebrow">Packages</span>
<h2 data-e="{k}.price.title" data-split>Choose a starting point</h2><p data-e="{k}.price.text">Every home is different. These indicative starting prices help you plan, and your final quote is itemised after a site visit.</p></div>
<div class="price">{cards}</div><p class="note center" data-e="{k}.price.note">Indicative prices for planning only. Prices are set by the business and can be edited in the admin dashboard.</p></div></section>'''

# ---------------------------------------------------------------- pages
def build_home():
    R = ''; k = 'home'
    hero = f'''<section class="hero" data-s="home.hero" data-label="Hero"><div class="hero__media ph">{picture(R, PAGE_BANNERS["home"], "home.hero.img", "Open living room flowing into a garden terrace", hero=True)}</div>
<div class="hero__shade"></div><div class="hero__frame" aria-hidden="true"></div>
<div class="wrap hero__body"><span class="eyebrow" data-e="home.hero.eyebrow">Interiors &middot; Tamil Nadu</span>
<h1 data-split><span data-e="home.hero.title">Interiors that feel like</span> <em class="acc" data-e="home.hero.accent">home</em></h1>
<div class="hero__row"><a class="btn btn--brass" href="{page_url(R,"portfolio")}" data-e="home.hero.cta" data-el="home.hero.cta">View our work</a>
<a class="scroll-cue" href="#trust"><i></i>Scroll</a></div></div></section>'''
    nH, nO, nC = len(CATS['home-interior']['items']), len(CATS['office-interior']['items']), len(CATS['commercial-interior']['items'])
    trust = f'''<section class="trust" id="trust" data-s="home.trust" data-label="Trust strip"><div class="trust__row" data-stats>
<div class="trust__item"><span class="trust__num" data-count="{nH}">{nH}</span><span class="trust__lbl">Home interior services</span></div>
<div class="trust__item"><span class="trust__num" data-count="{nO}">{nO}</span><span class="trust__lbl">Office solutions</span></div>
<div class="trust__item"><span class="trust__num" data-count="{nC}">{nC}</span><span class="trust__lbl">Commercial solutions</span></div>
<div class="trust__item"><span class="trust__num">3D</span><span class="trust__lbl">Views before we build</span></div></div></section>'''
    cats = ''
    for i, (key, cat) in enumerate(CATS.items()):
        cats += (f'<a class="cat rv" href="{page_url(R,key)}" data-page="{key}">{img(R, cat["banner"], f"home.cats.img{i}", sizes="(min-width: 1024px) 40vw, 100vw")}<span class="cat__line"></span>'
                 f'<div class="cat__body"><span class="cat__num">0{i+1}</span><h3>{cat["name"]}</h3><p>{len(cat["items"])} services</p></div></a>')
    intro = f'''<section class="sec" data-s="home.intro" data-label="Introduction"><div class="mandala mandala--r" aria-hidden="true"></div><div class="wrap">
<div class="split"><div class="frame-img ph rv">{img(R,"A89","home.intro.img",sizes="(min-width: 768px) 50vw, 100vw")}<div class="badge-dia" aria-hidden="true"><span>Design + Build</span></div></div>
<div><span class="eyebrow">The studio</span><h2 data-e="home.intro.title" data-split>Designed around the way you live</h2>
<p class="lead" data-e="home.intro.lead">{NAME} plans, designs and builds interiors for homes, offices and commercial spaces.</p>
<p class="muted" data-e="home.intro.text">From the first sketch to the final clean-up, one team takes care of layouts, materials, carpentry, lighting and finishing, so you see one plan and one timeline.</p>
<a class="link-arrow" href="{page_url(R,"about")}" data-page="about">About the studio</a></div></div>
<div class="cats mt-xl">{cats}</div></div></section>'''
    # portfolio preview
    tabs = '<button class="tab" type="button" data-filter="all" aria-pressed="true">All</button>' + ''.join(f'<button class="tab" type="button" data-filter="{E(c)}" aria-pressed="false">{E(c)}</button>' for c in PORTFOLIO_HOME)
    tiles = ''
    n = 0
    for c, toks in PORTFOLIO_HOME.items():
        for t in toks:
            tiles += tile(R, t, f'home.portfolio.img{n}', cat=c); n += 1
    port = f'''<section class="sec sec--mist" data-s="home.portfolio" data-label="Portfolio preview"><div class="wrap"><div class="sec-head"><span class="eyebrow">Selected work</span>
<h2 data-e="home.portfolio.title" data-split>A closer look at our craft</h2><p data-e="home.portfolio.text">A curated selection. Tap any image to view it larger.</p></div>
<div class="tabs" role="toolbar" aria-label="Filter portfolio" data-filter-group="pf-grid">{tabs}</div>
<div class="grid" id="pf-grid" data-lb>{tiles}</div><p class="mt"><a class="btn" href="{page_url(R,"portfolio")}" data-page="portfolio">See the full portfolio</a></p></div></section>'''
    reel = f'''<section class="sec sec--ink" data-s="home.reel" data-label="Showreel"><div class="pat pat--arcs"></div><div class="wrap"><div class="sec-head center"><span class="eyebrow">Signature showreel</span>
<h2 data-e="home.reel.title" data-split>Spaces in motion</h2></div>
<div class="reel ph"><video data-m="home.reel.video" data-autoplay muted loop playsinline preload="metadata" width="1280" height="720" aria-label="Showreel of interior spaces"
 data-src-m="assets/media/showreel-mobile.mp4" data-src-d="assets/media/showreel-desktop.mp4" data-poster-m="assets/media/showreel-mobile.jpg" data-poster-d="assets/media/showreel-desktop.jpg" poster="assets/media/showreel-desktop.jpg"></video>
<button class="reel__btn" type="button" aria-label="Pause showreel"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5h3v14H7zM14 5h3v14h-3z"/></svg></button><span class="reel__cap">Showreel</span></div></div></section>'''
    projs = ''.join(f'''<a class="card rv" href="{page_url(R,"projects/"+p["slug"])}" data-page="projects"><div class="card__img ph">{img(R,p["imgs"][0],f"home.projects.img{i}")}</div>
<div class="card__body"><span class="card__meta">{E(p["kind"])}</span><h3>{E(p["name"])}</h3><p>{E(p["blurb"])}</p></div></a>''' for i, p in enumerate(PROJECTS[:3]))
    featured = f'''<section class="sec" data-s="home.projects" data-label="Featured projects"><div class="wrap"><div class="sec-head"><span class="eyebrow">Featured portfolios</span>
<h2 data-e="home.projects.title" data-split>Concepts we love to build</h2></div><div class="cards">{projs}</div>
<p class="mt"><a class="link-arrow" href="{page_url(R,"projects")}" data-page="projects">All projects</a></p></div></section>'''
    areas = f'''<section class="sec sec--ink" data-s="home.areas" data-label="Service areas"><div class="mandala mandala--l" aria-hidden="true"></div><div class="wrap split">
<div><span class="eyebrow">Where we work</span><h2 data-e="home.areas.title" data-split>Serving homes and businesses across Tamil Nadu</h2>
<p class="muted" data-e="home.areas.text">Our studio is based in <span data-b="city">Chennai</span>. We take up projects in these locations and nearby areas.</p></div>
<ul class="areas" data-areas><li>Chennai</li><li>Coimbatore</li><li>Madurai</li></ul></div></section>'''
    insta = ''.join(tile(R, t, f'home.insta.img{i}', cap=False) for i, t in enumerate(INSTA))
    instab = f'''<section class="sec--tight" data-s="home.insta" data-label="Instagram gallery"><div class="wrap"><div class="sec-head center"><span class="eyebrow">Moments from our studio</span>
<h2 data-e="home.insta.title" data-split>Follow our everyday work</h2><a class="link-arrow" data-href="instagram" data-optional href="#">Follow on Instagram</a></div>
<div class="insta" data-lb>{insta}</div></div></section>'''
    marquee = '<section class="sec--tight of-hidden" aria-hidden="true"><div class="marquee"><span>Modular kitchens</span><span>Pooja rooms</span><span>Wardrobes</span><span>Living rooms</span><span>Offices</span><span>Showrooms</span><span>Modular kitchens</span><span>Pooja rooms</span><span>Wardrobes</span><span>Living rooms</span><span>Offices</span><span>Showrooms</span></div></section>'
    body = (hero + trust + intro + port + reel + featured + marquee + process_block(k) + why_block(k) + areas + testimonials_block(k) + pricing_block(R, k)
            + faq_block(k, C.FAQ_HOME) + instab + contact_block(R, k) + map_band(k) + cta(R, k))
    page(R, 'home', f'{NAME} | Interior Designers in Chennai, Tamil Nadu', 'Interior design and turnkey execution for homes, offices and commercial spaces in Tamil Nadu. Modular kitchens, wardrobes, pooja rooms and more.',
         body, PAGE_BANNERS['home'], faq_ld(C.FAQ_HOME), hero=True)

def build_about():
    R = '../'; p = 'about'; k = pid(p)
    vals = [('Listen first', 'Every project starts with how you live, work and celebrate.', 'chat'), ('Design with honesty', 'Clear options, clear costs and no hidden surprises.', 'shield'),
            ('Build with care', 'Supervised sites, quality materials and tidy workmanship.', 'ruler'), ('Stay with you', 'Support after handover for adjustments and care.', 'handshake')]
    v = ''.join(f'<div class="why__item rv">{svg(ic)}<h3 data-e="{k}.vals.t{i}">{t}</h3><p data-e="{k}.vals.d{i}">{d}</p></div>' for i, (t, d, ic) in enumerate(vals))
    body = banner(R, p, 'About the studio', 'A design and build studio for homes, workplaces and commercial spaces.', PAGE_BANNERS['about'], [('Home', 'home'), ('About Us', p)]) + f'''
<section class="sec" data-s="{k}.story" data-label="Story"><div class="wrap split"><div class="frame-img ph rv">{img(R,"A16",f"{k}.story.img")}</div>
<div><span class="eyebrow">Our story</span><h2 data-e="{k}.story.title" data-split>Good design should be easy to live with</h2>
<p class="lead" data-e="{k}.story.lead">{B()} brings designers, site engineers and craftspeople under one roof.</p>
<p data-e="{k}.story.p1">We design homes, offices and commercial interiors with a simple belief: a space should look beautiful on day one and still work well years later. That means planning storage before choosing colours, and choosing materials that suit Indian weather and daily life.</p>
<p data-e="{k}.story.p2">Replace this paragraph with your own story: when you started, the kind of projects you enjoy and what clients can expect when they work with you.</p></div></div></section>
<section class="sec sec--mist" data-s="{k}.values" data-label="Values"><div class="wrap"><div class="sec-head center"><span class="eyebrow">What guides us</span><h2 data-e="{k}.values.title" data-split>Four promises we keep</h2></div><div class="why">{v}</div></div></section>
{process_block(k)}{cta(R,k)}'''
    page(R, p, f'About Us | {NAME}', f'Learn about {NAME}, an interior design and execution studio for homes, offices and commercial spaces in Tamil Nadu.', body, PAGE_BANNERS['about'],
         crumbs_ld([('Home', 'home'), ('About Us', p)]))

def build_hub(key):
    R = '../'; p = key; k = pid(p); cat = CATS[key]
    cards = ''.join(f'''<a class="svc__card rv" href="{page_url(R,key+"/"+s["slug"])}" data-page="{key}/{s["slug"]}"><span class="ph"><img src="{img_path(R,s["imgs"][0],"card")}" width="800" height="600" alt="{E(ALT[s["imgs"][0]])}" loading="eager" decoding="async" data-m="{k}.list.img{i}"></span>
<div><h3>{E(s["name"])}</h3><p>{E(s["intro"])}</p></div></a>''' for i, s in enumerate(cat['items']))
    body = banner(R, p, cat['name'], cat['intro'], cat['banner'], [('Home', 'home'), (cat['name'], p)]) + f'''
<section class="sec" data-s="{k}.list" data-label="Services"><div class="wrap"><div class="sec-head"><span class="eyebrow">{len(cat["items"])} services</span><h2 data-e="{k}.list.title" data-split>Everything your {cat["name"].split()[0].lower()} space needs</h2>
<p data-e="{k}.list.text">Choose a service to see ideas, what is included and how we work.</p></div><div class="svc">{cards}</div></div></section>
{why_block(k)}{cta(R,k)}'''
    page(R, p, f'{cat["name"]} Services in Tamil Nadu | {NAME}', f'{cat["name"]} services by {NAME}: ' + ', '.join(s['name'] for s in cat['items'][:6]) + ' and more.', body, cat['banner'],
         crumbs_ld([('Home', 'home'), (cat['name'], p)]))

def svc_faq(cat, s):
    n = s['name'].lower()
    where = {'home-interior': 'home', 'office-interior': 'office', 'commercial-interior': 'commercial space'}[cat]
    return [(f'How long does {n} take?', f'Timelines depend on size and scope. After a site visit we share a written schedule for your {where}, and most {n} work is completed in a few weeks once designs are approved.'),
            (f'Can I see the design before work starts?', 'Yes. We share layouts and 3D views where relevant, and work starts only after you approve the design and quotation.'),
            (f'What does {n} cost?', 'Cost depends on measurements, materials and finishes. We provide an itemised quotation after understanding your requirement.')]

def build_service(key, i, s):
    R = '../../'; p = f'{key}/{s["slug"]}'; k = pid(p); cat = CATS[key]
    feats = ''.join(f'<li class="rv"><span class="ico">{svg("check")}</span><span data-e="{k}.feat.{j}">{E(pt)}</span></li>' for j, pt in enumerate(s['points']))
    gal = ''.join(tile(R, t, f'{k}.gallery.img{j}') for j, t in enumerate(s['imgs']))
    related = [x for x in cat['items'] if x['slug'] != s['slug']]
    rel = ''.join(f'<a href="{page_url(R,key+"/"+x["slug"])}" data-page="{key}/{x["slug"]}">{E(x["name"])}</a>' for x in related)
    other = [kk for kk in CATS if kk != key]
    qs = svc_faq(key, s)
    side = s['imgs'][1] if len(s['imgs']) > 1 else s['imgs'][0]
    body = banner(R, p, s['name'], s['intro'].split('. ')[0] + '.', s['imgs'][0], [('Home', 'home'), (cat['name'], key), (s['name'], p)]) + f'''
<section class="sec" data-s="{k}.intro" data-label="Introduction"><div class="wrap split"><div><span class="eyebrow">{cat["name"]}</span>
<h2 data-e="{k}.intro.title" data-split>{E(s["name"])} by <span data-b="name">{NAME}</span></h2><p class="lead" data-e="{k}.intro.text">{E(s["intro"])}</p>
<ul class="feat">{feats}</ul><p class="mt"><a class="btn btn--wa" data-href="wa" href="#">{svg("whatsapp")}Discuss on WhatsApp</a></p></div>
<div class="frame-img ph rv">{img(R, side, f"{k}.intro.img", sizes="(min-width: 768px) 50vw, 100vw")}</div></div></section>
<section class="sec sec--mist" data-s="{k}.gallery" data-label="Gallery"><div class="wrap"><div class="sec-head"><span class="eyebrow">Ideas and inspiration</span><h2 data-e="{k}.gallery.title" data-split>{E(s["name"])} ideas</h2>
<p data-e="{k}.gallery.text">Representative images to help you explore styles. Tap to enlarge.</p></div><div class="grid grid--3" data-lb>{gal}</div></div></section>
{process_block(k)}
{faq_block(k, qs)}
<section class="sec--tight" data-s="{k}.related" data-label="Related services"><div class="wrap"><span class="eyebrow">Related services</span><div class="chips">{rel}</div>
<p class="mt muted">Also explore <a href="{page_url(R,other[0])}" data-page="{other[0]}">{CATS[other[0]]["name"]}</a> and <a href="{page_url(R,other[1])}" data-page="{other[1]}">{CATS[other[1]]["name"]}</a>.</p></div></section>
{cta(R,k)}'''
    city = 'Chennai'
    page(R, p, f'{s["name"]} | {cat["name"]} in {city} | {NAME}', (s['intro'][:150].rsplit(' ', 1)[0] + '.'), body, s['imgs'][0],
         crumbs_ld([('Home', 'home'), (cat['name'], key), (s['name'], p)]) + faq_ld(qs), active=key)

def build_projects():
    R = '../'; p = 'projects'; k = pid(p)
    cards = ''.join(f'''<a class="card rv" href="{page_url(R,"projects/"+pr["slug"])}"><div class="card__img ph">{img(R,pr["imgs"][0],f"{k}.list.img{i}")}</div>
<div class="card__body"><span class="card__meta">{E(pr["kind"])} &middot; {E(pr["style"])}</span><h3>{E(pr["name"])}</h3><p>{E(pr["blurb"])}</p></div></a>''' for i, pr in enumerate(PROJECTS))
    body = banner(R, p, 'Projects', 'Concept showcases that show how we think about space, light and material.', PAGE_BANNERS['projects'], [('Home', 'home'), ('Projects', p)]) + f'''
<section class="sec" data-s="{k}.list" data-label="Projects"><div class="wrap"><div class="sec-head"><span class="eyebrow">Concept showcases</span><h2 data-e="{k}.list.title" data-split>Homes, offices and commercial spaces</h2>
<p data-e="{k}.list.text">These showcases use representative photography. Replace them with your completed projects from the admin dashboard.</p></div><div class="cards">{cards}</div></div></section>{cta(R,k)}'''
    page(R, p, f'Projects | {NAME}', f'Explore interior design project showcases by {NAME}: apartments, villas, offices, retail and hospitality.', body, PAGE_BANNERS['projects'], crumbs_ld([('Home', 'home'), ('Projects', p)]))
    for pr in PROJECTS:
        R2 = '../../'; p2 = f'projects/{pr["slug"]}'; k2 = pid(p2)
        gal = ''.join(tile(R2, t, f'{k2}.gallery.img{j}') for j, t in enumerate(pr['imgs']))
        others = ''.join(f'<a href="{page_url(R2,"projects/"+o["slug"])}">{E(o["name"])}</a>' for o in PROJECTS if o is not pr)
        body = banner(R2, p2, pr['name'], pr['blurb'], pr['imgs'][0], [('Home', 'home'), ('Projects', 'projects'), (pr['name'], p2)]) + f'''
<section class="sec" data-s="{k2}.facts" data-label="Project facts"><div class="wrap split"><div><span class="eyebrow">Concept showcase</span><h2 data-e="{k2}.facts.title" data-split>The brief</h2>
<p class="lead" data-e="{k2}.facts.text">{E(pr["blurb"])} Replace this text with the real brief, challenges and outcome of your project.</p>
<ul class="feat"><li><span class="ico">{svg("home")}</span><span data-e="{k2}.facts.type">Type: {E(pr["kind"])}</span></li><li><span class="ico">{svg("palette")}</span><span data-e="{k2}.facts.style">Style: {E(pr["style"])}</span></li>
<li><span class="ico">{svg("pin")}</span><span data-e="{k2}.facts.loc">Location: add the project city</span></li><li><span class="ico">{svg("calendar")}</span><span data-e="{k2}.facts.time">Timeline: add the project duration</span></li></ul></div>
<div class="frame-img ph rv">{img(R2,pr["imgs"][1],f"{k2}.facts.img")}</div></div></section>
<section class="sec sec--mist" data-s="{k2}.gallery" data-label="Gallery"><div class="wrap"><div class="sec-head"><h2 data-e="{k2}.gallery.title" data-split>Inside the project</h2></div><div class="grid grid--3" data-lb>{gal}</div></div></section>
<section class="sec--tight" data-s="{k2}.more" data-label="More projects"><div class="wrap"><span class="eyebrow">More projects</span><div class="chips">{others}</div></div></section>{cta(R2,k2)}'''
        page(R2, p2, f'{pr["name"]} | Projects | {NAME}', f'{pr["name"]}: {pr["blurb"]}', body, pr['imgs'][0],
             crumbs_ld([('Home', 'home'), ('Projects', 'projects'), (pr['name'], p2)]), active='projects')

def gallery_sets():
    sets = {'Home': [], 'Office': [], 'Commercial': [], 'Kitchens': [], 'Bedrooms': [], 'Bathrooms': [], 'Living': [], 'Pooja': [], 'Wardrobes': []}
    for s in CATS['home-interior']['items']:
        for t in s['imgs']: sets['Home'].append(t)
    for s in CATS['office-interior']['items']: sets['Office'] += s['imgs'][:2]
    for s in CATS['commercial-interior']['items']: sets['Commercial'] += s['imgs'][:2]
    hm = {h['slug']: h['imgs'] for h in HOME}
    sets['Kitchens'] = hm['modular-kitchen-design']; sets['Bedrooms'] = hm['bed-room-interior']; sets['Bathrooms'] = hm['bathroom-interior']
    sets['Living'] = hm['living-room-interior'] + ['A13', 'A17', 'A55', 'A70', 'A88', 'A90', 'A95', 'A127', 'A128']; sets['Pooja'] = hm['pooja-room-design']; sets['Wardrobes'] = hm['wardrobes-and-loft']
    for kk in sets:
        seen = []; [seen.append(t) for t in sets[kk] if t not in seen]; sets[kk] = seen
    return sets

def build_gallery():
    R = '../'; p = 'gallery'; k = pid(p)
    sets = gallery_sets()
    order = ['Home', 'Office', 'Commercial']
    tabs = '<button class="tab" type="button" data-filter="all" aria-pressed="true">All</button>' + ''.join(f'<button class="tab" type="button" data-filter="{c}" aria-pressed="false">{c}</button>' for c in order)
    tiles = ''; n = 0; used = set()
    for c in order:
        for t in sets[c]:
            if t in used: continue
            used.add(t); tiles += tile(R, t, f'{k}.grid.img{n}', cat=c); n += 1
    body = banner(R, p, 'Gallery', 'Browse ideas for homes, workplaces and commercial spaces.', PAGE_BANNERS['gallery'], [('Home', 'home'), ('Gallery', p)]) + f'''
<section class="sec" data-s="{k}.grid" data-label="Gallery"><div class="wrap"><div class="tabs" role="toolbar" aria-label="Filter gallery" data-filter-group="g-grid">{tabs}</div>
<div class="grid" id="g-grid" data-lb>{tiles}</div><p class="note">Images are representative and used under the Unsplash licence. See image credits in the project files.</p></div></section>{cta(R,k)}'''
    page(R, p, f'Interior Design Gallery | {NAME}', 'An interior design gallery of living rooms, kitchens, bedrooms, offices, retail and hospitality spaces.', body, PAGE_BANNERS['gallery'], crumbs_ld([('Home', 'home'), ('Gallery', p)]))

def build_portfolio():
    R = '../'; p = 'portfolio'; k = pid(p)
    sets = gallery_sets()
    order = ['Kitchens', 'Pooja', 'Wardrobes', 'Living', 'Bedrooms', 'Bathrooms', 'Office', 'Commercial']
    tabs = '<button class="tab" type="button" data-filter="all" aria-pressed="true">All</button>' + ''.join(f'<button class="tab" type="button" data-filter="{c}" aria-pressed="false">{c}</button>' for c in order)
    tiles = ''; n = 0
    for c in order:
        for t in sets[c][:8]:
            tiles += tile(R, t, f'{k}.grid.img{n}', cat=c); n += 1
    body = banner(R, p, 'Portfolio', 'Our full portfolio, organised by space.', PAGE_BANNERS['portfolio'], [('Home', 'home'), ('Portfolio', p)]) + f'''
<section class="sec" data-s="{k}.grid" data-label="Portfolio"><div class="wrap"><div class="tabs" role="toolbar" aria-label="Filter portfolio" data-filter-group="p-grid">{tabs}</div>
<div class="grid" id="p-grid" data-lb>{tiles}</div></div></section>{cta(R,k)}'''
    page(R, p, f'Portfolio | Kitchens, Pooja Rooms, Wardrobes and More | {NAME}', 'Interior design portfolio: modular kitchens, pooja rooms, wardrobes, living rooms, bedrooms, bathrooms, offices and commercial spaces.', body, PAGE_BANNERS['portfolio'], crumbs_ld([('Home', 'home'), ('Portfolio', p)]))

def build_simple(p, title, desc, h1, sub, tok, body_html, extra_ld=''):
    R = '../'; k = pid(p)
    body = banner(R, p, h1, sub, tok, [('Home', 'home'), (h1, p)]) + body_html(R, k)
    page(R, p, title, desc, body, tok, crumbs_ld([('Home', 'home'), (h1, p)]) + extra_ld)

def build_misc():
    build_simple('process', f'Our Interior Design Process | {NAME}', 'How our interior design process works: consultation, 3D design, quotation, execution and handover.', 'Our process', 'A clear path from first conversation to handover.', PAGE_BANNERS['process'],
        lambda R, k: process_block(k, ink=False) + f'''<section class="sec sec--mist" data-s="{k}.detail" data-label="Details"><div class="wrap split"><div class="frame-img ph rv">{img(R,"A67",f"{k}.detail.img")}</div><div><span class="eyebrow">What to expect</span>
<h2 data-e="{k}.detail.title" data-split>No surprises, just progress</h2><ul class="feat"><li><span class="ico">{svg("calendar")}</span><span data-e="{k}.detail.a">Written timeline shared before work starts</span></li><li><span class="ico">{svg("image")}</span><span data-e="{k}.detail.b">Regular photo updates from site</span></li>
<li><span class="ico">{svg("rupee")}</span><span data-e="{k}.detail.c">Milestone-based payments</span></li><li><span class="ico">{svg("shield")}</span><span data-e="{k}.detail.d">Quality checks at every stage</span></li></ul></div></div></section>''' + why_block(k) + cta(R, k))
    build_simple('testimonials', f'Client Testimonials | {NAME}', f'Client testimonials for {NAME}. Add verified reviews and video testimonials from the admin dashboard.', 'Testimonials', 'Stories from clients, in their own words.', PAGE_BANNERS['testimonials'],
        lambda R, k: testimonials_block(k) + f'''<section class="sec" data-s="{k}.how" data-label="Share a review"><div class="wrap center"><div class="sec-head center"><span class="eyebrow">Worked with us?</span><h2 data-e="{k}.how.title">We would love to hear from you</h2>
<p data-e="{k}.how.text">Send us a short note or video on WhatsApp and, with your permission, we will add it here.</p><a class="btn btn--wa" data-href="wa" href="#">{svg("whatsapp")}Share your review</a></div></div></section>''' + cta(R, k))
    allfaq = C.FAQ_HOME + C.FAQ_MORE
    build_simple('faq', f'Interior Design FAQ | {NAME}', 'Answers to common questions about interior design projects: cost, timelines, materials, Vastu, warranty and payments.', 'Frequently asked questions', 'Straight answers about interior projects.', PAGE_BANNERS['faq'],
        lambda R, k: faq_block(k, allfaq, 'Everything you wanted to ask') + cta(R, k), faq_ld(allfaq))
    build_simple('pricing', f'Interior Design Packages and Pricing | {NAME}', 'Indicative interior design package prices with inclusions. Get an itemised quote after a site visit.', 'Pricing', 'Indicative starting points to plan your budget.', PAGE_BANNERS['pricing'],
        lambda R, k: pricing_block(R, k) + faq_block(k, C.FAQ_HOME[:4]) + cta(R, k), faq_ld(C.FAQ_HOME[:4]))
    build_simple('contact', f'Contact Us | {NAME}', f'Contact {NAME} for interior design consultations. Call, WhatsApp, email or visit our studio.', 'Contact us', 'Call, WhatsApp or send an enquiry. We usually reply the same day.', PAGE_BANNERS['contact'],
        lambda R, k: contact_block(R, k, 'Book a consultation') + map_band(k))
    # services overview
    def svc_over(R, k):
        out = ''
        for key, cat in CATS.items():
            ch = ''.join(f'<a href="{page_url(R,key+"/"+s["slug"])}" data-page="{key}/{s["slug"]}">{E(s["name"])}</a>' for s in cat['items'])
            out += f'<section class="sec--tight" data-s="{k}.{key}" data-label="{cat["name"]}" data-page="{key}"><div class="wrap"><span class="eyebrow">{cat["name"]}</span><h2><a href="{page_url(R,key)}">{cat["name"]}</a></h2><p class="muted">{E(cat["intro"])}</p><div class="chips">{ch}</div></div></section>'
        return out + cta(R, k)
    build_simple('services', f'All Interior Services | {NAME}', 'All interior design services for homes, offices and commercial spaces.', 'All services', 'Every service we offer, in one place.', PAGE_BANNERS['services'], svc_over)

def build_legal():
    for slug, (h1, sub, secs) in LEGAL.items():
        R = '../'; k = pid(slug)
        toc = ''.join(f'<li><a href="#s{i}">{E(t)}</a></li>' for i, (t, _) in enumerate(secs))
        body = ''.join(f'<h2 id="s{i}">{E(t)}</h2>{h.replace("{B}", B())}' for i, (t, h) in enumerate(secs))
        html_ = banner(R, slug, h1, sub, None, [('Home', 'home'), (h1, slug)]) + f'''<section class="sec" data-s="{k}.body" data-label="Content"><div class="wrap"><div class="prose">
<p class="muted">Last updated: <span>20 December 2026</span>. This is a general template; please have it reviewed for your business.</p><nav class="toc" aria-label="On this page"><ol>{toc}</ol></nav>{body}</div></div></section>'''
        page(R, slug, f'{h1} | {NAME}', f'{h1} of {NAME}. {sub}', html_, None, crumbs_ld([('Home', 'home'), (h1, slug)]))

def build_sitemap_page():
    R = '../'; p = 'sitemap'
    groups = {'Main pages': [], 'Home Interior': [], 'Office Interior': [], 'Commercial Interior': [], 'Projects': [], 'Legal': []}
    for path, title in PAGES:
        t = title.split(' | ')[0]
        if path.startswith('home-interior/'): groups['Home Interior'].append((path, t))
        elif path.startswith('office-interior/'): groups['Office Interior'].append((path, t))
        elif path.startswith('commercial-interior/'): groups['Commercial Interior'].append((path, t))
        elif path.startswith('projects/'): groups['Projects'].append((path, t))
        elif path in LEGAL: groups['Legal'].append((path, t))
        else: groups['Main pages'].append((path, t))
    groups['Legal'].append(('sitemap', 'Sitemap'))
    cols = ''.join(f'<div><h2 class="h-sm">{g}</h2><ul>' + ''.join(f'<li data-page="{pp or "home"}"><a href="{page_url(R, pp or "home")}">{E(t)}</a></li>' for pp, t in items) + '</ul></div>' for g, items in groups.items())
    body = banner(R, p, 'Sitemap', 'Every page on this website.', None, [('Home', 'home'), ('Sitemap', p)]) + f'<section class="sec" data-s="sitemap.list" data-label="Sitemap"><div class="wrap sitemap-cols">{cols}</div></section>'
    page(R, p, f'Sitemap | {NAME}', f'Sitemap of the {NAME} website with links to every page.', body, None, crumbs_ld([('Home', 'home'), ('Sitemap', p)]))

# ---------------------------------------------------------------- run
if __name__ == '__main__':
    if os.path.isdir(os.path.join(OUT, 'assets', 'images', 'photos')):
        pass
    os.makedirs(os.path.join(OUT, 'assets', 'images', 'photos'), exist_ok=True)
    for f in os.listdir(CACHE):
        dst = os.path.join(OUT, 'assets', 'images', 'photos', f)
        if not os.path.exists(dst): shutil.copy2(os.path.join(CACHE, f), dst)
    build_home(); build_about()
    for key in CATS:
        build_hub(key)
        for i, s in enumerate(CATS[key]['items']): build_service(key, i, s)
    build_projects(); build_gallery(); build_portfolio(); build_misc(); build_legal(); build_sitemap_page()
    json.dump(PAGES, open('/tmp/work/pages.json', 'w'), indent=1)
    print('pages', len(PAGES))
