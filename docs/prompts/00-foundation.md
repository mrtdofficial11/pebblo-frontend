# Foundation prompt (paste first, every session)

```text
ROLE
You are a senior frontend engineer and product designer. Build the FRONTEND ONLY for a product called "Pebblo" (working name). Do not build any backend. Every data call goes through a typed service layer that returns mock data, so a real backend can replace it later without changing the UI.

PRODUCT
Pebblo is an AI app builder. A user describes an app in chat, sees a live preview, and publishes it. Users can also import an app built in another tool (Lovable, Bolt, Replit, Emergent, Base44, v0 or any GitHub repo), run a "Launch Check" (security, database rules, payments, deployment and app-store readiness), and let AI open fixes as pull requests. Prices are shown in INR and USD.

TECH STACK
- React 18 + TypeScript (strict) + Vite
- Tailwind CSS + shadcn/ui (Radix primitives) + lucide-react icons
- React Router v6, TanStack Query, Zustand for UI state
- React Hook Form + Zod for forms and validation
- @monaco-editor/react (code editor), react-resizable-panels (split panes), sonner (toasts), date-fns, framer-motion (light use only)
- No other heavy libraries without a clear reason

FOLDER STRUCTURE
src/
  app/            routes, layouts, providers
  components/ui/  shadcn primitives
  components/     shared components
  features/       one folder per feature (builder, launch-check, projects, billing, settings, auth)
  services/       typed service interfaces + mock implementations (one file per domain)
  mocks/          mock data + fake latency helpers
  types/          shared TypeScript types
  lib/            utils (formatCurrency, cn, date helpers)
  i18n/en.ts      ALL user-facing strings (so Hindi can be added later)

MOCK DATA RULES
- Every service function is async, returns typed data, and waits a random 300-900 ms.
- A dev-only switch (bottom-left, hidden in production build) can force loading, empty, and error states on any screen.
- Chat replies stream word by word to simulate AI output.
- No real network calls, no real keys, no real payments. Use VITE_USE_MOCKS=true.

DESIGN SYSTEM
- Style: clean, modern, confident. Generous whitespace, soft shadows, rounded corners (radius 12px for cards, 8px for inputs, 999px for pills).
- Light and dark themes, switchable, default follows the system. Define colors as CSS variables (HSL) in globals.css:
  - primary: indigo #4F46E5; primary-foreground white
  - accent: teal #14B8A6
  - background / surface / border / muted: neutral slate scale
  - severity colors: critical #DC2626, high #EA580C, medium #D97706, low #2563EB, pass #16A34A
- Fonts: Inter for UI, JetBrains Mono for code. Type scale: 12/14/16/18/20/24/30/36/48/60.
- Spacing on a 4px grid. Max content width 1200px on marketing pages.
- Motion: 150-250 ms ease-out. Respect prefers-reduced-motion.
- Every interactive element has a visible focus ring.
- Do not copy any existing brand's logo, mascot, gradients or exact layout.

QUALITY RULES
- Fully responsive: 360, 768, 1024, 1280, 1536 px. Test mobile first.
- Accessible: semantic HTML, labels on every input, aria for custom widgets, keyboard navigation, WCAG AA contrast.
- Every screen has loading (skeleton), empty, error (with retry), and success states.
- Real, specific copy everywhere. No lorem ipsum, no "Feature 1".
- Currency helper: formatCurrency(amount, "INR" | "USD") using Intl.NumberFormat (en-IN for INR, en-US for USD).
- Pricing and plan data live in one config file (src/config/plans.ts) so prices can change without touching components.
- No console errors or TypeScript errors. Small components, no file over 300 lines.
- Add a short README listing routes, env vars, and how to swap mocks for the real API.
```
