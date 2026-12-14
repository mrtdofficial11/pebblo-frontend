# Prompt B4: Billing, settings, notifications, help, final polish

```text
TASK (B4 of 4)
Build billing and usage, settings, notifications, help, and finish the polish. Frontend only. NEVER collect real card details: the checkout is a clearly labelled mock.

ROUTES
/app/billing, /app/billing/checkout (modal or page), /app/settings (tabs), /app/help, plus a notifications drawer.

BILLING (/app/billing)
- Current plan card: plan name, price in the user's currency, billing cycle, renewal date, buttons Change plan and Cancel.
- Usage meters (progress bars with numbers and reset date): builder credits, Launch Check scans, AI fixes, projects, team seats. Warning states at 80% (amber) and 100% (red) with a clear next action.
- "Add more" cards: Extra AI fix (INR 299 / USD 4 each, quantity stepper) and Credit packs (3 sizes, placeholder prices in config).
- Change plan modal: reuse the plan cards from src/config/plans.ts with the INR/USD and Monthly/Annual toggles, a proration note ("You will be charged the difference today"), and a confirm button.
- Invoices table: invoice number, date, amount, status (Paid, Failed, Refunded), download button (mock PDF), GST note placeholder.
- Payment method: shows "UPI (aarav@upi)" and a masked card as mock data, "Update" opens the mock checkout. Billing details form (name, company, GSTIN optional with format validation, address, country).
- Cancel flow: 2 steps (reason select + optional text, then confirmation showing what changes at period end), with a "Keep my plan" default button and a "Pause instead" alternative. No dark patterns.

MOCK CHECKOUT (modal)
- Header "Mock checkout - no real payment". Order summary (item, currency, amount, GST line placeholder, total). Tabs: UPI, Cards, Netbanking showing static placeholder UI (UPI ID field with format validation only, a card form that is visibly disabled with the note "Real card fields are provided by Razorpay or Stripe when connected"). Currency decides the provider label: INR -> "Razorpay", USD -> "Stripe".
- States: Processing, Success (receipt summary, "Go to dashboard"), Failed (reason, "Try again").
- Export a CheckoutService interface (createOrder, confirmPayment) ready for the real provider.

SETTINGS (/app/settings, vertical tabs on desktop, select on mobile)
1. Profile: avatar upload (preview), name, email (verify badge), password change, language (English; Hindi shown as "Coming soon"), currency, time zone.
2. Workspace and team: workspace name; members table (avatar, name, email, role, status); invite by email with role select (Owner, Admin, Editor, Viewer); change role; remove with confirm; pending invites with Resend and Revoke; seat usage vs plan.
3. Integrations: cards for GitHub, Supabase, Razorpay, Stripe, each with Connected/Not connected state, scopes shown in plain words, Connect and Disconnect (confirm), last-used time.
4. Secrets and environment variables (per project select): table with key, masked value, last updated, kebab menu (Reveal with confirm dialog and auto-hide after 10 seconds, Edit, Delete). Add variable dialog with validation (UPPER_SNAKE_CASE). Warning banner: "Never put secrets in your code. Store them here." A scan-aware callout appears if a secret is detected in code.
5. Notifications: toggles per event (scan finished, fix PR status, credits low, order updates, product news) by channel (in-app, email, WhatsApp placeholder).
6. Security: two-factor setup (mock QR + 6-digit code), active sessions list with Sign out buttons, login history.
7. Appearance: theme (System, Light, Dark), density (Comfortable, Compact), reduced motion toggle.
8. Danger zone: export all data (mock), delete workspace and delete account, each requiring typing a confirmation phrase.

NOTIFICATIONS DRAWER
- Bell opens a right drawer with tabs All / Unread, grouped by day, items with icon, text, time, and deep links (to a report, a PR, an order). Mark all read, per-item mark read, empty state. Realtime simulation: a new notification appears 20 seconds after a scan finishes (mock timer).

HELP (/app/help)
- Search box over a mock list of 12 help articles with categories (Getting started, Importing apps, Launch Check, Billing, Publishing). Article view with headings and a "Was this helpful?" widget. "Contact support" form (subject, message, attachments) and a status line ("All systems normal", from a mock StatusService). Link to the services page for done-for-you help.

GLOBAL POLISH
- Credits-low banner at the top of the app at 80% and 100% usage with an Upgrade button (dismissible per day).
- Consistent empty states with a small illustration, one-line explanation, and a primary action on every list.
- Skeletons that match final layouts, optimistic updates with rollback on error for rename, ignore finding and settings toggles.
- Confirm dialogs for every destructive action with the consequences stated.
- i18n: every string comes from src/i18n/en.ts; add a Hindi file with 20 translated sample strings and a language switch behind a feature flag.
- Feature flags in src/config/flags.ts (hindi, nativeMobile, coupons, emergentImport) used across the UI.
- Analytics: trackEvent(name, props) stub called for key actions (project_created, import_started, scan_started, fix_opened, publish_clicked, upgrade_clicked).
- Accessibility pass: focus order, aria-live for streaming chat and toasts, escape closes overlays, focus trap in dialogs, color is never the only signal (severity pills include text/icons).
- Performance pass: code-split all routes, lazy Monaco, memoize heavy lists, virtualize lists over 100 rows.
- README: routes table, env vars, feature flags, service interfaces list, and the exact steps to swap each mock service for a real API.

ACCEPTANCE (B4)
Users can see usage, change plan, add AI fixes, pass the mock checkout, manage team and secrets, connect and disconnect integrations, read notifications, search help, and every setting persists in mock state across reloads.
```
