import type {
  ActivityEvent,
  AppNotification,
  Project,
  RecentPrompt,
  Template,
  User,
  Workspace,
} from "@/types";
import { isoMinutesAgo } from "./latency";

export const mockUser: User = {
  id: "u_aarav",
  name: "Aarav Mehta",
  email: "aarav@example.com",
  plan: "pro",
  currency: "INR",
};

export const mockWorkspaces: Workspace[] = [
  { id: "ws_main", name: "Aarav's workspace" },
  { id: "ws_clients", name: "Client projects" },
];

export const mockProjects: Project[] = [
  {
    id: "p_glow",
    name: "Glow Salon Booking",
    workspaceId: "ws_main",
    source: "built",
    status: "live",
    latestScore: 78,
    liveUrl: "https://glow-salon.pebblo.app",
    updatedAt: isoMinutesAgo(45),
    supabase: { projectRef: "glow-salon", connected: true },
  },
  {
    id: "p_kirana",
    name: "Kirana Online Shop",
    workspaceId: "ws_main",
    source: "lovable",
    status: "needs_attention",
    latestScore: 71,
    updatedAt: isoMinutesAgo(60 * 5),
    github: { repo: "aarav/kirana-shop", sync: "behind" },
  },
  {
    id: "p_portfolio",
    name: "Portfolio",
    workspaceId: "ws_main",
    source: "built",
    status: "live",
    latestScore: 91,
    liveUrl: "https://aarav.pebblo.app",
    updatedAt: isoMinutesAgo(60 * 26),
  },
  {
    id: "p_team",
    name: "Team Dashboard",
    workspaceId: "ws_main",
    source: "built",
    status: "draft",
    updatedAt: isoMinutesAgo(60 * 72),
  },
];



export const mockActivity: ActivityEvent[] = [
  { id: "a1", kind: "scan_finished", text: "Launch Check finished on Kirana Online Shop: 54/100, 2 critical", projectId: "p_kirana", at: isoMinutesAgo(60 * 5) },
  { id: "a2", kind: "fix_pr_opened", text: "Fix pull request #12 opened: verify Razorpay webhook signature", projectId: "p_kirana", at: isoMinutesAgo(60 * 6) },
  { id: "a3", kind: "published", text: "Glow Salon Booking published to glow-salon.pebblo.app", projectId: "p_glow", at: isoMinutesAgo(60 * 20) },
  { id: "a4", kind: "scan_finished", text: "Launch Check finished on Glow Salon Booking: 78/100", projectId: "p_glow", at: isoMinutesAgo(60 * 30) },
  { id: "a5", kind: "imported", text: "Kirana Online Shop imported from Lovable", projectId: "p_kirana", at: isoMinutesAgo(60 * 40) },
  { id: "a6", kind: "scan_finished", text: "Launch Check finished on Portfolio: 91/100", projectId: "p_portfolio", at: isoMinutesAgo(60 * 50) },
  { id: "a7", kind: "credits_low", text: "You have used 70% of this month's builder credits", at: isoMinutesAgo(60 * 70) },
  { id: "a8", kind: "project_created", text: "Team Dashboard created from a prompt", projectId: "p_team", at: isoMinutesAgo(60 * 72) },
];

export const mockNotifications: AppNotification[] = [
  { id: "n1", text: "Launch Check finished on Kirana Online Shop", href: "/app/checks", read: false, at: isoMinutesAgo(60 * 5) },
  { id: "n2", text: "Fix pull request #12 is ready for review", href: "/app/projects/p_kirana", read: false, at: isoMinutesAgo(60 * 6) },
  { id: "n3", text: "Glow Salon Booking is live", href: "/app/projects/p_glow", read: true, at: isoMinutesAgo(60 * 20) },
  { id: "n4", text: "Weekly re-scan scheduled for Glow Salon Booking", href: "/app/checks", read: true, at: isoMinutesAgo(60 * 28) },
  { id: "n5", text: "70% of builder credits used this month", href: "/app/billing", read: true, at: isoMinutesAgo(60 * 70) },
  { id: "n6", text: "New: weekly re-scans are on for Pro plans", href: "/app/checks", read: true, at: isoMinutesAgo(60 * 96) },
];

export const mockRecentPrompts: RecentPrompt[] = [
  { id: "r1", text: "A booking app for my salon with UPI payments", at: isoMinutesAgo(60 * 80) },
  { id: "r2", text: "Admin dashboard for my team with tasks and weekly charts", at: isoMinutesAgo(60 * 72) },
  { id: "r3", text: "A personal portfolio with a projects grid and contact form", at: isoMinutesAgo(60 * 200) },
];

const t = (
  id: string,
  name: string,
  category: Template["category"],
  description: string,
  tags: string[],
  features: string[],
): Template => ({ id, name, category, description, tags, features, prompt: `${name}: ${description}` });

export const mockTemplates: Template[] = [
  t("t_booking", "Salon booking", "Business", "A calm salon website with service pricing and a demo booking form.", ["Booking", "Payments"], ["Three priced services", "Service and time selection", "Validated booking form", "Demo confirmation"]),
  t("t_shop", "Online shop", "Commerce", "An editorial storefront with illustrated products and an interactive shopping bag.", ["Shop", "Payments"], ["Illustrated product catalogue", "Interactive bag counter", "Product pricing", "Responsive storefront"]),
  t("t_portfolio", "Portfolio", "Personal", "A bold creative portfolio with selected work and case-study highlights.", ["Personal", "Content"], ["Selected project gallery", "Case-study highlights", "Custom graphic artwork", "Bold dark visual theme"]),
  t("t_admin", "Admin dashboard", "Internal tools", "A populated business overview with revenue charts and searchable orders.", ["Dashboard", "Auth"], ["Sample revenue metrics", "Searchable order table", "Weekly activity chart", "Order status badges"]),
  t("t_landing", "Landing page", "Business", "A focused product launch page with feature cards and a demo waitlist form.", ["Marketing"], ["Product hero", "Feature cards", "Validated demo waitlist", "Workspace illustration"]),
  t("t_form", "Form + database", "Internal tools", "A thoughtful project intake form with built-in validation and confirmation.", ["Forms", "Database"], ["Project brief fields", "Email validation", "Project type selector", "Demo submission confirmation"]),
  t("t_blog", "Blog", "Content", "An editorial journal with a featured story and curated article cards.", ["Content"], ["Featured article layout", "Article collection", "Category labels", "Reading-time metadata"]),
  t("t_directory", "Directory", "Content", "A searchable collection of local places with illustrated listing cards.", ["Search", "Content"], ["Instant listing search", "Illustrated place cards", "Location details", "Demo save interaction"]),
  t("t_restaurant", "Restaurant menu", "Business", "A seasonal restaurant website with a populated menu and demo order selection.", ["Food", "Ordering"], ["Priced seasonal menu", "Demo order counter", "Opening hours", "Custom food illustration"]),
  t("t_events", "Event tickets", "Commerce", "A bold event website with details, ticket tiers, and demo pass selection.", ["Events", "Payments"], ["Event date and location", "Three ticket tiers", "Demo pass selection", "Custom event artwork"]),
  t("t_crm", "Simple CRM", "Internal tools", "A populated sales pipeline with deal cards you can move between stages.", ["Sales", "Database"], ["Three-stage pipeline", "Six populated lead cards", "Move deals between stages", "Sample pipeline metrics"]),
  t("t_courses", "Course site", "Content", "A creative course catalogue with lesson details and sample progress tracking.", ["Education", "Payments"], ["Three populated courses", "Lesson counts and duration", "Sample lesson completion", "Interactive progress bars"]),
];
