# Prompt A: Landing site

```text
TASK
Build the complete marketing website for Pebblo using the foundation rules. If your tool supports Next.js (App Router, static export), prefer it for SEO; otherwise use React + Vite with react-helmet-async and make every route prerender-friendly.

ROUTES
/                    Home
/features            Features
/how-it-works        How it works
/launch-check        Launch Check (security + readiness scan)
/import-and-fix      Import an app from another tool and fix it
/pricing             Plans + one-time services
/services            Done-for-you fixes (Quick Fix, Launch Check, Full Launch)
/blog, /blog/:slug   Blog index + post (3 mock posts)
/about, /contact, /faq
/legal/terms, /legal/privacy, /legal/refunds
*                    404 page with search box and links
All "Start" buttons link to {VITE_APP_URL}/signup. "Check my existing app" links to {VITE_APP_URL}/import. "Log in" links to {VITE_APP_URL}/login. VITE_APP_URL defaults to "/app".

GLOBAL LAYOUT
1. Announcement bar (dismissible, remembered): "Founding-member offer: 30% off for the first 100 customers." Text comes from config.
2. Sticky navbar: logo (simple wordmark + small geometric mark you design), links: Product (dropdown: Build, Import & Fix, Launch Check), Pricing, Services, Blog; right side: currency toggle (INR / USD), theme toggle, Log in, "Start free" button. Mobile: hamburger opening a full-height drawer.
3. Footer: 4 link columns (Product, Company, Resources, Legal), email waitlist input, social icons (placeholders), "Made in India" line, copyright.
4. Cookie banner: bottom card, "Accept all" and "Essential only" buttons with equal visual weight; Essential only is the default if dismissed.
5. Currency: default INR if the browser time zone is Asia/Calcutta, otherwise USD. Remember the choice in localStorage. All prices re-render instantly.

HOME PAGE (sections in this order)
1. HERO
   - H1: "Build it. Fix it. Launch it."
   - Subhead: "Describe an app and watch it appear. Or bring one you built somewhere else, and we will make it secure, working and ready for real customers."
   - Two buttons: primary "Start building free", secondary "Check my existing app".
   - Small line under buttons: "No credit card. Works with apps from Lovable, Bolt, Replit, Emergent, Base44, v0 and any GitHub repo." (plain text, no third-party logos)
   - Interactive demo card with 3 tabs:
     * Build: a prompt box that types "A booking app for my salon with UPI payments", then shows a skeleton that resolves into a mock app preview inside a browser frame.
     * Import: a field with "github.com/yourname/my-app", a progress list (Reading code, Finding framework, Mapping database) ticking one by one.
     * Launch Check: an animated score ring counting up to 72/100 with 3 sample findings appearing.
     The demo loops gently and pauses on hover. It is clearly labelled "Sample demo".
2. COMMON PROBLEMS strip (3 cards, no invented statistics)
   - "Bug loops that burn your credits"
   - "Works in preview, breaks with real users"
   - "Database and payment settings left open"
   Each with one line of plain explanation and an icon.
3. THREE PILLARS (large cards): Build, Import, Launch Check. Each has a title, 2 lines, 3 bullets, a mini illustration in SVG/CSS, and a link to its page.
4. HOW IT WORKS: 4 numbered steps (Describe or import, Preview and refine, Run Launch Check, Fix and publish) with a connecting line.
5. LAUNCH CHECK SHOWCASE: left side copy, right side an interactive sample report card: score ring (72/100), tabs All / Critical / High / Medium, and a list of 6 findings, each with severity pill, title, one-line explanation, and a "Fix with AI" button that opens a small modal.
6. FIX WITH AI SHOWCASE: a before/after code diff (red/green lines, a realistic example: a Supabase table with row-level security off, then the fixed policy) with a button "Open pull request" that shows a success toast. Caption: "Fixes arrive as pull requests you can review. We never change your live app directly."
7. WHAT WE CHECK: 12-item grid of icon cards: Exposed API keys and secrets; Database row-level security; Login protection on private pages; Payment webhooks (Razorpay, Stripe); Security headers; Vulnerable packages; Build and deploy errors; Exposed .env and .git files; CORS settings; Play Store and App Store readiness; Performance basics; SEO basics.
8. WHY PEBBLO: a comparison table, columns "Typical AI app builders" and "Pebblo", rows: Security checks built in; Import and fix apps from other tools; Clear usage limits shown before you spend; INR pricing with UPI; Human help option; Code export and GitHub sync. Use check, partial and cross icons with accessible text. Footnote: "Based on our goals and current plans. Features may change."
9. PRICING TEASER: 3 plan cards (Free, Pro, Agency) from config, with the currency and monthly/annual toggles, and a link to /pricing.
10. DONE-FOR-YOU strip: 3 service cards (Quick Fix, Launch Check, Full Launch) with prices and a "Book this" button linking to /services.
11. EARLY ACCESS block (in place of testimonials): a founder note card, "We are onboarding our first 100 customers and reading every message." with the waitlist form. Build a Testimonials component that renders only when real data exists in src/config/testimonials.ts (empty by default). Never invent quotes, names, logos or user counts.
12. FAQ: accordion with the 10 questions below, plus FAQPage JSON-LD.
13. FINAL CTA: full-width gradient (indigo to teal) section with headline "Your app is closer to launch than you think." and the two buttons.

OTHER PAGES
- /features: grid grouped into Build, Import and Fix, Launch Check, Publish, Teams. Each feature has an icon, title and 1-2 lines.
- /how-it-works: alternating image/text rows for each of the 4 steps, with a sticky mini progress indicator.
- /launch-check: hero with sample report, the full 12-check list with a short "why it matters" for each, severity levels explained, a "How scoring works" section (score out of 100, weights shown as a simple bar), and an honest note: "Automated checks reduce common risks. They are not a replacement for a full security audit."
- /import-and-fix: supported sources table (Lovable, Bolt, Replit, v0, Cursor/Claude Code repos, any GitHub repo, ZIP upload) with a status pill: Supported / Beta / Coming soon (Emergent and Base44 = Coming soon, with a note "export support being verified"). Step-by-step import instructions per source in tabs. An "Import now" CTA.
- /pricing: described below.
- /services: three service cards with scope lists, delivery time (placeholders: 24h, 72h, 7 days), what we need from you, a booking form (name, email, app link, which tool built it, what is broken, package) with Zod validation and a success state. Prices come from config.
- /blog: card grid of 3 mock posts ("Why AI-built apps break in production", "Supabase row-level security in plain English", "Taking your app to the Play Store"), each post page with table of contents, reading time, author box, related posts.
- /about: mission, why we built it, values, "built in India for makers everywhere".
- /contact: form + email + response-time note.
- /faq: full list, grouped, with search filtering.
- /legal/*: well-structured placeholder text with a clear banner "Draft - have a lawyer review before launch".

PRICING PAGE
- Toggles: INR/USD and Monthly/Annual (annual = 10 months price, show "2 months free").
- Plans (all values in src/config/plans.ts, credit numbers are placeholders):
  Free     INR 0      USD 0    : 1 Launch Check scan (report only), 10 builder credits/month, 1 project
  Starter  INR 499    USD 7    : 3 scans, 1 AI fix pull request, 50 credits, 3 projects
  Pro      INR 1,499  USD 19   : unlimited scans, 5 AI fix pull requests, 200 credits, weekly re-scans, 10 projects, GitHub sync, custom domain  (badge "Most popular")
  Agency   INR 4,999  USD 59   : 25 projects, 20 AI fix pull requests, 800 credits, white-label reports, 5 team seats
  Extra AI fix: INR 299 / USD 4 each.
- Below the cards: a full feature comparison matrix (sticky header, grouped rows, collapsible on mobile).
- One-time services section: Quick Fix INR 2,999 / USD 39; Launch Check service INR 7,999 / USD 99; Full Launch INR 19,999 / USD 249.
- Small print: "Payments by Razorpay (UPI, cards, netbanking) and Stripe. Prices exclude GST where applicable. Fair-use limits apply; we show your usage before you spend credits."
- Billing FAQ (6 questions) and a "Talk to us" link for custom needs.

FAQ CONTENT (write full, honest answers, 2-4 sentences each)
1. What is Pebblo? 2. Can I import an app I built in another tool? 3. Do you change my live app? (No, fixes arrive as pull requests.) 4. Is Launch Check a full security audit? (No, it is automated and reduces common risks.) 5. What do builder credits mean? 6. Can I export my code? (Yes, GitHub sync and ZIP.) 7. Which payment methods do you accept? 8. Do you offer refunds? 9. Is my code private and how is it stored? (Placeholder policy text.) 10. Can someone fix it for me? (Yes, the services.)

COMPONENTS TO CREATE
Navbar, MobileDrawer, AnnouncementBar, CurrencyToggle, ThemeToggle, CookieBanner, Footer, WaitlistForm, DemoTabs (BuildDemo, ImportDemo, CheckDemo), ScoreRing, FindingCard, FindingsList, FixModal, DiffViewer, CheckGrid, ComparisonTable, PricingCard, PricingMatrix, ServiceCard, BookingForm, FAQAccordion, BlogCard, TableOfContents, Testimonials (data-driven, hidden when empty), SectionHeader, ScrollReveal, Seo (per-page title, description, canonical, OG, Twitter card).

SEO AND PERFORMANCE
- Unique title (under 60 characters) and meta description (under 160) per page. Home title: "Pebblo: Build, fix and launch apps with AI".
- JSON-LD: Organization, FAQPage on /faq and home, Offer data on /pricing.
- Open Graph image placeholder, sitemap.xml and robots.txt placeholders.
- One H1 per page, logical heading order, descriptive alt text, lazy-loaded images, no layout shift, Lighthouse target 90+.
- Analytics: a trackEvent(name, props) stub (no real vendor) called on CTA clicks, tab changes, pricing toggles and form submits.

ACCEPTANCE
Every route renders on mobile and desktop in light and dark mode, the currency and billing toggles update all prices, all forms validate and show success and error states, and no section uses placeholder text such as lorem ipsum.
```
