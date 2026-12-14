import { site } from "@/config/site";
import { gstRegistered, sellsUsd } from "@/config/sales";

/**
 * The legal pages. Company details come from `site.legal` (config/site.ts); while any is still a
 * [placeholder], the pages show a "draft" notice. Have a lawyer review all of it before launch.
 */
export interface LegalDoc {
  slug: "terms" | "privacy" | "refunds" | "shipping";
  title: string;
  description: string;
  updated: string;
  sections: { heading: string; body: string }[];
}

const L = site.legal;
const company = `${L.entity}, ${L.address}`;

export const legalDocs: LegalDoc[] = [
  {
    slug: "terms",
    title: "Terms of Service",
    description: "The terms that apply when you use Pebblo.",
    updated: "2026-12-11",
    sections: [
      { heading: "1. Who we are", body: `Pebblo is run by ${company} ("we", "us"). Pebblo provides tools to build, import, check, fix and publish web applications. These terms are an agreement between you and us, and apply to the website, the app and any app you publish with it. By creating an account you accept them.` },
      { heading: "2. Who can use Pebblo", body: "You must be at least 18 years old and able to enter a binding contract. If you use Pebblo for a business, you accept these terms for that business and confirm you are allowed to do so." },
      { heading: "3. Your account and workspace", body: "Give accurate details and keep your password and two-factor codes safe. You are responsible for everything done in your account and in workspaces you own, including by people you invite. Tell us at once if you think someone else has accessed your account." },
      { heading: "4. Your content and code", body: "You own the apps, code and content you create or import. You give us the limited permission needed to store, scan, change (when you ask), host and show them, only to provide Pebblo to you. We do not claim ownership of anything you make." },
      { heading: "5. AI features", body: "The builder, AI fixes and parts of Launch Check use artificial intelligence. AI can make mistakes: generated code may contain bugs, security problems or content that is wrong. Review and test what the AI produces before you rely on it or publish it. You are responsible for the apps you publish and how you use AI output." },
      { heading: "6. Apps you publish and their users", body: "You are responsible for each app you publish, for what it says and does, and for the personal data it collects from its own users. For that data you decide what is collected and why, so you must give your users your own privacy notice and follow the law that applies to you. We host your app on your behalf." },
      { heading: "7. Acceptable use", body: `Do not use Pebblo to build, host or send anything unlawful, harmful or deceptive, including phishing, scams, malware, spam, content that sexually exploits children, or content that infringes others' rights. Do not attack, overload or probe other systems, try to get around plan limits, or resell Pebblo without our written agreement. Report an app that breaks these rules at ${site.url}/contact?topic=abuse.` },
      { heading: "8. Taking down apps and suspending accounts", body: "We may take down a published app, or suspend or close an account, that breaks these terms or the law, or when the law requires us to. We tell the owner why by email, unless the law or the safety of others stops us. A taken-down app cannot be published again. Paid plans are not refunded when this happens." },
      { heading: "9. Launch Check limits", body: "Launch Check is automated. It looks for common problems but is not a full security audit or penetration test, and a good score does not mean an app is free of vulnerabilities. Only check apps and sites you own or have permission to check." },
      { heading: "10. Plans, credits and payment", body: `Prices, credits and limits are shown on the pricing page. Paid plans are billed in advance and renew automatically at the end of each period until you cancel or turn off automatic renewal. Each plan's monthly builder credits, Launch Checks and AI fixes reset at the start of each period and unused ones do not carry over. Credits from a credit pack, and extra AI fixes you buy, are used after the plan's monthly allowance and stay until used while your account is open. Builder requests use credits based on how much work the AI does. ${gstRegistered ? "Prices exclude GST, which is added at checkout for payments in INR at the applicable rate" : "We are not registered under GST, so no GST is charged"}; payments are processed by ${sellsUsd ? "Razorpay (INR) and Stripe (USD)" : "Razorpay"}. We may change prices with at least 30 days' notice before your next renewal.` },
      { heading: "11. Refunds", body: `Payments are final and are not refunded, as set out in the Refund Policy at ${site.url}/legal/refunds, except where the law requires otherwise.` },
      { heading: "12. Third-party services", body: "Pebblo connects to services run by others, such as GitHub, payment providers and AI providers. Their own terms apply to your use of them, and we are not responsible for them." },
      { heading: "13. Availability and changes", body: "We work to keep Pebblo running and show its status at /status, but we do not promise it will always be available or error-free. We may change or stop features; if we stop Pebblo entirely we will give at least 30 days' notice so you can export your data." },
      { heading: "14. Ending your use", body: "You can cancel your plan or delete your account at any time from Settings. Download your data first with Settings → Danger zone → Export data; once an account is deleted it cannot be recovered." },
      { heading: "15. Disclaimers and liability", body: "Pebblo is provided \"as is\". To the extent the law allows, we are not liable for indirect or consequential losses, such as lost profits, revenue or data, and our total liability for any claim is limited to the amount you paid us in the 12 months before it. Nothing in these terms limits liability that cannot be limited by law." },
      { heading: "16. Law and disputes", body: `These terms are governed by the laws of India. The courts at ${L.city} have exclusive jurisdiction, subject to any rights you have under the consumer law of the country where you live.` },
      { heading: "17. Changes and contact", body: `We may update these terms. For material changes we email account owners at least 15 days before they take effect. Questions: ${site.email}. Postal address: ${company}.` },
    ],
  },
  {
    slug: "privacy",
    title: "Privacy Policy",
    description: "What we collect, why, who processes it, and your choices.",
    updated: "2026-12-11",
    sections: [
      { heading: "1. Who is responsible", body: `${company} decides how your personal data is used on Pebblo. Contact: ${site.email}. For complaints, see section 11 (Grievance Officer).` },
      { heading: "2. What we collect", body: `Account details: name, email, password (stored only as a secure hash) and two-factor settings. Workspace data: team members, roles and settings. Your projects: prompts you write, code you build or import, files you upload, Launch Check reports and published apps. Billing: plan, invoices and your billing name, address and GSTIN if you give them; card and UPI details are handled by ${sellsUsd ? "Razorpay or Stripe" : "Razorpay"} and never reach us, apart from a description such as the card brand and last four digits. Security and usage: sign-in history with IP address and device, session cookies, and error reports. Messages you send to support or through the contact form. Addresses you submit to the free Quick Check.` },
      { heading: "3. Why we use it", body: "To provide Pebblo (our contract with you): running your account, building, checking and publishing your apps, and sending emails you need, such as sign-up codes, receipts and renewal reminders. To keep it secure and prevent abuse (our legitimate interest and legal duty). To meet tax and accounting law, such as keeping invoices. With your consent: optional emails such as product news, which you can stop at any time." },
      { heading: "4. AI processing", body: "When you use the builder, AI fixes or Launch Check features that use AI, your prompt, the relevant code and project details are sent to Anthropic, PBC (the Claude models) to produce the answer. We use Anthropic's commercial API under terms that do not allow your data to be used to train its models. We do not use your code or prompts to train any AI model." },
      { heading: "5. Who processes data for us", body: `We share data only with providers that help run Pebblo, under contracts that require them to protect it: ${L.hosting} (servers); ${L.database}; ${L.storage} (stored files and encrypted backups); Anthropic (AI, see section 4); ${sellsUsd ? "Razorpay and Stripe" : "Razorpay"} (payments); ${L.emailProvider} (email delivery); Sentry (error reports, with passwords, keys and tokens removed); and GitHub or GitLab, only when you connect them. We do not sell personal data. We disclose data to authorities only when the law requires it.` },
      { heading: "6. International transfers", body: `Some providers, including Anthropic${sellsUsd ? ", Stripe" : ""} and Sentry, process data outside India, mainly in the United States. We use them only where Indian law allows transfers to that country, and with contracts that protect your data.` },
      { heading: "7. Cookies and local storage", body: "We use one essential cookie to keep you signed in, and your browser's local storage for preferences such as theme, currency and dismissed notices. We do not use analytics or advertising cookies. If we add analytics later, we will ask first and update this policy. Apps you publish may set their own cookies; their owners are responsible for them." },
      { heading: "8. How long we keep it", body: "Account and project data: while your account is open. When you delete a project, workspace or your account, it is removed from our live systems straight away, and from encrypted backups as they expire, within 12 months. Sessions end after 30 days without use. Notifications are deleted after 90 days. Invoices and payment records are kept for as long as Indian tax law requires (currently about 8 years), even after an account is deleted. Support messages are kept while needed to handle the request and for our records." },
      { heading: "9. Security", body: "Data is encrypted in transit (HTTPS). Access tokens for GitHub and other connections, two-factor secrets and backups are encrypted at rest. Passwords are hashed. Published apps run on a separate domain so they cannot read Pebblo's cookies. No system is perfectly secure; if a breach affects your personal data, we will tell you and the authorities as the law requires." },
      { heading: "10. Your rights", body: `You can see, correct, export and delete your data. Most of this is in Settings: Profile to correct details, Danger zone → Export data for a copy of everything, and Delete account to erase it. You can also withdraw consent, opt out of optional emails, and nominate someone to exercise your rights if you die or become unable to. For anything else write to ${site.email}; we reply within 30 days.` },
      { heading: "11. Grievance Officer", body: `If you have a concern about how we handle your data, contact our Grievance Officer: ${L.grievance.name}, ${L.grievance.email}, ${company}. We acknowledge complaints within 48 hours and aim to resolve them within 15 days. If you are not satisfied, you may complain to the Data Protection Board of India, or the data protection authority where you live.` },
      { heading: "12. Children", body: "Pebblo is for people aged 18 and over. We do not knowingly collect data from children. If you think a child has given us their data, write to us and we will delete it." },
      { heading: "13. Changes", body: "We may update this policy. For material changes we email account owners before they take effect, and the date at the top shows the latest version." },
    ],
  },
  {
    slug: "refunds",
    title: "Refund Policy",
    description: "All payments are final: there are no refunds once paid.",
    updated: "2026-12-10",
    sections: [
      { heading: "1. No refunds", body: "Every payment is final. Once a payment is made, it is not refunded, in full or in part. This covers plans, renewals (including automatic renewals), credit packs, extra AI fixes and the ₹1 payment that sets up UPI AutoPay or a saved card." },
      { heading: "2. Cancelling", body: "You can cancel a plan at any time from Billing. Cancelling stops future renewals, and you keep the plan until the period you paid for ends. Nothing is refunded for the rest of that period." },
      { heading: "3. Automatic renewal", body: "With automatic renewal on, each renewal is charged to your saved card or UPI AutoPay mandate. We email you 3 days before each charge. To stop a renewal, turn off automatic renewal or cancel the plan in Billing before the charge. A renewal that has been charged is not refunded." },
      { heading: "4. Downgrades", body: "A move to a cheaper plan takes effect at your next renewal. The difference for the current period is not refunded." },
      { heading: "5. Contact", body: `Questions about a payment? Write to ${site.email} with your invoice number.` },
    ],
  },
  {
    slug: "shipping",
    title: "Shipping and Delivery Policy",
    description: "Pebblo is an online service: nothing is shipped, and access starts as soon as payment is confirmed.",
    updated: "2026-12-11",
    sections: [
      { heading: "1. What you buy", body: "Pebblo is a software service used online. We do not sell or ship physical goods, and no delivery address is needed." },
      { heading: "2. When you get access", body: `A plan, credit pack or extra AI fixes are added to your workspace as soon as the payment provider confirms the payment, usually within a few seconds and almost always within a few minutes. You see the change in Billing, and a receipt with ${gstRegistered ? "a GST invoice" : "an invoice"} is emailed to the workspace owner.` },
      { heading: "3. Renewals", body: "With automatic renewal on, the next period starts as soon as the renewal payment is confirmed. Without it, pay the renewal from Billing before the grace period ends to keep your plan." },
      { heading: "4. Published apps", body: "Apps you publish are live at their address within seconds of publishing. Custom domains start working once their DNS records are found, which can take up to 48 hours depending on your domain provider." },
      { heading: "5. If something does not arrive", body: `If you were charged but your workspace did not change within 30 minutes, write to ${site.email} with the payment reference or invoice number. We check it with the payment provider and fix it within 2 working days.` },
    ],
  },
];
