# Follow-up prompts

```text
FOLLOW-UP PROMPTS (paste one at a time)

1. Polish: "Review the whole UI for visual consistency. Fix spacing on the 4px grid, align all card radii, make every button state (hover, focus, disabled, loading) consistent, and remove any placeholder text."

2. Responsive: "Test every route at 360, 768 and 1024 px. List anything that overflows or is hard to tap (targets under 44 px), then fix all of it."

3. Accessibility: "Audit against WCAG AA. Fix missing labels, contrast failures, focus order, focus traps in dialogs, and add aria-live to streaming chat and toasts. Report what you changed."

4. Performance: "Code-split every route, lazy-load Monaco and charts, add skeletons that match the final layout, and report bundle sizes before and after."

5. Service layer: "Check that no component calls fetch or reads mock data directly. Everything must go through src/services interfaces. Fix violations and list every service interface with its methods."

6. Copy: "Rewrite all user-facing copy to be short, plain and specific. Avoid hype and unverified claims. Keep Launch Check wording honest: automated checks reduce common risks and are not a full audit."

7. Backend swap: "Add an apiClient with base URL and auth header handling, and make each service pick the mock or real implementation from VITE_USE_MOCKS. Do not change any UI components."
```
