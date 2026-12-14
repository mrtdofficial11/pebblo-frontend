# Pebblo frontend

Frontend for Pebblo (working name): an AI app builder that can also import apps from other tools, run a Launch Check, and fix what it finds. Frontend only. All data goes through a typed service layer that returns mock data, so a real backend can replace it later without UI changes.

The build prompts this project follows are in [`docs/prompts`](docs/prompts).

## Status

| Part | Status |
| --- | --- |
| Foundation (stack, design tokens, services, config, i18n) | Done |
| Prompt A: marketing site (16 routes) | Done |
| B1: app shell, sign-in, dashboard, projects, templates | Done |
| B2: builder workspace | Done |
| B3: import, Launch Check report, AI fixes | Done |
| B4: billing, settings, notifications, help, polish | Done |

## Run it

```powershell
npm install
npm run dev        # http://localhost:5173
npm run build      # typecheck + production build into dist/
npm run preview    # serve the production build
```

## Tests

```powershell
npm test               # Vitest: unit and component tests (jsdom), about 12 s
npm run test:watch     # Vitest in watch mode
npx playwright install chromium   # once, before the first end-to-end run
npm run test:e2e       # Playwright: builds, serves on port 4180, runs the browser tests
npm run test:all       # both
```

- **Vitest** (`vitest.config.ts`, setup in `src/test/setup.ts`) picks up `src/**/*.test.ts(x)`. The mock services run without fake latency in tests (`fakeLatency` returns at once when `MODE` is `test`). localStorage is cleared after each test; mock databases held in module memory are not, so tests set the state they need.
  - Covered: free-check address rules and scoring, weekly re-scan dates and saving, credit estimates, spending alerts and the monthly cap, GitHub/GitLab/Figma link rules, category scores (including rate limits and input), the follow-up queue, the `Toggle` switch and the free-check form.
- **Playwright** (`playwright.config.ts`, tests in `e2e/`) runs against `vite preview` on port 4180, so it never clashes with `npm run dev` on 5173. Each test gets a fresh browser, so it starts from the seeded mock data. The `mobile` project (Pixel 7) runs the marketing tests only.
  - Covered: landing page, free check, 404, the login redirect, sidebar collapse and expand, starting a new app from a Figma link, saving spending controls, notification settings, and a builder follow-up that queues and then runs.
  - HTML report: `npx playwright show-report`. Failure screenshots go to `test-results/`.

## Stack

React 18, TypeScript (strict), Vite, Tailwind CSS with shadcn-style components on Radix primitives, lucide-react, React Router v6, TanStack Query, Zustand, React Hook Form + Zod, sonner, date-fns, react-helmet-async.

## Folder structure

```text
pebblo-frontend/
  docs/prompts/        the build prompts and backend contracts
  public/              favicon, robots.txt, sitemap.xml, og-image placeholders
  src/
    app/               router, layouts, providers, route error boundary
    components/ui/     primitives: Button, Card, Badge, Input, Dialog, Tabs, Accordion...
    components/layout/ Navbar, MobileDrawer, Footer, AnnouncementBar, CookieBanner, toggles
    components/marketing/  ScoreRing, Findings, DiffViewer, Pricing, ServiceCard, BookingForm...
    components/demo/   hero demo (Build, Import, Launch Check tabs)
    features/          one folder per feature; marketing/home holds the home page sections
    pages/marketing/   one file per marketing route
    pages/app/         in-app 404
    services/          service interfaces + mock implementations
    mocks/             mock data stores (db, launch, account), fake latency, dev-switch state
    content/           long-form copy: FAQ, blog posts, checks, legal text
    config/            plans.ts (all prices), site.ts, flags.ts, testimonials.ts
    types/             shared types, matching the backend contracts
    lib/               cn, formatCurrency, dates, analytics stub, storage
    i18n/              en.ts (marketing chrome strings), app/*.ts (all signed-in app strings, one file per area), hi.ts (Hindi sample), useStrings() / getStrings()
    hooks/             preferences (theme, currency, cycle, density, motion), session, app UI
    styles/globals.css design tokens as HSL CSS variables, light and dark
```

## Marketing routes

| Route | Page |
| --- | --- |
| `/` | Home |
| `/features` | Features |
| `/how-it-works` | How it works |
| `/launch-check` | Launch Check |
| `/import-and-fix` | Import an app and fix it |
| `/pricing` | Plans, credit packs and comparison |
| `/blog`, `/blog/:slug` | Blog index and 3 posts |
| `/about`, `/contact`, `/faq` | About, contact form, searchable FAQ |
| `/status` | Public status page: each part's state, 90 days of uptime bars (hover a day; a table under each), open and past incidents. Refreshes every minute |
| `/legal/terms`, `/legal/privacy`, `/legal/refunds` | Draft legal pages |
| `*` | 404 with search |

## Web app routes (base path `/app`)

| Route | Screen | Phase |
| --- | --- | --- |
| `/app/login`, `/app/signup` | Log in, sign up (email or mock Google/GitHub) | B1 |
| `/app/forgot-password`, `/app/verify-email` | Reset link, 6-digit code with resend timer | B1 |
| `/app/onboarding` | 3 skippable steps: goal, tools used, country and currency | B1 |
| `/app` | Dashboard: quick actions, usage, recent projects and checks, checklist, activity | B1 |
| `/app/projects` | Search, filters, sort, grid/list, rename, duplicate, export, delete | B1 |
| `/app/new` | Prompt box, attachments, plan-first, platform, credit estimate | B1 |
| `/app/templates` | 12 templates by category, preview, use template | B1 |
| `/app/projects/:id` | Builder: chat, preview, code, database, Launch Check, console, versions, publish | B2 |
| `/app/import` | Import wizard: source, connect, analyze, result | B3 |
| `/app/checks` | All Launch Checks, filters, re-scan, run new check | B3 |
| `/app/projects/:id/check/:scanId` | Full report: score, categories, findings, fix drawer, history, badge | B3 |
| `/app/billing`, `/app/billing/checkout` | Plan, usage meters, add-ons, change plan, invoices (PDF download), automatic renewal, billing details (with state for GST), cancel flow | B4 |
| `/app/settings?tab=...` | profile, team, integrations, secrets, notifications, security, appearance, danger | B4 |
| `/app/help`, `/app/help?article=...` | Help articles, feedback, contact support, status | B4 |
| Notifications drawer | Bell in the top bar: All / Unread, grouped by day, deep links | B4 |

Unauthenticated users are sent to `/app/login`. Mock sign-in: any email with a password of 8+ characters. Any 6-digit verification code works except `000000`. The session is a localStorage flag (`sr-session`) plus the user held in memory. Mock data changes (new, renamed, deleted projects) persist in localStorage under `sr-mock-db-v1`; delete that key to reset.

App shortcuts: `Ctrl/⌘ + K` opens the command palette, `?` shows the shortcut list.

### Builder workspace (B2)

- Each project's builder state (chat, files, preview HTML, versions, logs) is saved in localStorage under `sr-builder-v1-<projectId>`.
- The mock AI recognises: "add a contact form", "change the colors", "add payment", "turn on row-level security", "fix this error". Anything else gets a generic edit. Plan mode lists steps and changes nothing.
- Shortcuts: `Ctrl/⌘ + 1..5` switch Preview, Code, Database, Launch Check, Console. `Ctrl/⌘ + S` saves the open file. `Enter` sends, `Shift + Enter` adds a new line.
- Monaco is bundled locally (no CDN) in `src/features/builder/code/` and loads only when the Code tab opens. The Database tab is also lazy-loaded.
- The dev switch has "Crash preview (builder)" to test the error card, the overlay and the console's Fix with AI.
- Panel sizes are remembered (`builder-layout` in localStorage).
- **Project instructions** (scroll icon in the builder top bar, or "Set instructions" in the tips): a short note the AI follows on every message, saved per project. A chip above the chat box shows when they are on.
- **First-time tips** are pinned above the chat until "Got it" (stored as `sr-builder-tips-done`); the lightbulb in the top bar brings them back.
- **Start from a screenshot** on New app: drop, paste (Ctrl + V) or choose an image. The note is optional. The image is shrunk to a small thumbnail, saved with the project and shown as the first chat message; the mock picks the closest starter design and names the app from the file name.
- **Ask AI** in visual edit sends the selected element to the chat box.
- **The preview is sandboxed** (`features/builder/preview-bridge.ts`). The project's code runs in a frame without `allow-same-origin`, so it has no access to Pebblo's page, storage or API, even when a teammate or an imported repo put something nasty in it. Visual edit, and errors shown in the Console tab, go through `postMessage` to a small script added to the top of the previewed page (never saved into the project). Messages from the frame are treated as untrusted: the builder only shows a toolbar or saves HTML it asked for. Generated apps get in-memory `localStorage`, `sessionStorage` and cookies in the preview, cleared on each reload. Never add `allow-same-origin` to `PREVIEW_SANDBOX`.
- Builder credits come from the same account balance as the top bar and Billing.

### Import, Launch Check and fixes (B3)

- Scans and findings persist in localStorage under `sr-mock-launch-v2`. Delete it to reset.
- Seed data: Kirana Online Shop has two scans (54, then 71), Glow Salon Booking one (78) and Portfolio one (91), built from the 12 mock findings in `src/mocks/launch/`.
- Scans run in the background (`src/features/launch-check/scan-runner.ts`). Leaving the page does not stop them; a toast and a notification arrive when they finish. A full page reload stops a running scan, and it shows as failed.
- Score rules: fixing or ignoring a finding adds 8 (critical), 5 (high), 3 (medium) or 1 (low) points. Any open critical finding caps the score at 84, so the Launch-ready badge needs 85+ and zero critical findings.
- Fixes open a mock pull request for imported projects and "Apply to project" (with Undo, plus a new builder version) for projects built here.
- Test hooks: the "Three packages are outdated" fix fails on its first try (shows the failure state); a repository link containing "broken" fails the import analysis; the dev switch's Error state makes scans fail.

### Billing, settings, notifications and help (B4)

- Billing, team, integrations, secrets and settings persist in localStorage under `sr-mock-account-v1`. Read notifications are stored there too.
- **Mock checkout** (`src/features/billing/CheckoutDialog.tsx`) is clearly labelled and collects no card details. The provider label follows the currency (INR: Razorpay, USD: Stripe). The UPI ID `fail@upi` (or the dev switch's Error state) shows a declined payment. In API mode the server prices each purchase; INR opens Razorpay Checkout's own window and USD goes to Stripe's hosted page (`services/http/checkout.ts`). The app never shows card fields. Coming back from Stripe to `/app/billing/checkout?order=…` confirms the payment. With the backend on `PAYMENTS_PROVIDER=mock`, the same form as mock mode is used, but the server records the order and invoice.
- GST: 18% on INR (the server's `GST_PERCENT`), split into CGST + SGST or IGST on the invoice PDF by state. The GSTIN must match the chosen state. Confirm tax rules with your CA before launch.
- Plan changes: upgrades go through checkout; downgrades take effect at renewal (the server keeps them as a scheduled change; Billing shows "Moves to … on …" and a "Keep …" button). Cancel is two steps with "Keep my plan" as the default and "Pause instead" as an option.
- Automatic renewal (`features/billing/AutoRenewCard.tsx`): owners save a card or UPI AutoPay mandate (Razorpay's window, or Stripe's page, which returns to `/app/billing?autopay=…`). The card shows the method, the next charge, a failed or pending charge, and the ₹15,000 limit for INR renewals. In mock mode the UPI ID `fail@upi` is refused.
- Secrets reveal behind a confirm and hide again after 10 seconds. Keys must be UPPER_SNAKE_CASE.
- Notification toggles save at once with an optimistic update and roll back on error.
- Appearance: Compact density shrinks the root font size; Reduce motion turns off animations (the OS setting is also respected).
- The credits banner shows at 80% (amber) and 100% (red) of builder credits, and can be hidden for the rest of the day. The dev switch's "Low credits (85%)" toggles it.
- **Status page editor** (`/app/status`, `src/features/status/StatusAdminPage.tsx`): only for staff (`user.staff`, set by the server from `STAFF_EMAILS`), who also get a "Status page" sidebar link. Post an incident (title, impact, status, affected parts, first update), post updates, resolve, or delete a mistaken post.
- Scan notifications arrive 20 seconds after a scan finishes (realtime simulation); the toast is immediate.

## Environment variables

Copy `.env.example` to `.env`. These are read at build time. In production the Docker image (`Dockerfile`, Caddy with `Caddyfile`) sets them from build arguments, with `VITE_USE_MOCKS=false`. It is built by `deploy/compose.yml` in [pebblo-backend](https://github.com/mrtdofficial11/pebblo-backend); see its `deploy/README.md`.

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_USE_MOCKS` | `true` | Use the mock service layer |
| `VITE_APP_URL` | `/app` | Where Start, Log in and Import buttons point |
| `VITE_SITE_URL` | `https://pebblo.app` | Canonical and Open Graph URLs; also rewritten into `robots.txt` and `sitemap.xml` at build time |
| `VITE_CONTACT_EMAIL` | `hello@pebblo.app` | Contact address on the contact page and legal pages |
| `VITE_SENTRY_DSN` | empty | Error tracking. When set, Sentry is loaded as a separate file after start-up; emails and tokens are removed from reports (`lib/error-tracking.ts`) |
| `VITE_RELEASE` | empty | The deployed version, shown with errors |
| `VITE_APPS_DOMAIN` | `pebblo.app` | Domain for published apps (`name.<domain>`), preview links and the custom-domain CNAME target |

## Things to change before launch

- Prices and limits: `src/config/plans.ts` (credit numbers are placeholders).
- Announcement bar text: `src/config/site.ts`.
- Testimonials: add real, permitted quotes to `src/config/testimonials.ts`. The section stays hidden while it is empty.
- Legal text in `src/content/legal.ts`, the refund and data-retention answers in `src/content/faq.ts`: drafts, have a lawyer review them.
- Social links in `src/components/layout/Footer.tsx` are placeholders.
- `public/sitemap.xml`, `public/robots.txt` and the Open Graph image use a placeholder domain and image.

## Mock services and swapping in the real API

Components never call `fetch` or read mock data directly. Each domain has a file in `src/services` that exports an interface and an implementation:

```ts
export interface MarketingService {
  joinWaitlist(email: string, opts?: { source?: string; website?: string }): Promise<{ ok: true }>;
  sendContact(input: { name: string; email: string; message: string }): Promise<{ ticketId: string }>;
}
```

| Service | File | Main methods |
| --- | --- | --- |
| `MarketingService` | `marketing.service.ts` | `joinWaitlist`, `sendContact` |
| `AuthService` | `auth.service.ts` | `login`, `signup`, `loginWithProvider`, `logout`, `requestPasswordReset`, `verifyEmail`, `saveOnboarding`, `getCurrentUser` |
| `ProjectService` | `project.service.ts` | `list`, `get`, `create`, `rename`, `update`, `duplicate`, `remove`, `exportZip`, `recentPrompts` |
| `TemplateService`, `ActivityService`, `UsageService`, `WorkspaceService` | `workspace.service.ts` | templates; activity, notifications, `notify`, `markRead`, `recentScans`; usage; workspaces |
| `BuilderService` | `builder.service.ts` | `getState`, `saveState`, `sendMessage` (async generator that streams the reply), `getMessages`, `getFiles`, `saveFile`, `createFile`, `deleteFile`, `getVersions`, `restoreVersion`, `addExternalVersion` |
| `DatabaseService`, `PublishService`, `GitHubService`, `ShareService` | `workspace-tools.service.ts` | Supabase connect and tables; subdomain check, domain verify, publish, unpublish; GitHub connect, link, sync; share link, invite |
| `ScanService` | `scan.service.ts` | `listScans`, `getScan`, `startScan`, `run`, `ignoreFinding`, `setFindingStatus`, `setPublicLink` |
| `FixService` | `fix.service.ts` | `generateFix`, `openPullRequest`, `applyFix` |
| `ImportService` | `import.service.ts` | `listRepos`, `analyze`, `joinWaitlist` |
| `BillingService` | `billing.service.ts` | `getUsage`, `getSubscription`, `changePlan`, `cancel`, `pause`, `resume`, `listInvoices`, `getPaymentMethod`, `getBillingDetails`, `saveBillingDetails`, `addOn` |
| `CheckoutService` | `checkout.service.ts` | `createOrder`, `confirmPayment`, and in API mode `payWithGateway`, `waitForPayment` |
| `SettingsService` | `settings.service.ts` | profile, password, workspace, members, integrations, env vars, notification prefs, two-factor, sessions, appearance, export, delete |
| `HelpService` | `help.service.ts` | `listArticles`, `getArticle` (articles ship with the app in `src/content/help-articles.ts`), `sendFeedback`, `contactSupport` (uploads the attached files, then sends the message; mock mode only returns a reference) |
| `StatusService` | `status.service.ts` | `page`, `get` (one line for Help), `createIncident`, `addUpdate`, `deleteIncident`. Mock mode makes up 90 days of history and keeps incidents in memory |

Components reach them through TanStack Query hooks (`src/features/app/queries.ts`, `src/features/launch-check/queries.ts`, `src/features/billing/queries.ts`).

Mock implementations wait 300-900 ms (`src/mocks/latency.ts`). In development, the flask button at the bottom left forces loading, empty or error states on every screen, and can expire the session. It is not rendered in production builds.

### Running against the real backend

```bash
npm --prefix ../pebblo-backend run dev   # API on http://localhost:4000 (wherever you cloned pebblo-backend)
npm run dev:api                   # this app with VITE_USE_MOCKS=false (reads .env.api)
```

`npm run dev`, the unit tests and the e2e tests keep using the mocks.

`src/lib/api-client.ts` sends requests to `VITE_API_URL` with the session cookie, turns `{ error: { code, message } }`
into an `ApiError` whose message is safe to show, and marks the session expired on a 401.
The HTTP implementations live in `src/services/http/`; each service file picks one with `USE_MOCKS`.

| Service | In API mode |
| --- | --- |
| Auth, projects, workspaces, activity, billing, usage | Real API |
| Builder | Real API: the workspace is saved on the server and AI replies come from Claude through the backend, which charges the credits. The prompt typed on the New app page is sent as the first request. Visual edit still runs in the browser. The Database tab, the GitHub button, the Share menu and teammates' avatars are hidden (see Feature flags) |
| Settings | Real API for profile, password, workspace name, team, sessions, logins, notifications, appearance, two-factor, data export, workspace deletion and account deletion. Secrets and integrations other than GitHub are hidden (see Feature flags) |
| Launch Check | Real API: scans run on the server against the builder's saved code; findings, ignores, share links and weekly re-scans are stored there; Export PDF downloads the report from the server |
| AI fixes | Real API: Claude writes the fix, the server tests it against the Launch Check rules, and applying saves a builder version. Uses the plan's AI fixes, not builder credits. Pull requests for imported apps are not built yet |
| Import | Real API: GitHub repos (private ones after connecting GitHub), public GitLab projects and zip uploads. The code is stored on the server for Launch Check and AI fixes. Step details are what the server found |
| Integrations | GitHub is real (OAuth sign-in, needs `GITHUB_CLIENT_ID`/`SECRET` on the backend); the others are hidden |
| AI fixes on GitHub projects | Opened as real pull requests on a `pebblo/fix-…` branch |
| Checkout | Real API: server-priced orders, Razorpay (INR) and Stripe (USD) when the backend has keys, numbered GST invoices, automatic renewal on a saved card or UPI AutoPay, and a "Renewal due" banner with Pay when a renewal is not paid |
| Publishing | Real API: subdomain names checked by the server, deploys served by the backend (`http://<name>.localhost:4000` locally), custom domains with server-issued DNS records and a real DNS check, "Earlier versions" with Restore in the publish dialog. Uploads (images, fonts, PDFs) in the Code tab's "Uploaded files" list, shown in the preview and published with the site, with each image's size (`services/assets.service.ts`; in mock mode they stay in memory) |
| Quick Check, contact form, waitlist | Real (`/public/*`, no sign-in) |
| Notifications (the bell) | Real API, checked every minute |
| Templates | Built into the app (`mocks/data`) |
| Google and GitHub sign-in | Hidden |
| Footer social links | Hidden while their address is `#`: set real URLs in `components/layout/Footer.tsx` |

When the backend adds an area, write `src/services/http/<area>.ts` with the same interface and switch the export.

The backend lives in [pebblo-backend](https://github.com/mrtdofficial11/pebblo-backend); its README lists every endpoint.

## Feature flags

`src/config/flags.ts`. The first four are off everywhere. The rest are features the backend does not have yet: they are on in mock mode (so the demo shows every screen) and off with the real API (`VITE_USE_MOCKS=false`). Turn one on once its API exists.

| Flag | What it turns on |
| --- | --- |
| `hindi` | Hindi in the language picker (Settings > Profile) and the translated app navigation from `src/i18n/hi.ts` |
| `nativeMobile` | The "Native mobile" platform option on New app |
| `coupons` | A coupon field in the mock checkout |
| `emergentImport` | Emergent as an import source (otherwise "Coming soon") |
| `socialSignIn` | "Continue with Google / GitHub" on log-in and sign-up |
| `builderGithub` | The builder's GitHub button and dialog |
| `supabase` | The builder's Database tab |
| `shareLinks` | The builder's Share menu |
| `projectSecrets` | Settings → Secrets. Off everywhere, demo included: published apps are static files, so a secret would be readable in the page. Turn on only with server-side app code |
| `moreIntegrations` | Supabase, Slack, GitLab, Razorpay and Stripe in Settings → Integrations (and the Slack notification column). Off everywhere, demo included |
| `whatsapp` | The WhatsApp column in notification settings |
| `presence` | Teammates' avatars and "editing" markers in the builder |

## Analytics

`trackEvent(name, props)` in `src/lib/analytics.ts` is a stub that logs in development. Key events: `project_created`, `import_started`, `scan_started`, `fix_opened`, `publish_clicked`, `upgrade_clicked`, plus CTA clicks, tab changes, pricing toggles, form submits and `checkout_success`.

## Known gaps

- All signed-in app text lives in `src/i18n/app/` (read it with `useStrings()` in components, `getStrings()` outside React). A full Hindi translation means filling `hi.ts` with the same keys; English is the fallback for any key left out.
- The marketing site (home, pricing, blog, legal, free check) stays English on purpose. Its copy is inline in `src/features/marketing` and `src/content`.
- Text that comes from the mock services (project names, findings, invoice rows, integration scopes, help articles) is server data and is not translated in the frontend.
- No list currently reaches 100 rows, so nothing is virtualized; the builder console is capped at 200 entries.
- The main JavaScript chunk is about 154 KB gzipped (it includes the English app strings). Monaco, Recharts, the app shell and every page load on demand.

## Removed: done-for-you services

Paid human services (Quick Fix, Launch Check service, Full Launch, Ask a person, help requests) are not offered for now. Their code has been deleted.

## Added after the competitor review

- **Free app check** (`/free-check`): paste a live address, get an outside-only score with no sign-up. `QuickCheckService` in `src/services/quick-check.service.ts`. The same address always gives the same mock result; an address containing "broken" fails. The home "Fix my app" box links here when someone pastes a site address instead of a GitHub link.
- **14 Launch Checks**: adds rate limits (login, OTP, forms) and server-side input checks (`src/mocks/launch/findings-abuse.ts`, category `abuse`). The scan store key moved to `sr-mock-launch-v2`.
- **Weekly re-scans** (Pro and Agency): a card on every report and a "Weekly" tag on the Launch Checks list. `RescanService` in `src/services/rescan.service.ts`.
- **Spending controls** (Billing, `#spending`): a monthly credit cap, a usage warning and "ask before big requests". The top bar, the low-credits banner and the builder all respect the cap. `getSpendControls` / `saveSpendControls` on `BillingService`.
- **Follow-ups while the AI works**: type and send during a reply. The message is noted on the running reply and runs next; "Run now" stops the current reply first. State lives in `followUps` in `src/features/builder/store.ts`.
- **Start from Figma**: the New app page accepts a `.fig` file or a Figma share link next to screenshots (`src/features/new-app/ScreenshotStart.tsx`). Projects record `startedFrom.kind = "figma"`.
- **GitLab and Slack**: GitLab is an import source (fixes become merge requests) and both are in Settings → Integrations. The Slack connection is listed and connects in the mock; nothing posts yet.
- **Teammates in the builder**: avatars in the builder top bar, a marker on files a teammate is editing, and a notice above the editor when you both have the same file open. `PresenceService` in `src/services/presence.service.ts`; the first active teammate on the Team page (Rohan Iyer in the seed) joins after 1.5 s and moves every 12 s. Remove him from the team and nobody appears.
