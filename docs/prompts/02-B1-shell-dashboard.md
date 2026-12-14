# Prompt B1: App shell, sign-in, dashboard, projects, templates

```text
TASK (B1 of 4)
Build the application shell and first screens under the base path /app. Frontend only, mock services, foundation rules apply.

ROUTES
/app/login, /app/signup, /app/forgot-password, /app/verify-email, /app/onboarding
/app                Dashboard
/app/projects       Projects list
/app/new            New app (prompt box)
/app/templates      Template gallery
(Later prompts add /app/projects/:id, /app/import, /app/checks, /app/billing, /app/settings, /app/help.)
Unauthenticated users are redirected to /app/login. Auth is mocked: any email + password of 8+ characters works; "Continue with Google" and "Continue with GitHub" buttons log in a mock user. Store the session in memory plus localStorage flag. Include a "session expired" modal that can be triggered from the dev switch.

AUTH SCREENS
- Split layout: left form, right brand panel with a rotating one-line benefit ("Fixes arrive as pull requests you can review", "Pay in INR with UPI", "Export your code any time").
- Signup: name, email, password (strength meter), terms checkbox, OAuth buttons. Login: email, password, show/hide, forgot link. Forgot password: email -> success message. Verify email: 6-digit code input with resend timer.
- All forms use React Hook Form + Zod, inline errors, disabled submit while loading.

ONBOARDING (3 steps, skippable, progress bar)
1. "What do you want to do first?" cards: Build a new app / Import an app I already built / Both.
2. "Which tools have you used?" multi-select chips: Lovable, Bolt, Replit, Emergent, Base44, v0, Cursor, None yet.
3. "Where are you based?" country select + currency (defaults INR for India, else USD) + optional "What are you building?" textarea.
On finish, route to /app/new (Build), /app/import (Import) or /app (Both). Save answers to the mock user profile.

APP SHELL
- Left sidebar (collapsible to icons, remembered): logo, Home, Projects, New app (highlighted button), Import, Launch Checks, Templates, then at the bottom Billing, Settings, Help. Active item styling. Mobile: bottom tab bar with 5 items plus a "More" sheet.
- Top bar: workspace/project switcher, global search (opens command palette), credits meter (small ring + "142 credits", click goes to billing), notifications bell with unread dot (drawer added later), theme toggle, user menu (profile, settings, switch workspace, log out).
- Command palette (Cmd/Ctrl + K): search projects, jump to pages, actions (New app, Import app, Run Launch Check, Toggle theme). Keyboard shortcut help modal on "?".
- Global: toasts (sonner), error boundary with friendly fallback and "Report problem", offline banner, 404 inside the app, route-level code splitting with skeletons.

DASHBOARD (/app)
- Greeting with first name and one-line status ("2 projects need attention").
- Quick action cards: Build a new app, Import an app, Run a Launch Check.
- Plan and usage card: plan name, credits used/total (progress bar), scans, AI fixes left; "Upgrade" button.
- Recent projects (4 cards) and Recent Launch Checks (table: project, score pill, critical count, date, "View").
- "Launch-ready checklist" card with 6 checkable items (Run a Launch Check, Fix critical issues, Connect GitHub, Connect database, Add a custom domain, Publish) with progress percentage; items link to their screens.
- Activity feed (last 8 events: scan finished, fix PR opened, published, credits low).

PROJECTS (/app/projects)
- Header with search, filters (Built here / Imported; Status: Draft, Live, Needs attention), sort (Last edited, Name, Score), grid/list toggle, "New app" and "Import" buttons.
- Project card: thumbnail (generated gradient + icon), name, source badge (Built here, or the tool it was imported from), status chip, Launch Check score pill (or "Not scanned"), last edited, overflow menu: Open, Rename, Duplicate, Export ZIP, Delete (confirm dialog requiring the project name to be typed).
- Empty state with illustration and two buttons. Skeleton and error states. Pagination or infinite scroll for 24+ items.

NEW APP (/app/new)
- Centered large prompt box (autosize textarea) with placeholder cycling through examples, attach button (image, PDF, .txt; shows chips with remove), "Plan first" toggle, platform select (Web app, Mobile web app/PWA; "Native mobile - coming soon" disabled with tooltip), and a visible credit estimate ("About 3 credits").
- Template chips below: Booking site, Online shop, Portfolio, Admin dashboard, Landing page, Form + database, Blog, Directory. Clicking fills the prompt.
- Submit creates a mock project (random friendly name) and routes to /app/projects/:id (built in B2). If B2 is not built yet, show a "Builder coming next" placeholder page at that route.
- Below: "Recent prompts" list and a short tips accordion ("How to write a good prompt").

TEMPLATES (/app/templates)
- Category tabs, search, grid of 12 template cards (name, short description, tags, preview image placeholder). Card opens a preview modal (big image, feature list, "Use this template" button that creates a project with that name).

MOCK DATA (src/mocks)
- 1 user (name Aarav Mehta, plan Pro, currency INR), 4 projects: "Glow Salon Booking" (built here, Live, score 78), "Kirana Online Shop" (imported from Lovable, Needs attention, score 54), "Portfolio" (built here, Live, score 91), "Team Dashboard" (built here, Draft, not scanned).
- 12 templates, 8 activity events, 6 notifications.
- Services: AuthService, ProjectService, TemplateService, ActivityService, UsageService with interfaces in src/services and mock implementations.

ACCEPTANCE (B1)
Sign up -> onboarding -> dashboard works; sidebar, command palette and theme toggle work; projects can be searched, filtered, created, renamed, duplicated and deleted in mock state; every screen has loading, empty and error states; layout works from 360 px to 1536 px.
```
