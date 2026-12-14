/**
 * Self-contained mock web app shown in the preview iframe (srcdoc).
 * Mock AI edits change this HTML through the markers below, so visual edits survive.
 */
export const ACCENT_RE = /--accent:\s*#[0-9a-fA-F]{6}/;
export const SECTIONS_END = "<!-- sections:end -->";

export function initialHtml(appName: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${appName}</title>
<style>
  :root { --accent: #7c3aed; --ink: #1f2937; --muted: #6b7280; --bg: #fdfcff; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: Inter, system-ui, sans-serif; color: var(--ink); background: var(--bg); }
  .nav { display: flex; justify-content: space-between; align-items: center; padding: 16px 24px; }
  .logo { font-weight: 800; font-size: 20px; color: var(--accent); }
  .nav a { color: var(--muted); text-decoration: none; margin-left: 16px; font-size: 14px; }
  .hero { padding: 48px 24px 32px; text-align: center; }
  .hero h1 { font-size: clamp(28px, 6vw, 48px); margin: 0 0 8px; }
  .hero p { color: var(--muted); margin: 0 0 24px; font-size: 18px; }
  .btn { display: inline-block; background: var(--accent); color: #fff; border: 0; border-radius: 10px; padding: 12px 20px; font-weight: 600; font-size: 15px; cursor: pointer; }
  .section { padding: 24px; max-width: 960px; margin: 0 auto; }
  .section h2 { font-size: 24px; margin: 0 0 16px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 16px; }
  .card { border: 1px solid #e5e7eb; border-radius: 12px; padding: 16px; background: #fff; }
  .card h3 { margin: 0 0 4px; font-size: 16px; }
  .price { color: var(--accent); font-weight: 700; }
  .slots { display: flex; flex-wrap: wrap; gap: 8px; }
  .slot { border: 1px solid #e5e7eb; border-radius: 999px; padding: 6px 14px; font-size: 14px; background: #fff; }
  .slot.on { border-color: var(--accent); color: var(--accent); }
  form { display: grid; gap: 12px; max-width: 420px; }
  input, textarea { border: 1px solid #d1d5db; border-radius: 8px; padding: 10px 12px; font: inherit; }
  footer { text-align: center; color: var(--muted); font-size: 13px; padding: 32px 24px; }
</style>
</head>
<body>
  <nav class="nav"><span class="logo">${appName}</span><span><a href="#services">Services</a><a href="#book">Book</a></span></nav>
  <header class="hero">
    <h1>Look your best, book in a minute</h1>
    <p>Haircuts, facials and more in the heart of the city.</p>
    <a class="btn" href="#book">Book a slot</a>
  </header>
  <section class="section" id="services">
    <h2>Services</h2>
    <div class="grid">
      <div class="card"><h3>Haircut</h3><p class="price">₹400</p></div>
      <div class="card"><h3>Facial</h3><p class="price">₹900</p></div>
      <div class="card"><h3>Manicure</h3><p class="price">₹500</p></div>
    </div>
  </section>
  <section class="section" id="book">
    <h2>Pick a time</h2>
    <div class="slots"><span class="slot">10:00</span><span class="slot on">11:30</span><span class="slot">14:00</span><span class="slot">16:30</span></div>
    <p style="margin-top:20px"><button class="btn">Confirm booking</button></p>
  </section>
  ${SECTIONS_END}
  <footer>© ${appName}. Built with Pebblo.</footer>
</body>
</html>`;
}

export const contactSection = `<section class="section" id="contact">
    <h2>Contact us</h2>
    <form><input placeholder="Your name" /><input placeholder="Phone or email" /><textarea rows="3" placeholder="Message"></textarea><button class="btn" type="button">Send message</button></form>
  </section>
  `;

export const paymentSection = `<section class="section" id="pay">
    <h2>Pay online</h2>
    <div class="card"><p>Pay securely with UPI, cards or netbanking.</p><button class="btn" type="button">Pay ₹400</button></div>
  </section>
  `;

export const palette = ["#7c3aed", "#0d9488", "#e11d48", "#2563eb", "#ea580c"];

/** Insert a section before the end marker (once). */
export function addSection(html: string, section: string, id: string) {
  if (html.includes(`id="${id}"`)) return html;
  return html.replace(SECTIONS_END, `${section}${SECTIONS_END}`);
}

export function nextAccent(html: string) {
  const current = html.match(ACCENT_RE)?.[0].split("#")[1]?.toLowerCase();
  const i = palette.findIndex((c) => c.slice(1) === current);
  const next = palette[(i + 1) % palette.length];
  return html.replace(ACCENT_RE, `--accent: ${next}`);
}
