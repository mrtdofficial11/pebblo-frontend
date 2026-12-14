import type { Strings } from "@/i18n";
import {
  CreditCard,
  FolderKanban,
  Activity,
  HelpCircle,
  Home,
  Import,
  LayoutTemplate,
  Plus,
  ScanSearch,
  Settings,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  to: string;
  label: string;
  key: keyof Strings["appNav"];
  icon: LucideIcon;
  end?: boolean;
}

export const primaryNav: NavItem[] = [
  { to: "/app", label: "Home", key: "home", icon: Home, end: true },
  { to: "/app/projects", label: "Projects", key: "projects", icon: FolderKanban },
  { to: "/app/import", label: "Import", key: "import", icon: Import },
  { to: "/app/checks", label: "Launch Checks", key: "checks", icon: ScanSearch },
  { to: "/app/templates", label: "Templates", key: "templates", icon: LayoutTemplate },
];

export const newAppItem: NavItem = { to: "/app/new", label: "New app", key: "newApp", icon: Plus };

export const secondaryNav: NavItem[] = [
  { to: "/app/billing", label: "Billing", key: "billing", icon: CreditCard },
  { to: "/app/settings", label: "Settings", key: "settings", icon: Settings },
  { to: "/app/help", label: "Help", key: "help", icon: HelpCircle },
];

/** Only for staff (STAFF_EMAILS): post incidents on the public status page. */
export const staffNav: NavItem[] = [{ to: "/app/status", label: "Status page", key: "statusPage", icon: Activity }];

/** Mobile bottom bar: 4 items + "More". */
export const mobileTabs: NavItem[] = [primaryNav[0], primaryNav[1], newAppItem, primaryNav[3]];
export const mobileMore: NavItem[] = [primaryNav[2], primaryNav[4], ...secondaryNav];
