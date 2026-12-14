# Prompt B2: Builder workspace

```text
TASK (B2 of 4)
Build the builder workspace at /app/projects/:id. This is the most important screen: make it feel fast, calm and polished. Frontend only, mock services.

LAYOUT (desktop)
- Top bar (56 px): back arrow, editable project name (click to rename), status chip (Draft / Live / Needs attention), center: device switcher (Desktop, Tablet, Mobile) + address bar showing the preview URL with refresh and "Open in new tab"; right: Undo, Redo, Version history, GitHub status button, Share, and a primary "Publish" button.
- Below: two resizable panels (react-resizable-panels, sizes remembered): LEFT chat (default 32%), RIGHT workspace (68%). Collapse buttons on the divider.
- Right panel tabs: Preview, Code, Database, Launch Check, Console. Keyboard shortcuts: Cmd/Ctrl+1..5 switch tabs.
- Mobile (under 768 px): single column with a bottom segmented control (Chat | Preview | Code | More). Publish and version history live in a top-right menu.

CHAT PANEL
- Message list with user bubbles and AI messages. Auto-scroll with a "jump to latest" pill when scrolled up.
- AI message structure: streamed text; a collapsible "What I did" block listing steps with status icons (Planned, Created 3 files, Edited 2 files, Ran checks); file chips that open the file in the Code tab; a Copy button; thumbs up/down; Regenerate on the last message.
- Composer: autosize textarea, attach (image/file chips), mode switch "Plan | Build" (Plan only discusses and lists steps, costs fewer credits; show a "Build this plan" button after a plan), send button that becomes Stop while streaming, Enter to send and Shift+Enter for a new line.
- Credit estimate chip above the composer ("About 2 credits"), turning amber when the balance is low and showing a blocking "Out of credits" card with Upgrade and Buy credits buttons at zero. Never block silently.
- Suggested follow-up chips after each AI message ("Add a contact form", "Make the header sticky", "Add dark mode").
- Error-fix card: when the Console has a new error, show an inline card "Your preview hit an error" with the error text and a "Fix it" button (costs 1 credit, shown beforehand).
- A persistent subtle link at the bottom of the panel: "Need a person to look at this? Ask for help" (opens the help-request dialog from B3, placeholder until then).
- Mock AI: after sending, stream a plausible reply word by word (30-60 ms per word), append "What I did" steps one by one, then update the mock files and refresh the preview with a short fade. Also create 2-3 canned flows: "add a contact form", "change the colors", "add payment" (payment reply mentions Razorpay for INR and Stripe for USD and reminds the user to run Launch Check).

PREVIEW TAB
- A sandboxed iframe (srcdoc with a self-contained mock web app, such as a salon booking page) inside a device frame. Device switcher changes width (100%, 768 px, 390 px) with a smooth transition.
- States: Building (animated skeleton and progress text), Ready, Error (error overlay with "Fix with AI" and "View logs").
- "Visual edit" toggle: when on, hovering highlights elements; clicking selects one and shows a floating toolbar (edit text, change color from a small palette, change font size, delete). Changes update the mock HTML and add a version entry labelled "Visual edit".

CODE TAB
- Left: file tree (folders collapse, file icons by type, search box, right-click or kebab menu: New file, New folder, Rename, Delete). Right: Monaco editor with tabs (close, dirty dot), breadcrumb, language detection, minimap off by default, theme following app theme.
- Toggle "Show AI changes" renders an inline diff for files changed by the last AI step. Save with Cmd/Ctrl+S (mock), showing a "Saved" indicator and creating a version labelled "Manual edit".
- Banner: "You are editing code directly. Future AI edits will include your changes."
- Mock project files: package.json, index.html, src/main.tsx, src/App.tsx, src/components/BookingForm.tsx, src/lib/supabase.ts, src/lib/payments.ts, supabase/policies.sql, .env.example.

DATABASE TAB
- If not connected: a card "Connect your Supabase project" with steps and a "Connect" button (mock OAuth modal listing 2 projects to pick).
- If connected: left list of tables (bookings, customers, services, orders) with a row-level security badge (On = green, Off = red with warning icon), right: data grid with sorting, a "Schema" sub-tab (columns, types, keys) and a "Policies" sub-tab (list of policies; if RLS is off show a red callout "Anyone with your public key can read this table" and a "Fix with AI" button).
- Read-only grid; "Run SQL" is shown as disabled with tooltip "Coming soon".

LAUNCH CHECK TAB
- Compact summary: score ring, counts by severity, last scan time, "Run Launch Check" button (runs the mock scan with a progress list), and a "View full report" link to /app/projects/:id/check/:scanId (built in B3). Show "Not scanned yet" empty state with explanation.

CONSOLE TAB
- Log list with levels (info, warn, error), timestamps, source file link, filter chips and search, "Clear" button, "Fix with AI" button on errors. Auto-add a new error when the dev switch triggers one.

VERSION HISTORY (right drawer)
- Timeline of versions (AI edit, Manual edit, Visual edit, Restore) with time, short summary, and author avatar. Select two to compare (diff view). "Restore this version" with a confirm dialog and a toast with Undo. Current version marked.

PUBLISH DIALOG (multi-step)
1. Checks: shows latest Launch Check score. If there are critical findings, show a red warning "2 critical issues found" with buttons "Review issues" and "Publish anyway" (second requires ticking an acknowledgement checkbox). If not scanned, offer "Run Launch Check first (recommended)".
2. Domain: free subdomain (yourname.pebblo.app, with availability check and debounce) or custom domain (input + DNS record table with copy buttons and a "Verify" button showing pending/verified states).
3. Review: summary and "Publish" button -> progress steps (Building, Uploading, Securing, Live) -> success screen with live URL, copy button, QR code, and share buttons.
Project status becomes Live; header shows a green "Live" chip and a "View live site" link. Add "Unpublish" in the same dialog.

GITHUB DIALOG
- Not connected: "Connect GitHub" (mock OAuth). Connected: repo name field (create new or pick existing), sync status (Synced, Ahead, Behind), last sync time, "Sync now" and "Disconnect".

SHARE
- Popover with a view-only preview link toggle and invite-by-email (role: Viewer, Editor).

OTHER
- Autosave indicator in the top bar. Unsaved-changes warning on leaving. Handle a project that does not exist (friendly 404 with a link back).
- Services: BuilderService (sendMessage as an async generator for streaming, getMessages, getFiles, saveFile, createFile, deleteFile, getVersions, restoreVersion), PreviewService, DatabaseService, PublishService, GitHubService, ShareService.
- Performance: lazy-load Monaco and the Database tab; keep the chat responsive while the preview refreshes.

ACCEPTANCE (B2)
Sending a message streams a reply, edits mock files, and refreshes the preview; device switching, visual edit, code editing with save, version history with restore, the publish flow with a critical-issue warning, and the Supabase connect flow all work; the layout is usable on a phone; keyboard shortcuts work; no layout shift while panels resize.
```
