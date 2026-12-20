import csv, hashlib, json, os, sys
OUT = sys.argv[1]
def h(tid, pw): return hashlib.pbkdf2_hmac('sha256', pw.encode(), ('tenant:' + tid).encode(), 120000).hex()
COLS = ['id','status','business_name','tagline','owner_name','phone','whatsapp','email','address','city','state','pincode','areas_served','map_query','hours',
 'facebook','instagram','youtube','pinterest','linkedin','whatsapp_message','showreel_youtube','form_endpoint',
 'theme_ink','theme_paper','theme_brass','theme_clay','font_pair','menu_pages','hidden_sections',
 'stat_1_num','stat_1_label','stat_2_num','stat_2_label','stat_3_num','stat_3_label','stat_4_num','stat_4_label',
 'quota_images','quota_videos','quota_storage_mb','admin_pass_hash','notes']
ROWS = [
 dict(id='demo',status='active',business_name='Mayura Interiors',tagline='Spaces, thoughtfully crafted',owner_name='Your Name',phone='+91 90000 00000',whatsapp='919000000000',email='hello@example.com',
  address='Door No. 00, Your Street Name, Your Area',city='Chennai',state='Tamil Nadu',pincode='600000',areas_served='Chennai; Coimbatore; Madurai; Tiruchirappalli; Salem; Tirunelveli; Vellore; Puducherry',
  map_query='Chennai, Tamil Nadu',hours='Mon to Sat, 9:30 AM to 7:00 PM',facebook='https://www.facebook.com/',instagram='https://www.instagram.com/',youtube='https://www.youtube.com/',pinterest='https://www.pinterest.com/',
  menu_pages='all',quota_images='200',quota_videos='30',quota_storage_mb='1024',admin_pass_hash=h('demo','Demo@2026'),notes='Default demo. Password Demo@2026 (change it).'),
 dict(id='chennai-luxe',status='active',business_name='Aaranya Luxe Interiors',tagline='Quiet luxury for modern homes',owner_name='Customer Name',phone='+91 90000 11111',whatsapp='919000011111',email='studio@example.com',
  address='Plot 00, Sample Road, Anna Nagar',city='Chennai',state='Tamil Nadu',pincode='600040',areas_served='Anna Nagar; Adyar; Velachery; OMR; ECR; T. Nagar',map_query='Anna Nagar, Chennai',hours='Mon to Sat, 10 AM to 7 PM',
  instagram='https://www.instagram.com/',theme_ink='#1f1b2e',theme_paper='#f7f3ee',theme_brass='#a8875a',theme_clay='#6d3b47',font_pair='playfair-inter',
  menu_pages='home;about;home-interior;home-interior/modular-kitchen-design;home-interior/wardrobes-and-loft;home-interior/pooja-room-design;home-interior/living-room-interior;projects;gallery;contact;portfolio',
  hidden_sections='home.pricing',quota_images='200',quota_videos='30',quota_storage_mb='1024',admin_pass_hash=h('chennai-luxe','Luxe@2026'),notes='Shows only 10 pages; pricing hidden. Password Luxe@2026.'),
 dict(id='kovai-homes',status='active',business_name='Kovai Home Studio',tagline='Homes built around families',owner_name='Customer Name',phone='+91 90000 22222',whatsapp='919000022222',email='hello@example.org',
  address='No. 00, Sample Street, RS Puram',city='Coimbatore',state='Tamil Nadu',pincode='641002',areas_served='Coimbatore; Tiruppur; Pollachi; Erode; Mettupalayam',map_query='RS Puram, Coimbatore',hours='Mon to Sat, 9 AM to 6:30 PM',
  theme_ink='#24302a',theme_paper='#f4f1ea',theme_brass='#c07a3a',theme_clay='#3f6b5a',font_pair='marcellus-mulish',menu_pages='all',
  quota_images='200',quota_videos='30',quota_storage_mb='1024',admin_pass_hash=h('kovai-homes','Kovai@2026'),notes='Full site, different theme. Password Kovai@2026.'),
]
os.makedirs(os.path.join(OUT,'data','tenants'),exist_ok=True)
with open(os.path.join(OUT,'data','tenants.csv'),'w',newline='',encoding='utf-8') as f:
    w=csv.DictWriter(f,fieldnames=COLS);w.writeheader()
    for r in ROWS: w.writerow({c:r.get(c,'') for c in COLS})
for r in ROWS:
    p=os.path.join(OUT,'data','tenants',r['id']+'.json')
    json.dump({'v':1,'note':'Published content for this customer. Written by the admin dashboard.'},open(p,'w'),indent=1)
# Excel master with instructions sheet
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
wb=Workbook();ws=wb.active;ws.title='customers'
ws.append(COLS)
for r in ROWS: ws.append([r.get(c,'') for c in COLS])
for c in ws[1]: c.font=Font(bold=True,color='FFFFFF');c.fill=PatternFill('solid',fgColor='14211F')
for col in ws.columns: ws.column_dimensions[col[0].column_letter].width=min(42,max(12,max(len(str(x.value or '')) for x in col)+2))
ws.freeze_panes='B2'
hs=wb.create_sheet('how-to')
for line in ['HOW TO USE THIS SHEET',
 '1. One row per customer. "id" becomes the demo URL: https://<you>.github.io/<repo>/?c=<id>  (lowercase letters, numbers and hyphens).',
 '2. Save this sheet as CSV (UTF-8) named tenants.csv into the data/ folder, OR use Admin > Owner tools > Import Excel to convert it.',
 '3. menu_pages: "all", or page ids separated by ;  e.g. home;about;home-interior;home-interior/modular-kitchen-design;contact',
 '4. hidden_sections: section ids separated by ;  e.g. home.pricing;home.testimonials  (ids are listed in Admin > Sections).',
 '5. status: active or inactive (inactive shows a paused notice).',
 '6. admin_pass_hash: generate in Admin > Owner tools > Password hash. Never type a plain password here.',
 '7. theme_*: hex colours like #14211f. font_pair: sourcesans-montserrat (default), cormorant-jost, playfair-inter, marcellus-mulish, dmserif-dmsans, fraunces-manrope, poppins, jost-jost.',
 '8. quota_*: media allowance. Defaults 200 images, 30 videos, 1024 MB.']:
    hs.append([line])
hs.column_dimensions['A'].width=140
wb.save(os.path.join(OUT,'data','tenants.xlsx'))
print('ok')
