import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

/** Wordmark plus a small geometric mark: a launch chevron over a dot. */
export function Logo({ className, to = "/" }: { className?: string; to?: string }) {
  return (
    <Link to={to} className={cn("inline-flex items-center gap-2 rounded-input font-bold tracking-tight", className)}>
      <svg viewBox="0 0 32 32" className="size-9 shadow-sm" aria-hidden>
        <rect width="32" height="32" rx="8" className="fill-primary" />
        <path d="M9 20l7-11 7 11h-4.5L16 16l-2.5 4z" fill="#fff" />
        <circle cx="16" cy="24" r="2" className="fill-accent" />
      </svg>
      <span className="text-xl tracking-[-0.045em]">Pebblo<span className="text-primary">.</span></span>
    </Link>
  );
}
