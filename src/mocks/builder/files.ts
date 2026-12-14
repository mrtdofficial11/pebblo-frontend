import type { FileNode } from "@/types";

/** Mock source files for a salon booking app (the default builder project). */
export const languageOf = (path: string): string => {
  const ext = path.split(".").pop() ?? "";
  if (path.endsWith(".env.example")) return "ini";
  return (
    { ts: "typescript", tsx: "typescript", js: "javascript", json: "json", html: "html", css: "css", sql: "sql", md: "markdown" }[ext] ??
    "plaintext"
  );
};

const f = (path: string, content: string): FileNode => ({ path, content: content.trimStart(), language: languageOf(path) });

export const initialFiles = (appName: string): FileNode[] => [
  f(
    "package.json",
    `
{
  "name": "${appName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}",
  "private": true,
  "type": "module",
  "scripts": { "dev": "vite", "build": "vite build" },
  "dependencies": {
    "@supabase/supabase-js": "^2.45.0",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "razorpay": "^2.9.4"
  }
}
`,
  ),
  f(
    "index.html",
    `
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>${appName}</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`,
  ),
  f(
    "src/main.tsx",
    `
import { createRoot } from "react-dom/client";
import App from "./App";

createRoot(document.getElementById("root")!).render(<App />);
`,
  ),
  f(
    "src/App.tsx",
    `
import { BookingForm } from "./components/BookingForm";

const services = [
  { name: "Haircut", price: 400 },
  { name: "Facial", price: 900 },
  { name: "Manicure", price: 500 },
];

export default function App() {
  return (
    <main className="page">
      <header className="hero">
        <h1>${appName}</h1>
        <p>Book a slot in under a minute.</p>
      </header>
      <section className="services">
        {services.map((s) => (
          <article key={s.name} className="card">
            <h2>{s.name}</h2>
            <p>₹{s.price}</p>
          </article>
        ))}
      </section>
      <BookingForm services={services} />
    </main>
  );
}
`,
  ),
  f(
    "src/components/BookingForm.tsx",
    `
import { useState } from "react";
import { supabase } from "../lib/supabase";

export function BookingForm({ services }: { services: { name: string }[] }) {
  const [service, setService] = useState(services[0].name);
  const [slot, setSlot] = useState("11:30");

  async function book() {
    await supabase.from("bookings").insert({ service, slot });
    alert("Booked!");
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); book(); }}>
      <select value={service} onChange={(e) => setService(e.target.value)}>
        {services.map((s) => <option key={s.name}>{s.name}</option>)}
      </select>
      <input value={slot} onChange={(e) => setSlot(e.target.value)} />
      <button>Book now</button>
    </form>
  );
}
`,
  ),
  f(
    "src/lib/supabase.ts",
    `
import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
);
`,
  ),
  f(
    "src/lib/payments.ts",
    `
import Razorpay from "razorpay";

// TODO: move to the server. This key should never ship to the browser.
const razorpay = new Razorpay({
  key_id: "rzp_test_demo_key",
  key_secret: "demo_secret_do_not_use",
});

export async function createOrder(amountPaise: number) {
  return razorpay.orders.create({ amount: amountPaise, currency: "INR" });
}
`,
  ),
  f(
    "supabase/policies.sql",
    `
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references public.customers,
  service text not null,
  slot text not null
);

alter table public.bookings enable row level security;

create policy "Customers read their own bookings"
  on public.bookings for select
  using (auth.uid() = customer_id);

-- orders: row level security is OFF
alter table public.orders disable row level security;
`,
  ),
  f(
    ".env.example",
    `
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
RAZORPAY_KEY_SECRET=set-this-on-the-server-only
`,
  ),
];
