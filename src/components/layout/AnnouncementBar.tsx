import { Link } from "react-router-dom";
import { X } from "lucide-react";
import { site } from "@/config/site";
import { usePreferences } from "@/hooks/use-preferences";
import { t } from "@/i18n";

export function AnnouncementBar() {
  const { dismissedAnnouncement, dismissAnnouncement } = usePreferences();
  if (!site.announcement) return null;
  const { id, text, href, linkText } = site.announcement;
  if (dismissedAnnouncement === id) return null;

  return (
    <div className="bg-[#211c45] text-white">
      <div className="container flex min-h-10 items-center justify-center gap-3 py-2 text-center text-sm">
        <p>
          {text}{" "}
          <Link to={href} className="font-semibold underline underline-offset-4">
            {linkText}
          </Link>
        </p>
        <button
          type="button"
          onClick={() => dismissAnnouncement(id)}
          className="rounded-input p-1 hover:bg-white/15"
          aria-label={t.announcement.dismiss}
        >
          <X className="size-4" aria-hidden />
        </button>
      </div>
    </div>
  );
}
