import type { FindingTemplate } from "./findings";

/** Abuse findings: rate limits and input validation. */
export const abuseTemplates: FindingTemplate[] = [
  {
    key: "rate-limit-login",
    category: "abuse",
    severity: "high",
    title: "No rate limit on login and OTP requests",
    explanation: "The login and OTP routes accept unlimited attempts from the same person or IP address.",
    why: "Attackers can guess passwords without limit, and every OTP request sends an SMS you pay for.",
    howToFix: "Limit each IP and phone number to a few attempts per minute, and return 429 Too Many Requests after that.",
    file: "api/auth/send-otp.ts",
    line: 4,
    snippet: "export default async function handler(req, res) {\n  const { phone } = req.body;\n  await sendOtp(phone);\n  res.status(200).json({ ok: true });\n}",
    fix: {
      explanation: "Adds a limit of 5 OTP requests per phone number and IP address every 10 minutes.",
      risk: "low",
      riskReason: "Real users rarely hit the limit. Shared office networks may need a higher IP limit.",
      file: "api/auth/send-otp.ts",
      before: "export default async function handler(req, res) {\n  const { phone } = req.body;\n  await sendOtp(phone);\n  res.status(200).json({ ok: true });\n}",
      after:
        'import { rateLimit } from "../_rate-limit";\n\nconst limit = rateLimit({ max: 5, windowMinutes: 10 });\n\nexport default async function handler(req, res) {\n  const { phone } = req.body;\n  const ok = await limit.check([phone, req.headers["x-forwarded-for"]]);\n  if (!ok) return res.status(429).json({ error: "Too many attempts. Try again in a few minutes." });\n  await sendOtp(phone);\n  res.status(200).json({ ok: true });\n}',
      credits: 1,
    },
  },
  {
    key: "input-validation",
    category: "abuse",
    severity: "medium",
    title: "Order form data is saved without checks",
    explanation: "The create-order route saves whatever the browser sends, including price and quantity.",
    why: "Someone can edit the request to pay ₹1 for any product, or store very long text and scripts in your database.",
    howToFix: "Check every field on the server with a schema, and read prices from your database instead of the request.",
    file: "api/orders.ts",
    line: 6,
    snippet: 'export default async function handler(req, res) {\n  const order = req.body;\n  await db.from("orders").insert(order);\n  res.status(201).json(order);\n}',
    fix: {
      explanation: "Validates the order with a schema and looks up the real price on the server.",
      risk: "medium",
      riskReason: "Requests that sent extra or badly formed fields will now be rejected. Test checkout once after merging.",
      file: "api/orders.ts",
      before: 'export default async function handler(req, res) {\n  const order = req.body;\n  await db.from("orders").insert(order);\n  res.status(201).json(order);\n}',
      after:
        'import { z } from "zod";\n\nconst Order = z.object({\n  productId: z.string().uuid(),\n  quantity: z.number().int().min(1).max(20),\n  note: z.string().max(500).optional(),\n});\n\nexport default async function handler(req, res) {\n  const parsed = Order.safeParse(req.body);\n  if (!parsed.success) return res.status(400).json({ error: "Please check the order details." });\n  const { data: product } = await db.from("products").select("price").eq("id", parsed.data.productId).single();\n  const order = { ...parsed.data, amount: product.price * parsed.data.quantity };\n  await db.from("orders").insert(order);\n  res.status(201).json(order);\n}',
      credits: 1,
    },
  },
];
