import { action, btn, e, ic, mark, money, field, form } from './ui.js';

const siteNav = [['', 'Home'], ['how-it-works', 'How It Works'], ['pricing', 'Pricing'], ['about', 'About'], ['faq', 'FAQ'], ['contact', 'Contact']];
const offerNote = 'The proposed pilot offer waives the ShipNest fulfilment fee only. Courier, packaging, storage, returns and special handling are charged separately.';
const faqs = [
  ['Who is the ShipNest pilot for?', 'Small D2C and independent online sellers in Delhi NCR, including businesses that sell through Instagram or WhatsApp. The initial focus is on sellers handling around 5–50 orders a day. Eligibility depends on product type, location, capacity and fulfilment economics.'],
  ['What is included in the first 20 orders?', 'Approved pilot sellers would receive a waiver of the ShipNest fulfilment service fee on their first 20 eligible orders. Courier, packaging, storage, reverse logistics and special handling remain separately chargeable. Campaign dates, expiry and detailed eligibility are to be confirmed before launch.'],
  ['How do I send stock?', 'Create an inbound shipment with your SKUs, quantities and expected arrival date. The designated hub counts and inspects the stock and reports discrepancies for review. Collection is subject to availability.'],
  ['How do orders and shipping work?', 'Orders are entered manually or uploaded by CSV at MVP stage. The operations team picks, packs and records courier handover, then enters tracking updates as available. Courier cost depends on the shipment and is billed separately.'],
  ['What happens to returns?', 'The hub receives and inspects the return. The seller reviews the condition and can request restock, hold or redispatch as applicable. Return handling and reverse shipping are separately itemised.'],
  ['How do billing and cancellation work?', 'The proposed model combines a subscription or pay-as-you-go access with usage charges. Invoices itemise fees. Renewal, minimums, cancellation, grace periods and refund terms are pending confirmation.'],
  ['Where will ShipNest be available?', 'The proposed pilot is focused on Delhi NCR. Exact PIN code coverage, hub locations and pickup arrangements will depend on partner onboarding and operational capacity.'],
  ['Can I connect Shopify, Instagram or WhatsApp?', 'Manual order entry and CSV import are the MVP workflows. Shopify, channel imports, and automated WhatsApp or SMS updates are planned integrations.']
];

const steps = [
  ['user', 'Create an account', 'Share your business profile and fulfilment preferences so ShipNest can assess fit for the pilot.'],
  ['layers', 'Add your products', 'Set up unique SKUs, dimensions, weights and handling requirements.'],
  ['inbound', 'Send stock to the hub', 'Create an inbound notice with quantities and arrival date. Collection depends on availability.'],
  ['clipboard', 'Receive and verify', 'Receiving staff count and inspect stock, assign bins and flag discrepancies before allocation.'],
  ['list', 'Submit orders', 'Enter orders manually or upload a CSV. Confirmed orders reserve available inventory.'],
  ['box', 'Pick, pack and dispatch', 'Operations picks and packs your stock. A parcel is shipped after the courier accepts handover.'],
  ['truck', 'Follow the shipment', 'View an AWB and a tracking timeline when recorded. Customer messages require a configured provider.'],
  ['return', 'Handle returns and billing', 'Review inspection decisions, choose restock, hold or redispatch, and see the itemised charges.']
];

function faqList(items) {
  return '<div class="faq-list">' + items.map(([question, answer]) => '<details><summary>' + e(question) + '<span>' + ic('plus', 19) + '</span></summary><p>' + e(answer) + '</p></details>').join('') + '</div>';
}

function navBar(page) {
  return '<header class="site-header"><div class="wrap site-nav">' + mark() + '<button type="button" class="icon-btn mobile-menu" data-do="toggle-public-nav" aria-expanded="false" aria-label="Toggle navigation">' + ic('menu', 23) + '</button><nav class="site-links" aria-label="Main navigation">' + siteNav.map(([slug, title]) => '<a ' + (slug === page ? 'aria-current="page"' : '') + ' href="#/' + slug + '">' + title + '</a>').join('') + '</nav><div class="header-actions">' + btn('Log in', 'login', 'plain') + btn('Explore demo', 'demo', 'dark') + '</div></div></header>';
}

function footer() {
  return '<footer class="site-footer"><div class="wrap footer-grid"><div>' + mark(true) + '<p>You sell. We fulfil.</p></div><div><b>ShipNest</b><a href="#/how-it-works">How It Works</a><a href="#/pricing">Pricing</a><a href="#/about">About</a></div><div><b>Get in touch</b><a href="#/contact">Contact</a><a href="#/faq">FAQ</a><a href="#/demo">Explore demo</a></div><div><b>Pilot information</b><a href="#/terms">Terms of Service</a><a href="#/privacy">Privacy Policy</a><span>Delhi NCR, India</span></div></div><div class="wrap footer-bottom"><span>ShipNest · Presentation prototype</span><span>Sample data · Provisional pricing</span></div></footer>';
}

function pageIntro(kicker, title, intro) {
  return '<section class="page-intro"><div class="wrap"><span class="eyebrow">' + e(kicker) + '</span><h1>' + e(title) + '</h1><p>' + e(intro) + '</p></div></section>';
}

function sectionHead(kicker, title, sub = '') {
  return '<div class="section-head"><span class="eyebrow">' + e(kicker) + '</span><h2>' + e(title) + '</h2>' + (sub ? '<p>' + e(sub) + '</p>' : '') + '</div>';
}

function publicHome(plans) {
  const plan = plans.find(item => item.id === 'starter');
  const rates = plans.find(item => item.id === 'rates');
  const hubFlow = [['user','Sign up'],['layers','Add products'],['inbound','Send stock'],['list','Receive orders'],['box','Ship'],['truck','Track'],['return','Manage returns']];
  return `<section class="home-hero"><div class="wrap hero-grid">
    <div class="hero-copy"><span class="pilot-label"><span></span> Proposed Delhi NCR pilot</span><h1>You sell.<br><em>We fulfil.</em></h1>
    <p>Inventory, order fulfilment and shipping coordination for growing D2C brands in Delhi NCR.</p>
    <div class="hero-actions">${btn('Start with 20 free fulfilment orders', 'signup')}${btn('See how it works', 'how-it-works', 'outline')}</div>
    <small>${offerNote}</small></div>
    <figure class="hero-picture"><img src="/packing-studio.jpg" alt="Kraft shipping parcels with orange packing tape set on a dark navy table" width="1400" height="1050"><div class="hero-picture-top"><span>${ic('pin', 16)} DELHI NCR</span></div>
    <figcaption><span class="hero-caption-icon">${ic('box', 23)}</span><span><b>Micro-fulfilment</b><small>Inventory · Pick & pack · Dispatch</small></span></figcaption></figure>
    </div></section>
    <div class="operations-strip"><div class="wrap"><span>${ic('stack', 21)} Inventory visibility</span><span>${ic('box', 21)} Pick, pack & ship</span><span>${ic('truck', 21)} Shipment tracking</span><span>${ic('return', 21)} Returns & billing</span></div></div>
    <section class="section section-white"><div class="wrap split-section">
    ${sectionHead('Built for small sellers', 'When more orders mean more packing', 'Manual stock counts, packing, delayed dispatch and disconnected tracking can take time away from running your brand. Returns add another workflow to keep on top of.')}
    <div class="benefits"><article><span>${ic('grid', 24)}</span><div><h3>One dashboard for the whole order</h3><p>Check stock, enter orders, see what’s been dispatched and follow returns through inspection.</p></div></article>
    <article><span>${ic('receipt', 24)}</span><div><h3>See what each shipment costs</h3><p>View fulfilment, courier, packaging, storage and return charges as separate items.</p></div></article>
    <article><span>${ic('pin', 24)}</span><div><h3>Local onboarding, flexible fulfilment</h3><p>The proposed Delhi NCR pilot uses shared warehouse capacity and third-party couriers.</p></div></article></div>
    </div></section>
    <section class="section flow-section"><div class="wrap">${sectionHead('How it works', 'From stock arriving to orders going out')}<div class="mini-flow">${hubFlow.map(([icon, name]) => '<div><span>' + ic(icon, 23) + '</span><b>' + name + '</b></div>').join('')}</div>${btn('See how it works', 'how-it-works', 'outline')}</div></section>
    <section class="section section-white"><div class="wrap pricing-teaser"><div>${sectionHead('Pilot pricing', 'A plan and a separate per-order fee', 'Compare subscriptions and pay-as-you-go access. Packaging, courier, storage, returns and special handling are itemised separately.')}${btn('Compare plans', 'pricing', 'dark')}</div>
    <div class="teaser-figures"><div><small>STARTER SUBSCRIPTION</small><strong>${plan ? money(plan.price) : '—'}</strong><span>per month · provisional</span></div><div><small>FULFILMENT FEE</small><strong>${rates ? money(rates.fulfilmentMin) + '–' + money(rates.fulfilmentMax) : '—'}</strong><span>per processed order · provisional</span></div></div></div></section>
    <section class="section section-white faq-home"><div class="wrap split-section">${sectionHead('FAQ', 'Before you send your first box')}${faqList(faqs.slice(0, 4))}</div></section>
    <section class="section contact-band"><div class="wrap"><div>${sectionHead('Delhi NCR pilot', 'Is ShipNest a fit for your brand?', 'Tell us what you sell, where you dispatch from and how many orders you handle.')}</div><div class="button-stack">${btn('Send an enquiry', 'contact')}${btn('Open the presentation demo', 'demo', 'on-dark')}</div></div></section>`;
}

function how() {
  return pageIntro('How it works', 'From the shelf to the doorstep', 'Follow a seller’s first inbound shipment through order intake, courier handover, tracking and returns.') +
    '<section class="section section-white"><div class="wrap"><ol class="process-list">' + steps.map(([icon, title, description], index) => '<li><span class="process-num">' + (index + 1) + '</span><span class="process-icon">' + ic(icon, 25) + '</span><div><h2>' + e(title) + '</h2><p>' + e(description) + '</p></div></li>').join('') + '</ol><div class="below-actions">' + btn('Get started', 'signup') + btn('Explore seller and operations demo', 'demo', 'outline') + '</div></div></section>';
}

function pricing(plans) {
  const cards = ['starter', 'growth', 'scale', 'payg'].map(id => plans.find(item => item.id === id)).filter(Boolean);
  const rates = plans.find(item => item.id === 'rates');
  const charges = [
    ['Fulfilment', (rates ? money(rates.fulfilmentMin) + '–' + money(rates.fulfilmentMax) : 'Planning range unavailable') + ' per successfully processed order. Varies by order complexity, volume and partner costs.'],
    ['Storage', 'Billed by a measurable unit and period. The unit and rate will be set after partner quotes.'],
    ['Packaging', 'Materials are itemised. Branded and premium materials may incur separate charges.'],
    ['Courier', 'Pass-through shipping quote by weight, zone and service.'],
    ['Returns / RTO', 'Separate handling and reverse courier charges.'],
    ['Special handling', 'Fragile, oversized, kitting and custom work are quoted separately.'],
    ['Taxes and credits', 'Any applicable tax, discounts and adjustments appear separately on the invoice.']
  ];
  return pageIntro('Pricing · Provisional', 'Know what goes into each order', 'Proposed monthly subscriptions and usage charges for the Delhi NCR pilot. Rates and entitlements are planning assumptions.') +
    '<section class="section section-white"><div class="wrap"><div class="price-grid">' + cards.map(plan => '<article class="price-card' + (plan.id === 'growth' ? ' price-focus' : '') + '"><h2>' + e(plan.name) + '</h2><div class="price-number">' + (plan.id === 'payg' ? 'No fixed fee' : e(money(plan.price))) + '</div><span>' + (plan.id === 'payg' ? 'Usage-based access' : 'per month · provisional') + '</span><p>' + e(plan.features) + '</p>' + btn('Choose ' + plan.name, 'signup?plan=' + plan.id, plan.id === 'growth' ? 'primary' : 'outline') + '</article>').join('') + '</div><div class="offer-card"><span>' + ic('box', 26) + '</span><div><h2>First 20 eligible fulfilment orders</h2><p>' + offerNote + ' Available to approved pilot sellers under terms to be confirmed. The cap is 20 eligible orders per seller.</p></div></div></div></section>' +
    '<section class="section flow-section"><div class="wrap split-section">' + sectionHead('Usage and add-ons', 'What is charged separately', 'Final billing frequency for usage, taxes, minimums, renewal and cancellation terms will be agreed before the pilot launches.') + '<dl class="charge-list">' + charges.map(([name, text]) => '<div><dt>' + e(name) + '</dt><dd>' + e(text) + '</dd></div>').join('') + '</dl></div><div class="wrap below-actions">' + btn('Talk to sales about custom volume', 'contact', 'dark') + '</div></section>';
}

function about() {
  return pageIntro('About ShipNest', 'Fulfilment for small brands', 'ShipNest is a proposed managed micro-fulfilment and inventory platform for small D2C and independent sellers in Delhi NCR.') +
    '<section class="section section-white"><div class="wrap split-section">' + sectionHead('Our mission', 'Give sellers more time to sell', 'Keep inventory, order intake, pick-and-pack, tracking, returns and billing visible in one place, so a seller can focus on growing the brand.') +
    '<div class="benefits"><article><span>' + ic('bag', 23) + '</span><div><h3>Who the pilot is for</h3><p>Small D2C, Instagram, WhatsApp and independent sellers handling around 5–50 orders per day, subject to product fit and economics.</p></div></article><article><span>' + ic('stack', 23) + '</span><div><h3>How the operating model works</h3><p>ShipNest owns the seller experience and coordinates fulfilment with shared warehouse capacity and third-party couriers. Partner selection is pending.</p></div></article><article><span>' + ic('team', 23) + '</span><div><h3>Speak with the ShipNest team</h3><p>Team contact and verified partner details will be supplied before the pilot launches.</p></div></article></div></div><div class="wrap below-actions">' + btn('Contact us', 'contact') + '</div></section>';
}

function contactPage() {
  return pageIntro('Contact', 'Talk to ShipNest', 'Tell us about your business, orders and Delhi NCR service-area needs.') +
    '<section class="section section-white"><div class="wrap contact-grid"><div class="section-head"><h2>Ask about the pilot</h2><p>Enquiries in this preview are saved on this device. Response times will be confirmed before the pilot opens.</p><div class="contact-status">' + ic('mail', 22) + '<div><b>Business email</b><p>Official address pending.</p></div></div><div class="contact-status">' + ic('chat', 22) + '<div><b>WhatsApp</b><p>Pilot contact number pending.</p></div></div></div><div class="form-card">' +
    form('contact', field('Name', 'name', {required:true}) + field('Email or phone', 'contact', {required:true}) + field('City / service area', 'city', {required:true, wide:true, placeholder:'For example, Noida'}) + field('How can we help?', 'message', {type:'textarea', required:true, wide:true}), 'Save demo enquiry') + '</div></div></section>';
}

function accessPage(page, plan) {
  const signup = page === 'signup';
  const fields = (signup ? field('Your name', 'name', {required:true}) + field('Brand name', 'brand', {required:true}) : '') +
    field('Email or Indian mobile number', 'contact', {required:true, wide:true}) +
    field('Demo passphrase', 'passphrase', {type:'password', required:true, wide:true, hint:signup ? 'Use at least 8 characters. Use fictional details for the presentation.' : 'Use the passphrase chosen during demo signup.'}) +
    (signup ? field('I acknowledge the pilot terms, privacy notice and provisional pricing.', 'agree', {type:'checkbox', required:true, wide:true}) : '');
  return '<section class="auth-section"><div class="wrap auth-grid"><aside class="auth-visual"><span class="eyebrow">ShipNest pilot</span><h1>' + (signup ? 'Bring your brand to ShipNest.' : 'Back to your workspace.') + '</h1><p>During the presentation you can create a local seller profile, submit it for approval and follow a fulfilment workflow.</p></aside><div class="form-card"><h2>' + (signup ? 'Create seller account' : 'Seller login') + '</h2><p class="muted">Local demo access. OTP verification is planned for the pilot.</p>' +
    form(page, fields, signup ? 'Create demo account' : 'Log in', plan ? '<input type="hidden" name="plan" value="' + e(plan) + '">' : '') +
    '<div class="auth-links"><a href="#/' + (signup ? 'login">Already have an account? Log in' : 'signup">New to ShipNest? Create an account') + '</a><a href="#/demo">Open a sample workspace</a></div><div class="legal-inline"><a href="#/terms">Terms</a><a href="#/privacy">Privacy</a></div></div></div></section>';
}

function demo() {
  return pageIntro('Presentation demo', 'Two sides of one fulfilment workflow', 'Open a seeded workspace and follow a sample order across seller and operations. All accounts, partner names and activity are fictional.') +
    '<section class="section section-white"><div class="wrap demo-grid"><article class="demo-card"><span class="demo-icon">' + ic('bag', 30) + '</span><h2>Seller workspace</h2><p>Sunday Supply · Check stock, add an order, and follow its tracking, returns and itemised costs.</p>' +
    action('Open seller workspace', 'demo', 'seller', 'primary') + '<div class="demo-alt">' + action('Open Paper Field sample seller', 'demo', 'other', 'plain') + '</div></article>' +
    '<article class="demo-card demo-ops"><span class="demo-icon">' + ic('stack', 30) + '</span><h2>Operations workspace</h2><p>Review seller applications, receive stock and take orders through picking, packing and courier handover.</p>' +
    action('Open Operations workspace', 'demo', 'admin', 'on-dark') + '</article></div></section>';
}

export function marketing(page, plans, params) {
  const pages = {
    '': () => publicHome(plans), 'how-it-works': how, pricing: () => pricing(plans), about, contact: contactPage, demo,
    faq: () => pageIntro('FAQ', 'Pilot questions, answered', 'How stock intake, eligibility, fulfilment, billing and returns would work in the proposed ShipNest pilot.') +
      '<section class="section section-white"><div class="wrap faq-page">' + faqList(faqs) + '<div class="below-actions">' + btn('Ask a question', 'contact') + '</div></div></section>',
    login: () => accessPage('login'), signup: () => accessPage('signup', params.get('plan')),
    terms: () => pageIntro('Pilot information', 'Terms of Service', 'Presentation preview. Final eligibility, charges, exclusions, handling and cancellation terms will be confirmed before launch.') +
      '<section class="section section-white"><div class="wrap reading"><h2>Pilot eligibility and charges</h2><p>Serviceability, product restrictions and capacity are assessed during onboarding. The first 20 eligible orders offer is proposed and applies only to the ShipNest fulfilment service fee. Courier, packaging, storage, returns and special handling are itemised separately.</p><h2>Subscriptions and care of stock</h2><p>Renewal, minimums, refunds, responsibility for loss or damage and service levels depend on the final pilot agreement.</p></div></section>',
    privacy: () => pageIntro('Pilot information', 'Privacy Policy', 'Presentation preview. Use fictional seller and customer details when exploring this website.') +
      '<section class="section section-white"><div class="wrap reading"><h2>What the demo stores</h2><p>Demo account, fulfilment and contact records are held by the local app. Seller sessions access their own data. Operations has broader access to demo records so it can process fulfilment.</p><h2>Before launch</h2><p>Production privacy, retention, deletion and communication policies will be defined before handling real seller or customer information.</p></div></section>'
  };
  return navBar(page) + '<main id="main-content">' + (pages[page] || pages[''])() + '</main>' + footer();
}
