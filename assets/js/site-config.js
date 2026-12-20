/* =====================================================================
   CENTRAL SITE CONFIGURATION
   ---------------------------------------------------------------------
   * Default business details live here. Per-customer details live in
     data/tenants.csv (open it in Excel) and override these defaults.
   * A customer's demo URL is  <your-site>/?c=<customer-id>
     or the pretty form       <your-site>/<customer-id>/
   * Everything here is plain data. Do not put passwords or tokens here.
   ===================================================================== */
window.SITE_CONFIG = {
  version: '1.0.0',

  /* Default tenant used when no ?c= is given (also used when opened from file://) */
  defaultTenant: 'demo',

  /* Optional: set if auto-detection fails, e.g. '/my-repo/' for https://user.github.io/my-repo/ */
  basePath: '/interior-demo2/',

  /* Canonical site URL used in SEO tags; replace after publishing */
  siteUrl: 'https://harishprasun.github.io/interior-demo2/',

  business: {
    name: 'Mayura Interiors',
    tagline: 'Spaces, thoughtfully crafted',
    owner: 'Your Name',
    photographer: 'Studio photography credit',
    phone: '+91 90000 00000',
    whatsapp: '919000000000',
    email: 'hello@example.com',
    address: 'Door No. 00, Your Street Name, Your Area',
    city: 'Chennai',
    state: 'Tamil Nadu',
    pincode: '600000',
    areas: 'Chennai; Coimbatore; Madurai; Tiruchirappalli; Salem; Tirunelveli; Vellore; Puducherry',
    mapQuery: 'Chennai, Tamil Nadu',
    hours: 'Mon to Sat, 9:30 AM to 7:00 PM',
    facebook: 'https://www.facebook.com/',
    instagram: 'https://www.instagram.com/',
    youtube: 'https://www.youtube.com/',
    pinterest: 'https://www.pinterest.com/',
    linkedin: '',
    whatsappMessage: 'Hello! I would like to discuss an interior project.',
    showreelYoutube: '',          /* optional YouTube video ID; if empty the self-hosted reel plays */
    formEndpoint: ''              /* optional free form service URL (e.g. Formspree). Empty = WhatsApp only */
  },

  /* Theme colours. Customers can change these in Admin > Theme. */
  theme: {
    ink: '#14211f', paper: '#f6f1e7', brass: '#b0844b', clay: '#9b4a32',
    text: '#1c2422', muted: '#58625f', fontPair: 'sourcesans-montserrat'
  },

  /* Font pairs offered in the admin. 'local' pairs are bundled; others load from Google Fonts. */
  fonts: {
    'sourcesans-montserrat': { label: 'Source Sans Pro + Montserrat (reference site)', head: "'Source Sans Pro',system-ui,sans-serif", body: "'Source Sans Pro',system-ui,sans-serif", local: true },
    'cormorant-jost':   { label: 'Cormorant Garamond + Jost', head: "'Cormorant Garamond',Georgia,serif", body: "'Jost',system-ui,sans-serif", local: true },
    'playfair-inter':   { label: 'Playfair Display + Inter', head: "'Playfair Display',Georgia,serif", body: "'Inter',system-ui,sans-serif", google: 'Playfair+Display:wght@500;600&family=Inter:wght@300;400;500;600' },
    'marcellus-mulish': { label: 'Marcellus + Mulish', head: "'Marcellus',Georgia,serif", body: "'Mulish',system-ui,sans-serif", google: 'Marcellus&family=Mulish:wght@300;400;500;600' },
    'dmserif-dmsans':   { label: 'DM Serif Display + DM Sans', head: "'DM Serif Display',Georgia,serif", body: "'DM Sans',system-ui,sans-serif", google: 'DM+Serif+Display&family=DM+Sans:wght@300;400;500;600' },
    'fraunces-manrope': { label: 'Fraunces + Manrope', head: "'Fraunces',Georgia,serif", body: "'Manrope',system-ui,sans-serif", google: 'Fraunces:wght@500;600&family=Manrope:wght@300;400;500;600' },
    'poppins':          { label: 'Poppins (modern sans)', head: "'Poppins',system-ui,sans-serif", body: "'Poppins',system-ui,sans-serif", google: 'Poppins:wght@300;400;500;600' },
    'jost-jost':        { label: 'Jost (geometric sans)', head: "'Jost',system-ui,sans-serif", body: "'Jost',system-ui,sans-serif", local: true }
  },

  /* Media plan per customer (can be overridden per customer in tenants.csv) */
  quota: { images: 200, videos: 30, storageMB: 1024 },

  /* Demo menu control: when a customer row lists pages in menu_pages, only those pages show.
     strictMenu = true also redirects hidden pages to the home page. */
  strictMenu: true,

  /* Protection settings (deterrents; no website can be made fully copy-proof) */
  protection: {
    domainLock: true,
    /* Hosts allowed to render the site. '*.github.io' allows any GitHub Pages address. Add your custom domain. */
    allowedHosts: ['*.github.io', 'localhost', '127.0.0.1'],
    /* Allow opening from the file system (double-clicking index.html). Set to false after testing. */
    allowFile: true,
    disableRightClick: true,
    blockShortcuts: true,
    blockImageDrag: true,
    frameBust: true
  },

  /* Admin publishing via the GitHub Contents API (token is entered at publish time and never stored in files) */
  github: { owner: 'harishprasun', repo: 'interior-demo2', branch: 'main' }
};
