import type { Currency, FileNode } from "@/types";
import { addSection, contactSection, nextAccent, paymentSection } from "./preview";

export interface MockReply {
  text: string;
  steps: string[];
  /** File edits: path -> new content (a new path creates the file). */
  edits: Record<string, string>;
  html?: (html: string) => string;
  suggestions: string[];
  credits: number;
  summary: string;
}

const file = (files: FileNode[], path: string) => files.find((f) => f.path === path)?.content ?? "";

const contactForm = `import { useState } from "react";

export function ContactForm() {
  const [sent, setSent] = useState(false);
  if (sent) return <p>Thanks! We will reply within a day.</p>;
  return (
    <form onSubmit={(e) => { e.preventDefault(); setSent(true); }}>
      <input required placeholder="Your name" />
      <input required placeholder="Phone or email" />
      <textarea rows={3} placeholder="Message" />
      <button>Send message</button>
    </form>
  );
}
`;

/** Pick a canned flow from the prompt. Plan mode only lists steps. */
export function mockReply(prompt: string, mode: "plan" | "build", files: FileNode[], currency: Currency): MockReply {
  const p = prompt.toLowerCase();

  if (mode === "plan") {
    return {
      text: `Here is how I would approach "${prompt.trim()}". Nothing has changed yet. Review the steps, then build when you are ready.\n\n1. Add the new section and its component.\n2. Connect it to the existing layout and styles.\n3. Save any data to your database with row-level security on.\n4. Run checks and refresh the preview.`,
      steps: ["Read the project", "Planned 4 steps"],
      edits: {},
      suggestions: ["Build this plan", "Make it simpler", "Add a step for tests"],
      credits: 1,
      summary: "Plan only",
    };
  }

  if (p.includes("contact")) {
    const app = file(files, "src/App.tsx")
      .replace('import { BookingForm } from "./components/BookingForm";', 'import { BookingForm } from "./components/BookingForm";\nimport { ContactForm } from "./components/ContactForm";')
      .replace("      <BookingForm services={services} />", "      <BookingForm services={services} />\n      <ContactForm />");
    return {
      text: "I added a contact form below the booking section. It asks for a name, a phone number or email, and a message, and shows a thank-you note after sending. It does not store messages yet; ask me to save them to your database when you are ready.",
      steps: ["Planned the change", "Created 1 file", "Edited 1 file", "Ran checks"],
      edits: { "src/components/ContactForm.tsx": contactForm, "src/App.tsx": app },
      html: (h) => addSection(h, contactSection, "contact"),
      suggestions: ["Save messages to the database", "Add a WhatsApp button", "Make the header sticky"],
      credits: 2,
      summary: "Added a contact form",
    };
  }

  if (p.includes("color") || p.includes("colour") || p.includes("theme")) {
    return {
      text: "I changed the accent colour across buttons, prices and the logo. The new colour keeps text readable against the background (WCAG AA contrast). Ask again to try the next colour in the palette.",
      steps: ["Planned the change", "Edited 1 file", "Ran checks"],
      edits: {},
      html: nextAccent,
      suggestions: ["Try another colour", "Add dark mode", "Use a rounder font"],
      credits: 1,
      summary: "Changed the accent colour",
    };
  }

  if (p.includes("pay")) {
    const provider = currency === "INR" ? "Razorpay (UPI, cards and netbanking)" : "Stripe (cards)";
    return {
      text: `I added a payment step using ${provider}. The secret key now lives in a server function, not in the browser, and the webhook checks the payment signature before marking an order as paid.\n\nBefore you take real money, run a Launch Check: it confirms your keys, webhooks and database rules are safe.`,
      steps: ["Planned the change", "Created 1 file", "Edited 2 files", "Ran checks"],
      edits: {
        "src/lib/payments.ts": `// Calls a server function; no secret keys in the browser.\nexport async function createOrder(amountPaise: number) {\n  const res = await fetch("/api/create-order", {\n    method: "POST",\n    headers: { "Content-Type": "application/json" },\n    body: JSON.stringify({ amountPaise }),\n  });\n  if (!res.ok) throw new Error("Could not start the payment.");\n  return res.json();\n}\n`,
        "api/verify-webhook.ts": `import crypto from "node:crypto";\n\nexport function verifySignature(body: string, signature: string, secret: string) {\n  const expected = crypto.createHmac("sha256", secret).update(body).digest("hex");\n  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));\n}\n`,
      },
      html: (h) => addSection(h, paymentSection, "pay"),
      suggestions: ["Run Launch Check", "Send a receipt by email", "Add a refund button"],
      credits: 3,
      summary: "Added payments",
    };
  }

  if (p.includes("row level") || p.includes("row-level") || p.includes("rls")) {
    return {
      text: "I turned on row-level security for the orders table and added two policies: customers can read and create only their own orders. Anyone with your public key can no longer read every order.",
      steps: ["Planned the change", "Edited 1 file", "Ran checks"],
      edits: {
        "supabase/policies.sql": file(files, "supabase/policies.sql").replace(
          "-- orders: row level security is OFF\nalter table public.orders disable row level security;",
          'alter table public.orders enable row level security;\n\ncreate policy "Customers read their own orders"\n  on public.orders for select using (auth.uid() = customer_id);\n\ncreate policy "Customers create their own orders"\n  on public.orders for insert with check (auth.uid() = customer_id);',
        ),
      },
      suggestions: ["Run Launch Check", "Check the other tables", "Add an admin role"],
      credits: 1,
      summary: "Turned on row-level security for orders",
    };
  }

  if (p.includes("error") || p.includes("fix")) {
    return {
      text: "The preview crashed because the booking form read services before they loaded. I added a loading state and a guard, so the page renders even when the list is empty.",
      steps: ["Read the error", "Edited 1 file", "Ran checks"],
      edits: {
        "src/components/BookingForm.tsx": file(files, "src/components/BookingForm.tsx").replace(
          "  const [service, setService] = useState(services[0].name);",
          '  const [service, setService] = useState(services[0]?.name ?? "");\n  if (services.length === 0) return <p>Loading services…</p>;',
        ),
      },
      suggestions: ["Add error reporting", "Show a friendly error page", "Run Launch Check"],
      credits: 1,
      summary: "Fixed the preview error",
    };
  }

  return {
    text: `Done. I updated the page for "${prompt.trim()}" and kept your existing layout and styles. Take a look at the preview, and tell me what to change next.`,
    steps: ["Planned the change", "Edited 1 file", "Ran checks"],
    edits: {
      "src/App.tsx": `${file(files, "src/App.tsx")}\n// Updated: ${prompt.trim().slice(0, 60)}\n`,
    },
    suggestions: ["Add a contact form", "Make the header sticky", "Add dark mode"],
    credits: 2,
    summary: prompt.trim().slice(0, 48),
  };
}
