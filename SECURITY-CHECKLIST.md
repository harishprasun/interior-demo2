# Security checklist and test results

Tested on 20 December 2026 with headless Chrome against a local server. "Pass" means the automated test in brackets was run and behaved as expected.

## Architecture (reduces the attack surface)
- [x] No server code, no database, no PHP, no SQL. SQL injection and server-side attacks are not possible because there is nothing to inject into.
- [x] All content that can change (customer sheet, published JSON, admin drafts) is treated as untrusted and validated key by key before use.
- [x] Text is always written with `textContent`, never `innerHTML`. [Pass: `<img onerror>` and `<script>` in business name and headings render as plain text, no dialog fires]
- [x] Links are allow-listed: only `https://`, `http://`, `tel:`, `mailto:`, `#` and relative paths. [Pass: `javascript:` links are dropped; a link containing `" onmouseover=` is rejected]
- [x] Media paths are allow-listed to `media/` and `assets/` files with image or video extensions, or local drafts. [Pass: `javascript:`, external URLs and `../../` paths ignored]
- [x] Colours must be hex values; fonts must be from the configured list. [Pass: `red;background:url(javascript:...)` ignored]
- [x] Prototype pollution blocked (`__proto__`, `constructor`, `prototype` keys skipped). [Pass]
- [x] The demo menu can only be set from the owner's sheet, not from customer content. [Pass: injected `menu` ignored]

## Browser-enforced protections
- [x] Content-Security-Policy on every page: scripts only from the site itself, no inline scripts, no inline styles, no `eval`, no plugins, `base-uri 'self'`, forms only to the site, WhatsApp or Formspree. [Pass: injected inline script does not run]
- [x] The 404 page has one inline script allowed only by its exact SHA-256 hash.
- [x] Third-party frames limited to Google Maps and YouTube (privacy-enhanced). Network requests from public pages are limited to the site itself; the admin may also call `api.github.com`.
- [x] `referrer` policy set; external links use `rel="noopener noreferrer"`.
- [x] Frame protection: when the site is embedded by another origin it locks its content (meta tags cannot set `frame-ancestors`, so this is done in script).

## URL manipulation and poisoning
- [x] Customer ID in the URL must match `^[a-z0-9][a-z0-9-]{1,39}$`. [Pass: `<script>`, `../../etc`, `DEMO;drop` rejected]
- [x] `?edit=1` and `?preview=1` do nothing without a signed-in admin session for that customer. [Pass: editor script not loaded for visitors]
- [x] Hash fragments and query strings are never written into the page.
- [x] Pretty customer URLs in `404.html` are validated with the same pattern before redirecting.

## Tampering in Chrome developer tools
- [x] Changes made in DevTools only affect that visitor's own screen; nothing is saved anywhere and nobody else sees them.
- [x] A visitor who writes a fake draft into localStorage cannot make it appear, even to themselves, without an admin session. [Pass]
- [x] Even an admin's draft is sanitised before display, so a poisoned draft cannot run script.
- [x] Changing the live site requires a GitHub token with write access to the repository. The site files contain no tokens or secrets.

## Admin and publishing
- [x] Passwords are never stored in plain text: PBKDF2-SHA256, 120,000 iterations, salted per customer. [Pass: wrong password rejected]
- [x] Constant-time hash comparison; 5 failed attempts lock the login for 5 minutes on that browser.
- [x] Admin sessions expire after 4 hours; "Sign out" clears the session and any remembered token.
- [x] GitHub token is entered at publish time, kept only in memory or (optionally) for the current tab, sent only to `api.github.com`.
- [x] Uploads checked for type (JPG, PNG, WebP, MP4), size (8 MB / 50 MB), duration (60 s), dimensions and quota before they are accepted.
- [x] Admin pages are `noindex` and disallowed in `robots.txt`.

## Copy and scraping deterrents
- [x] Domain lock: page blurs and shows a licence notice on unknown hosts. [Pass on 127.0.0.2]
- [x] Right-click, image drag, Ctrl/Cmd+S, U, P and DevTools shortcuts blocked. [Pass]
- [x] Images shielded and hidden in print; video download button removed.
- [x] AI and copier crawlers blocked in `robots.txt`; `noai, noimageai` meta tags.

## Quality checks run before delivery
- [x] 70 HTML files: no missing files, no broken internal links, one H1 per page, no duplicate titles or descriptions.
- [x] No `loading="lazy"`, no inline scripts or styles, no external image domains.
- [x] No horizontal overflow and header fits at 320, 360, 375, 390, 393, 414, 430, 768, 820, 1024, 1180, 1280, 1366, 1440, 1920 px.
- [x] Zero JavaScript errors on all 67 pages.
- [x] Mega menu: click, hover, arrow keys, Escape, click outside. Drawer: opens, accordions, background scroll locked and restored, closes on link and close button.
- [x] Lightbox: opens, keyboard arrows, Escape, swipe.
- [x] Automated WCAG 2 A/AA checks (axe-core) on home, service, contact, gallery and legal pages: no violations except a decorative, screen-reader-hidden text ribbon.

## Before going live (your actions)
- [ ] Change the three sample admin passwords.
- [ ] Set `siteUrl`, `allowedHosts` and `allowFile: false` in `assets/js/site-config.js`.
- [ ] Replace the placeholder URL in `sitemap.xml` and `robots.txt`.
- [ ] Use a fine-grained GitHub token limited to this one repository with only "Contents" permission, with an expiry date.
- [ ] Enable "Enforce HTTPS" in GitHub Pages settings.
- [ ] Have the legal pages reviewed for your business.

## What static hosting cannot do
- The customer sheet (with password hashes) is public. Use strong passwords.
- GitHub Pages cannot send security headers such as HSTS or `frame-ancestors`; the meta CSP and script protections are used instead. Putting the site behind a free Cloudflare proxy would allow real headers.
- No method can fully stop a person from copying what their browser displays.
