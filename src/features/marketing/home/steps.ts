import { MessageSquareText, Rocket, ScanSearch, SlidersHorizontal, type LucideIcon } from "lucide-react";

export const howSteps: { icon: LucideIcon; title: string; body: string; detail: string }[] = [
  {
    icon: MessageSquareText,
    title: "Describe or import",
    body: "Type what you want to build, or connect the repo of an app you already have.",
    detail:
      "Start from a sentence, a template or an existing GitHub repository. Imports ask for read-only access, and we detect the framework, database, login and payment code for you.",
  },
  {
    icon: SlidersHorizontal,
    title: "Preview and refine",
    body: "Watch a live preview update as you chat. Edit visually or in code.",
    detail:
      "Chat on one side, preview and code on the other. Switch between desktop, tablet and phone sizes, click any element to change it, and roll back to any earlier version.",
  },
  {
    icon: ScanSearch,
    title: "Run Launch Check",
    body: "Scan for exposed keys, open tables, unverified payments and more.",
    detail:
      "Launch Check runs 14 automated checks and gives you a score out of 100, with each problem explained in plain English: what is wrong, why it matters and how to fix it.",
  },
  {
    icon: Rocket,
    title: "Fix and publish",
    body: "Fix with AI as a pull request you review. Then go live.",
    detail:
      "Each fix shows a diff and a risk level before anything changes. Imported apps get pull requests; apps built here get a new version. Then publish to a free subdomain or your own domain.",
  },
];
