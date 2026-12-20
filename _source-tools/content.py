# Long-form copy. {B} is replaced at build time with a business-name span bound to the tenant.
FAQ_HOME = [
 ('How much does a home interior project cost?', 'Cost depends on the size of your home, the rooms included and the materials you choose. After a site visit we share an itemised quotation so you can see exactly what each part costs before you decide.'),
 ('How long does a typical project take?', 'A single room usually takes three to five weeks. A full 2 or 3 BHK home typically takes eight to twelve weeks from design approval, depending on scope and material availability. We share a schedule before work begins.'),
 ('Do you provide 3D designs before execution?', 'Yes. We prepare 3D visuals for key rooms so you can see layouts, colours and finishes before anything is manufactured.'),
 ('Can you work within my budget?', 'Yes. Tell us your budget at the start and we will suggest layouts and materials that fit it, with clear options if you want to upgrade specific areas.'),
 ('Do you handle electrical, plumbing and painting too?', 'Yes. We coordinate civil changes, electrical and plumbing work, false ceilings, painting and installation so you deal with a single team.'),
 ('Which areas do you serve?', 'We work across the cities listed in our service areas. For projects outside these locations, contact us and we will let you know if we can take it up.'),
]
FAQ_MORE = [
 ('What happens during the first consultation?', 'We discuss your requirements, lifestyle, budget and timeline, look at your floor plan and suggest an approach. If you are ready, we schedule a measured site visit.'),
 ('Do you follow Vastu?', 'We can plan layouts with Vastu guidelines in mind when you ask for it, and we will explain any trade-offs with space or light.'),
 ('What materials do you use for modular furniture?', 'We commonly use BWP or BWR plywood and moisture-resistant boards for carcasses, with laminate, acrylic, PU or veneer finishes. We recommend materials room by room based on moisture and use.'),
 ('Is there a warranty?', 'Warranty terms depend on the materials and hardware selected. They are written into your quotation so there is no ambiguity.'),
 ('How are payments structured?', 'Payments are usually staged against milestones such as design sign-off, material ordering, installation and handover. The exact schedule is agreed in writing before work begins.'),
 ('Can I see the progress of my project?', 'Yes. We share regular photo updates and you are welcome to visit the site at agreed times.'),
]
PROCESS = [
 ('Consultation', 'We listen to how you live and work, understand your budget and visit the site.', 'chat'),
 ('Concept and 3D', 'Layouts, mood boards and 3D views help you see the space before it is built.', 'cube'),
 ('Quotation', 'An itemised quote with materials, finishes and timelines, agreed before work begins.', 'rupee'),
 ('Execution', 'Our supervised teams handle civil, electrical, carpentry and finishing work.', 'ruler'),
 ('Handover', 'A final walkthrough, deep cleaning and care instructions for your new space.', 'handshake'),
]
WHY = [
 ('Design and execution together', 'One team plans, builds and installs, so ideas do not get lost between designers and contractors.', 'handshake'),
 ('Transparent quotations', 'Itemised costs for materials, hardware and labour so you know exactly what you are paying for.', 'rupee'),
 ('3D before you build', 'See your space in 3D before manufacturing starts and make changes early, when they cost less.', 'cube'),
 ('Materials chosen for India', 'Finishes and boards selected for humidity, heat and everyday Indian cooking and cleaning.', 'shield'),
 ('Supervised sites', 'A site supervisor coordinates trades, checks quality and keeps you updated.', 'users'),
 ('Clear timelines', 'A written schedule with milestones, shared before work begins.', 'calendar'),
]
PLANS = [
 ('Essential', '1.5', 'lakh', 'Single room or kitchen refresh', ['Design consultation and layout','One room or modular kitchen','Standard laminate finishes','Installation and clean-up'], False),
 ('Signature', '4.5', 'lakh', 'Most chosen for 2 and 3 BHK homes', ['Complete home design with 3D views','Kitchen, wardrobes and TV unit','Premium laminate or acrylic finishes','False ceiling and lighting plan','Dedicated site supervisor'], True),
 ('Bespoke', '9', 'lakh', 'Villas, duplexes and offices', ['Full turnkey interiors','Custom furniture and veneers','Pooja room, lighting and decor','Electrical, plumbing and painting','Priority scheduling'], False),
]
TESTIMONIALS = [
 ('Client name', 'Home owner, City', 'Replace this text with a real review from one of your clients. Short, specific reviews about the experience work best.'),
 ('Client name', 'Apartment owner, City', 'Add a genuine client quote here using the admin dashboard. Mention the room or project type for context.'),
 ('Client name', 'Office owner, City', 'This is an editable placeholder. Only publish testimonials you have permission to share.'),
 ('Client name', 'Villa owner, City', 'You can also attach a YouTube video testimonial to any card from the admin dashboard.'),
]

def legal():
    return {
 'privacy-policy': ('Privacy Policy', 'How we collect, use and protect the information you share with us.', [
  ('Who we are', '<p>This website is operated by {B} ("we", "us", "our"). This policy explains how we handle personal information when you visit the website or contact us.</p>'),
  ('Information we collect', '<p>We collect only what you choose to share with us, such as your name, phone number, email address, project location and details of your requirement when you contact us by phone, WhatsApp, email or the enquiry form.</p><p>This website does not use its own analytics or advertising cookies. Embedded services such as Google Maps or YouTube may collect technical information under their own policies when you view them.</p>'),
  ('How we use your information', '<ul><li>To respond to your enquiry and schedule consultations or site visits.</li><li>To prepare quotations and deliver the services you request.</li><li>To keep records required by law, such as invoices.</li></ul><p>We do not sell or rent your personal information.</p>'),
  ('WhatsApp enquiries', '<p>When you submit the enquiry form, your details are placed into a WhatsApp message that you send yourself. Messages sent through WhatsApp are also subject to the WhatsApp privacy policy.</p>'),
  ('Sharing', '<p>We share information only with team members and vendors who need it to deliver your project, or when required by law.</p>'),
  ('Retention and security', '<p>We keep your information only as long as needed for the purposes above or as required by law, and we take reasonable steps to protect it.</p>'),
  ('Your rights', '<p>You may ask us to access, correct or delete your personal information by contacting us using the details below. We will respond within a reasonable time, in line with the Digital Personal Data Protection Act, 2023 and other applicable Indian laws.</p>'),
  ('Contact', '<p>For privacy questions, contact {B} at <a data-href="mail" href="#"><span data-b="email"></span></a> or <a data-href="tel" href="#"><span data-b="phone"></span></a>.</p>'),
 ]),
 'terms-and-conditions': ('Terms and Conditions', 'The terms that apply when you use this website.', [
  ('Acceptance', '<p>By using this website you agree to these terms. If you do not agree, please do not use the website.</p>'),
  ('Website content', '<p>Content on this website is for general information about the services offered by {B}. Images may include representative or concept visuals. Final designs, materials and prices are confirmed only in a written quotation.</p>'),
  ('Quotations and projects', '<p>Any project is governed by the written quotation and agreement signed by both parties, which will set out scope, specifications, payment milestones, timelines and warranty. Those documents take priority over anything on this website.</p>'),
  ('Intellectual property', '<p>The design, layout, text, graphics and code of this website are protected. You may not copy, reproduce, mirror, scrape, frame or republish any part of the website, including by automated tools or AI systems, without written permission.</p>'),
  ('Acceptable use', '<p>You agree not to misuse the website, attempt to gain unauthorised access, introduce malicious code, or interfere with its operation.</p>'),
  ('Third-party links', '<p>Links to third-party services such as WhatsApp, Google Maps, YouTube and social media are provided for convenience. We are not responsible for their content or policies.</p>'),
  ('Limitation of liability', '<p>To the extent permitted by law, we are not liable for any indirect loss arising from the use of this website.</p>'),
  ('Governing law', '<p>These terms are governed by the laws of India. Courts in <span data-b="city"></span>, <span data-b="state"></span> have jurisdiction.</p>'),
 ]),
 'cookie-policy': ('Cookie Policy', 'What cookies and similar storage this website uses.', [
  ('Our approach', '<p>{B} keeps tracking to a minimum. This website does not set advertising or analytics cookies.</p>'),
  ('Storage we use', '<ul><li><strong>Session storage</strong> remembers which branded demo you are viewing and your theme while you browse. It is cleared when you close the tab.</li><li><strong>Local storage</strong> is used only by the site owner in the admin dashboard to keep unsaved drafts on their own device.</li></ul>'),
  ('Third-party embeds', '<p>Google Maps and YouTube (privacy-enhanced mode) may set their own cookies when you view embedded maps or videos. Please refer to their policies.</p>'),
  ('Managing cookies', '<p>You can clear or block cookies and site storage in your browser settings. The website will still work, although some preferences will not be remembered.</p>'),
 ]),
 'disclaimer': ('Disclaimer', 'Important information about the content of this website.', [
  ('General information', '<p>The information on this website is provided by {B} for general guidance only and may change without notice.</p>'),
  ('Images', '<p>Some photographs on this website are representative images used under free licences to illustrate styles and services. They may not show projects executed by {B}. Project photographs supplied by the business are identified where applicable.</p>'),
  ('Prices', '<p>Prices shown are indicative starting points. Actual costs depend on site conditions, measurements, materials, finishes and scope, and are confirmed in a written quotation.</p>'),
  ('Testimonials', '<p>Testimonials marked as placeholders are examples of layout only and are not reviews from real clients.</p>'),
  ('No professional advice', '<p>Content on this website is not structural, electrical or legal advice. Please consult qualified professionals for your specific situation.</p>'),
 ]),
 'refund-and-return-policy': ('Refund and Return Policy', 'How advances, cancellations and returns are handled.', [
  ('Overview', '<p>Because interior work is custom-made to your measurements, refunds and returns are handled according to the stage of the project. The written agreement for your project will contain the final terms.</p>'),
  ('Design consultation fees', '<p>Consultation and design fees cover time already spent on your project and are generally non-refundable once design work has started.</p>'),
  ('Advance payments', '<p>If you cancel before materials are ordered or production begins, the advance may be refunded after deducting design charges and any costs already incurred. Once materials are ordered or manufactured, those costs are not refundable.</p>'),
  ('Custom furniture and modular units', '<p>Made-to-measure items cannot be returned. If an item has a manufacturing defect, we will repair or replace it under the warranty terms in your agreement.</p>'),
  ('Ready-made products', '<p>Bought-out items such as lights, fittings or decor follow the return policy of the respective manufacturer or supplier.</p>'),
  ('How to raise a request', '<p>Contact {B} at <a data-href="mail" href="#"><span data-b="email"></span></a> with your project details. Approved refunds are processed to the original payment method within 15 working days.</p>'),
 ]),
}
