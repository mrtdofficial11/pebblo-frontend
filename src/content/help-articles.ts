import type { HelpArticle } from "@/types";

const a = (id: string, category: HelpArticle["category"], title: string, summary: string, sections: [string, string][]): HelpArticle => ({
  id,
  category,
  title,
  summary,
  sections: sections.map(([heading, body]) => ({ heading, body })),
});

/** 12 mock help articles. */
export const helpArticles: HelpArticle[] = [
  a("first-app", "Getting started", "Build your first app", "Go from a prompt to a live preview in a few minutes.", [
    ["Write the prompt", "Say who the app is for and list the main screens. For example: a booking site for my salon with services, time slots and UPI payments."],
    ["Refine in chat", "Ask for one change at a time. Each message shows its credit cost before you send it."],
    ["Publish", "Use Publish in the top bar. A free pebblo.app address is ready in under a minute."],
  ]),
  a("credits", "Getting started", "How builder credits work", "What uses credits, and how to spend fewer.", [
    ["What costs credits", "Build messages cost 1 to 4 credits depending on size. Plan messages cost 1. Visual edits and code edits you make yourself are free."],
    ["Running low", "You see an amber warning at 80% and a clear stop at 100%. Your work is always saved."],
  ]),
  a("plan-mode", "Getting started", "Plan first, then build", "Use Plan mode to agree on the steps before spending build credits.", [
    ["When to use it", "Use Plan mode for bigger changes like adding payments or accounts. Review the steps, then press Build this plan."],
  ]),
  a("import-github", "Importing apps", "Import an app from GitHub", "Connect a repository with read-only access.", [
    ["Connect", "Paste the repository link or connect GitHub and pick the repo. We only ask for read access."],
    ["What happens next", "We read the code, detect the framework, database and payments, and prepare a Launch Check."],
  ]),
  a("import-lovable", "Importing apps", "Import from Lovable, Bolt or v0", "Get your code into GitHub first, then import it here.", [
    ["Export to GitHub", "Most AI builders can sync to a GitHub repository from their settings. Push the latest version first."],
    ["Coming soon", "Emergent and Base44 imports are being verified. Join the waitlist from the import screen."],
  ]),
  a("import-zip", "Importing apps", "Upload a ZIP instead", "For apps that are not on GitHub.", [
    ["Prepare the file", "Zip the project folder without node_modules or build output. The limit is 100 MB."],
  ]),
  a("score", "Launch Check", "How the Launch Check score works", "A score out of 100, weighted by how much harm each problem can do.", [
    ["The score", "Each open finding lowers the score by its severity. Open critical findings keep the score below 85."],
    ["Launch-ready", "Reach 85 or more with zero critical findings to unlock the Launch-ready badge."],
    ["Honest limits", "Automated checks reduce common risks. They are not a replacement for a full security audit."],
  ]),
  a("fixes", "Launch Check", "Fix with AI and pull requests", "How fixes reach your code safely.", [
    ["Imported apps", "Fixes arrive as pull requests on your repository. Review and merge them when you are ready."],
    ["Apps built here", "Fixes are applied as a new version you can undo from version history."],
  ]),
  a("ignore", "Launch Check", "Ignoring a finding", "When it is fine to ignore, and how it affects the score.", [
    ["When to ignore", "Ignore findings that do not apply, like test-only data. Write a reason so your team knows why."],
  ]),
  a("plans", "Billing", "Plans, upgrades and cancelling", "Change plans any time; cancelling keeps access until the period ends.", [
    ["Upgrading", "You are charged the difference for the rest of the current period."],
    ["Cancelling", "Your plan stays active until the renewal date. You can pause instead if you need a break."],
  ]),
  a("gst", "Billing", "GST and invoices", "Add a GSTIN so invoices carry it.", [
    ["Adding a GSTIN", "Open Billing, then Billing details, and enter your 15-character GSTIN. New invoices include it."],
  ]),
  a("domains", "Publishing", "Connect a custom domain", "Point your domain at Pebblo with two DNS records.", [
    ["Add the records", "Add the CNAME and TXT records shown in the publish dialog at your domain provider."],
    ["Verify", "Press Verify. DNS changes can take up to an hour to show."],
  ]),
];
