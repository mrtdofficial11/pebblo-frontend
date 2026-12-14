import { gstRegistered, sellsUsd } from "@/config/sales";
import type { FaqItem } from "@/types";

/** The 10 core questions used on the home page and /faq. */
export const coreFaq: FaqItem[] = [
  {
    group: "Product",
    q: "What is Pebblo?",
    a: "Pebblo is an AI app builder. You describe an app, watch a live preview appear, and publish it. You can also bring an app you built in another tool, run a Launch Check on it, and get fixes for the problems it finds.",
  },
  {
    group: "Product",
    q: "Can I import an app I built in another tool?",
    a: "Yes. Connect the GitHub repository your tool exports to, or upload a ZIP. Apps from Lovable, Bolt, Replit and v0 work today; Emergent and Base44 support is still being verified, so those show as coming soon.",
  },
  {
    group: "Launch Check",
    q: "Do you change my live app?",
    a: "No. Every fix arrives as a pull request on your repository. You read it, test it and merge it when you are ready. Nothing touches your live app until you choose to deploy.",
  },
  {
    group: "Launch Check",
    q: "Is Launch Check a full security audit?",
    a: "No. Launch Check is an automated scan that catches common, costly mistakes such as exposed keys, open database tables and unverified payment webhooks. Automated checks reduce common risks; they are not a replacement for a full security audit by a specialist.",
  },
  {
    group: "Billing",
    q: "What do builder credits mean?",
    a: "Each message you send to the builder uses credits, depending on how much work it does. We show an estimate before you send, so you always know the cost. Planning-only messages cost less than building ones.",
  },
  {
    group: "Product",
    q: "Can I export my code?",
    a: "Yes, at any time. Sync your project to GitHub on Pro and Agency, or download a ZIP on any plan. The code is yours.",
  },
  {
    group: "Billing",
    q: "Which payment methods do you accept?",
    a: sellsUsd
      ? "In India we take UPI, cards and netbanking through Razorpay. Everywhere else we take cards through Stripe. Prices are shown in INR or USD based on where you are, and you can switch at any time."
      : "We take UPI, cards and netbanking through Razorpay. Prices are in Indian rupees (INR).",
  },
  {
    group: "Billing",
    q: "Do you offer refunds?",
    a: "No. All payments are final and are not refunded once paid, including renewals. You can cancel at any time to stop future renewals and keep your plan until the paid period ends. The refund policy page has the details.",
  },
  {
    group: "Privacy",
    q: "Is my code private and how is it stored?",
    a: "Your code is private to your workspace. We ask for read-only access when importing, store code encrypted at rest, and delete it within 30 days of you deleting a project. The final storage policy will be published before launch.",
  },
];

export const billingFaq: FaqItem[] = [
  {
    group: "Billing",
    q: "How does annual billing work?",
    a: "Annual plans charge 10 months up front and give you 12, so two months are free. You can switch between monthly and annual from billing settings.",
  },
  {
    group: "Billing",
    q: "What happens if I run out of credits?",
    a: "The builder stops and tells you, it never fails silently. You can buy a credit pack or wait for your monthly reset. Launch Check reports you already have stay available.",
  },
  {
    group: "Billing",
    q: "Do prices include GST?",
    a: gstRegistered
      ? "Prices exclude GST, which is added at checkout for payments in INR. Businesses can add their GSTIN in billing details so invoices carry it."
      : "No GST is added: Pebblo is not registered under GST yet, so the price you see is the price you pay.",
  },
  {
    group: "Billing",
    q: "Can I change or cancel my plan?",
    a: "Yes, any time. Upgrades charge the difference today. Cancelling keeps your plan until the end of the period you paid for.",
  },
  {
    group: "Billing",
    q: "Is there a free trial of paid plans?",
    a: "The Free plan is the trial: it includes a full Launch Check report and builder credits each month, with no card needed.",
  },
  {
    group: "Billing",
    q: "Can I pay by invoice?",
    a: "For Agency plans and custom needs, yes. Use the Talk to us link and we will set it up.",
  },
];

export const allFaq: FaqItem[] = [...coreFaq, ...billingFaq];
