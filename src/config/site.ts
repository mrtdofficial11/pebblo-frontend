export const site = {
  name: "Pebblo",
  url: (import.meta.env.VITE_SITE_URL as string | undefined) || "https://pebblo.app",
  email: (import.meta.env.VITE_CONTACT_EMAIL as string | undefined) || "hello@pebblo.app",
  /** Domain that published apps and previews live under (myapp.<appsDomain>). */
  appsDomain: (import.meta.env.VITE_APPS_DOMAIN as string | undefined) || "pebblo.app",
  supportResponse: "We reply within one working day (IST).",
  /**
   * Bar at the top of the marketing site; null hides it. Only announce what the app really does:
   * an offer here must also be applied at checkout. Change the id to show a new one to people who
   * dismissed the last. Example: { id: "launch", text: "We are live.", href: "/pricing", linkText: "See pricing" }
   */
  announcement: null as { id: string; text: string; href: string; linkText: string } | null,
  /**
   * Company details used by the legal pages. Replace every [bracketed] value before launch: while any
   * remains, the legal pages show a "draft" notice. Keep them the same as SELLER_NAME and SELLER_ADDRESS
   * on the backend, which go on invoices.
   */
  legal: {
    entity: "[Registered company name, e.g. Example Technologies Private Limited]",
    address: "[Registered office address]",
    /** City whose courts handle disputes. */
    city: "[City, e.g. Chennai]",
    grievance: { name: "[Grievance Officer's full name]", email: "[grievance@your-domain]" },
    hosting: "[Hosting provider and region, e.g. Amazon Web Services, Mumbai]",
    database: "Supabase (database, Mumbai)",
    storage: "Cloudflare R2",
    emailProvider: "[Email provider, e.g. Resend]",
  },
  sourceTools: ["Lovable", "Bolt", "Replit", "Emergent", "Base44", "v0"],
};

/** True while any company detail in `site.legal` is still a [placeholder]. */
export const legalIsDraft = JSON.stringify(site.legal).includes('"[');
