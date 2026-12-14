import type { BlogPost } from "@/types";

const author = { name: "The Pebblo team", role: "Builders and reviewers" };

export const posts: BlogPost[] = [
  {
    slug: "why-ai-built-apps-break-in-production",
    title: "Why AI-built apps break in production",
    description: "The preview works, then real users arrive. Here are the five gaps we see most often, and how to close them.",
    date: "2026-11-12",
    readingMinutes: 6,
    author,
    tags: ["Launch", "Reliability"],
    sections: [
      {
        id: "preview-is-not-production",
        heading: "A preview is not production",
        paragraphs: [
          "AI builders are very good at producing something that runs on the happy path. A preview has one user, test data and a developer watching. Production has strangers, slow phones, flaky networks and people who type unexpected things.",
          "Most breakages are not exotic. They come from the same handful of gaps that the builder never had a reason to close.",
        ],
      },
      {
        id: "open-database",
        heading: "1. The database is open",
        paragraphs: [
          "Hosted databases like Supabase are reachable straight from the browser. That is safe only when row-level security is on and every table has a policy. Generated apps often skip this because the preview works without it.",
          "Check every table. If row-level security is off, anyone holding your public key, which is in your page source, can read the whole table.",
        ],
      },
      {
        id: "secrets-in-the-bundle",
        heading: "2. Secrets end up in the browser",
        paragraphs: [
          "A secret key used in front-end code is shipped to every visitor. Payment and email keys are the most common. Move them to server functions and environment variables, then rotate the old key.",
        ],
      },
      {
        id: "payments-trust",
        heading: "3. Payments are trusted without checks",
        paragraphs: [
          "Payment providers tell your app about successful payments with webhooks. If your app does not verify the webhook signature, anyone can send a fake success event.",
        ],
      },
      {
        id: "errors-nobody-sees",
        heading: "4. Errors that nobody sees",
        paragraphs: [
          "In preview you see the console. In production nobody does. Add basic error reporting and a friendly fallback screen so a single failure does not leave users on a blank page.",
        ],
      },
      {
        id: "the-fix-loop",
        heading: "5. The fix loop burns credits",
        paragraphs: [
          "When something breaks, asking the builder to fix it again and again can spend more than the app cost to build. Read the error, find the file, and make a small, specific request.",
          "Launch Check exists to find these gaps before your users do. It is automated, so it reduces common risks rather than replacing a full audit.",
        ],
      },
    ],
  },
  {
    slug: "supabase-row-level-security-plain-english",
    title: "Supabase row-level security in plain English",
    description: "What row-level security is, why your app probably needs it, and a policy you can copy for the most common case.",
    date: "2026-10-28",
    readingMinutes: 5,
    author,
    tags: ["Database", "Security"],
    sections: [
      {
        id: "what-it-is",
        heading: "What row-level security is",
        paragraphs: [
          "Row-level security (RLS) is a rule on each table that decides which rows a request can see or change. Without it, the table is open to anyone with your project's public key.",
          "Your public key is not a secret. It sits in your front-end code. That is fine by design, as long as RLS does the protecting.",
        ],
      },
      {
        id: "turn-it-on",
        heading: "Turn it on for every table",
        paragraphs: [
          "In the Supabase dashboard, open each table and enable row-level security. With RLS on and no policies, nobody can read the table. That is the safe starting point.",
        ],
      },
      {
        id: "own-rows",
        heading: "The most common policy: users see their own rows",
        paragraphs: [
          "Most apps need one rule: a signed-in user can read and change rows where the user_id column matches their own id. Write one policy for select and one for insert and update, both checking auth.uid() = user_id.",
          "Public data, like a product list, gets a separate read-only policy that allows everyone to select but nobody to change.",
        ],
      },
      {
        id: "test-it",
        heading: "Test it like a stranger",
        paragraphs: [
          "Open your app in a private window, signed out, and try to load data you should not see. Then sign in as a second test user and try again. If anything leaks, the policy is too loose.",
        ],
      },
    ],
  },
  {
    slug: "taking-your-app-to-the-play-store",
    title: "Taking your app to the Play Store",
    description: "A practical checklist for getting a web-built app accepted on Google Play the first time.",
    date: "2026-10-09",
    readingMinutes: 7,
    author,
    tags: ["Mobile", "Launch"],
    sections: [
      {
        id: "pick-the-route",
        heading: "Pick the route",
        paragraphs: [
          "A web app can reach the Play Store as a Trusted Web Activity or inside a native wrapper. Both need your site to work well on a phone and to load over HTTPS.",
        ],
      },
      {
        id: "assets",
        heading: "Get the assets right",
        paragraphs: [
          "Google asks for a 512 by 512 icon, a feature graphic, phone screenshots and a short and full description. Missing or blurry assets are a common reason for a slow review.",
        ],
      },
      {
        id: "privacy",
        heading: "Privacy policy and data safety",
        paragraphs: [
          "You need a public privacy policy link and an honest Data safety form that lists what you collect and why. If you use analytics or payments, declare them.",
        ],
      },
      {
        id: "testing-track",
        heading: "Use a testing track first",
        paragraphs: [
          "New developer accounts often need a closed test with real testers before production. Plan for it: recruit testers early and fix what they report.",
        ],
      },
      {
        id: "final-check",
        heading: "Run a final check",
        paragraphs: [
          "Before you submit, run Launch Check. Its store readiness checks look for missing icon sizes, privacy links and permissions that often cause rejections.",
        ],
      },
    ],
  },
];

export const getPost = (slug: string) => posts.find((p) => p.slug === slug);
