import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { usePreferences } from "@/hooks/use-preferences";
import { trackEvent } from "@/lib/analytics";
import { t } from "@/i18n";

/** Both choices carry equal visual weight. Closing without a choice means essential only. */
export function CookieBanner() {
  const { cookieChoice, setCookieChoice } = usePreferences();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 600);
    return () => clearTimeout(timer);
  }, []);

  if (cookieChoice || !visible) return null;

  const choose = (choice: "all" | "essential") => {
    setCookieChoice(choice);
    trackEvent("cookie_choice", { choice });
  };

  return (
    <div
      role="region"
      aria-label={t.cookie.title}
      className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-md rounded-card border bg-background p-4 shadow-soft animate-in slide-in-from-bottom-4 sm:left-auto sm:right-4"
    >
      <p className="text-sm font-semibold">{t.cookie.title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{t.cookie.body}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button variant="secondary" size="sm" onClick={() => choose("essential")}>
          {t.cookie.essential}
        </Button>
        <Button variant="secondary" size="sm" onClick={() => choose("all")}>
          {t.cookie.accept}
        </Button>
      </div>
    </div>
  );
}
