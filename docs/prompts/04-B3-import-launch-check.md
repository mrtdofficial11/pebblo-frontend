# Prompt B3: Import, Launch Check report, AI fixes, human help

```text
TASK (B3 of 4)
Build the import flow, the Launch Check experience, the AI fix flow, and the human help requests. Frontend only, mock services.

ROUTES
/app/import                          Import wizard
/app/checks                          All Launch Checks (across projects)
/app/projects/:id/check/:scanId      Full report
/app/help-requests                   Done-for-you orders (list)
/app/help-requests/:orderId          Order detail with message thread

IMPORT WIZARD (/app/import), 4 steps with a stepper
1. SOURCE: cards for GitHub repository, ZIP upload, Lovable, Bolt, Replit, v0, Cursor / Claude Code repo, Emergent (badge "Coming soon"), Base44 (badge "Coming soon"). Coming-soon cards open a tooltip: "Export support is being verified. Join the waitlist." with an email field.
2. CONNECT: for GitHub - a repo URL field with validation, plus a "Connect GitHub" button that opens a mock repo picker (search, 6 repos with last-updated dates, private/public badge). For ZIP - drag-and-drop zone (accepts .zip, max 100 MB, shows file name, size, remove). For tool-specific sources - a short tab "How to get your code out" with generic placeholder steps ("Connect the project to GitHub from its settings, then paste the repository link") and a note "Instructions per tool will be verified before launch".
   Privacy box: "We ask for read-only access. You can revoke it any time. We do not change your live app."
3. ANALYZE: a live progress list that ticks through: Reading files, Detecting framework, Finding database and auth, Finding payment code, Reading environment files, Preparing checks. Each line shows a spinner, then a check, with an expandable detail ("Found: React + Vite, Supabase client, Razorpay SDK"). Cancel button. Error state ("We could not read this repository") with fix tips.
4. RESULT: summary cards (Framework, Database, Auth, Payments, Files, Lines of code), a "What we found" list, and two buttons: "Run Launch Check" (primary) and "Open in builder". Creates a project with source badge.

LAUNCH CHECKS LIST (/app/checks)
- Table of scans: project, source badge, score pill, critical/high/medium/low counts, status (Running, Completed, Failed), date, "View", and "Re-scan". Filters by project and date range, sort by score. Empty state with "Run your first check". A "Run new check" button opens a modal to pick a project (or import one).

RUN STATE
- When a scan runs, show a full-width progress view with 7 categories (Secrets, Database rules, Login protection, Payments, Security headers, Packages, Deploy and store readiness). Each shows queued, running, done with the number of findings found so far. Total time estimate. Leaving the page does not cancel it; a toast and a notification arrive when finished.

FULL REPORT (/app/projects/:id/check/:scanId)
1. Header: project name, scan date, duration, "Re-scan" button, "Export PDF" (mock download), "Share report" (public read-only link toggle), compare-with-previous select.
2. Score section: large ring (0-100) with grade label (Needs work / Fair / Good / Launch-ready), delta since last scan ("+12"), category score bars (Security, Database, Payments, Deploy, Performance, SEO, Store readiness), and counts by severity.
3. Primary actions: "Fix all critical with AI" (shows total credit cost and a confirm dialog), "Ask a person to fix" (opens help dialog).
4. Findings list with filters (Category, Severity, Status: Open / Fixed / Ignored), search, and sort by severity or file. Each finding is an expandable card:
   - severity pill, category tag, title, file path and line (monospace, copy button)
   - "What is wrong" in plain English, "Why it matters", "How to fix", and a code snippet with highlighted lines
   - buttons: Fix with AI, Mark as ignored (modal asking for a reason, recorded), Ask a person, Copy details
   - status transitions animate (Open -> Fixed)
5. History: a line chart (Recharts) of scores over time with points per scan; clicking a point opens that scan.
6. "Launch-ready" badge section: when score is 85 or higher with zero critical findings, show a badge preview and an embed snippet with a copy button. Otherwise show what is still needed ("Fix 2 critical issues to unlock").
7. Honest footer: "Automated checks reduce common risks. They are not a replacement for a full security audit."

FIX DRAWER (right side sheet, opens from any "Fix with AI")
- Steps with a progress indicator: Understanding the issue -> Writing the fix -> Testing -> Ready.
- Shows: plain-English explanation of the change, risk level (Low / Medium / High) with reason, files touched, estimated credit cost, and a side-by-side diff (react-diff-viewer style or custom) with line numbers.
- Buttons depend on project source: for imported projects "Open pull request" (shows a mock PR card with number, title, branch, status Open, link, "Check status"); for built-here projects "Apply to project" (creates a version and updates the preview). Always offer "Copy patch" and "Discard".
- After success, the related finding changes to Fixed and the score updates after a quick "Re-checking..." state. Show a success toast with Undo for "Apply to project".
- Failure state: "We could not produce a safe fix" with "Ask a person" and "Try again" (credits not charged).
- Batch mode for "Fix all critical": a queue list with per-item status, pause and cancel.

MOCK FINDINGS (12, realistic, across categories)
Critical: "Row-level security is off on table 'orders'" (Database); "Secret key found in src/lib/payments.ts" (Secrets).
High: "Razorpay webhook does not verify the signature" (Payments); "Admin page opens without login" (Login protection); "Anyone can read all 'customers' rows" (Database).
Medium: "No Content-Security-Policy header"; "CORS allows every origin"; ".env file is reachable from the live site" (mark High if you prefer); "Three packages are outdated with known issues (mock data)".
Low: "Missing alt text on 6 images" (SEO); "No sitemap" (SEO); "App icon sizes missing for the Play Store" (Store readiness).
Provide two scans for the imported project (score 54 -> later 71) and one for the Portfolio (score 91).

HUMAN HELP REQUESTS
- A reusable "Ask for help" dialog used from the builder, the report and findings: choose a package (Quick Fix, Launch Check service, Full Launch) with price in the user's currency, project select, textarea "What is broken or what do you need?", optional attachments, contact preference (email or WhatsApp number), delivery time shown, and a checkbox to share read-only access. Submit creates an order with a mock checkout step (see B4 for the payment sheet).
- /app/help-requests: table of orders with status chips (Requested, In progress, Waiting for you, Delivered), price, date. Detail page: status timeline, scope summary, message thread (user and "Pebblo team" messages with timestamps, attachments), deliverables list with download buttons when delivered, and a "Request changes" button.
- Services: ImportService, ScanService (startScan, getScan, listScans, ignoreFinding), FixService (generateFix, applyFix, openPullRequest), HelpOrderService.

ACCEPTANCE (B3)
A user can import a mock GitHub repo, watch the analysis, run a scan, read the report, open a fix, see a diff, open a mock PR, watch the score update, ignore a finding with a reason, and order a done-for-you fix. All screens have loading, empty and error states and work on mobile.
```
