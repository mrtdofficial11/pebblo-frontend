import { TemplateArtwork } from "@/components/app/TemplateArtwork";
import { appUrl, cn } from "@/lib/utils";
import { savePendingStart } from "@/lib/pending-start";
import { trackEvent } from "@/lib/analytics";

/** Sample apps from the starter designs, each with the kind of prompt that makes it. */
const ideas: { templateId: string; prompt: string; tilt: string }[] = [
  { templateId: "t_booking", prompt: "A booking page for my salon", tilt: "-rotate-2" },
  { templateId: "t_shop", prompt: "A shop for my handmade candles", tilt: "rotate-1" },
  { templateId: "t_restaurant", prompt: "A café menu with WhatsApp orders", tilt: "-rotate-1" },
  { templateId: "t_admin", prompt: "Show this week's orders and revenue", tilt: "rotate-2" },
  { templateId: "t_portfolio", prompt: "A portfolio for my photography", tilt: "-rotate-2" },
  { templateId: "t_courses", prompt: "Sell my online yoga classes", tilt: "rotate-1" },
];

export function IdeasShowcase() {
  const start = (prompt: string) => {
    savePendingStart({ kind: "build", text: prompt });
    trackEvent("cta_click", { cta: "idea_card", prompt });
    const signedIn = localStorage.getItem("sr-session") === "1";
    window.location.assign(appUrl(signedIn ? "/new" : "/signup"));
  };

  return (
    <section aria-labelledby="ideas-heading" className="relative overflow-hidden pb-20 pt-4 sm:pb-28">
      <div className="container text-center">
        <h2 id="ideas-heading" className="text-balance text-2xl font-bold tracking-[-0.04em] sm:text-3xl">
          Start from an idea like these
        </h2>
        <p className="mt-2 text-muted-foreground">Sample apps made from one sentence. Click one to start with it.</p>
      </div>
      <ul className="mt-10 grid grid-cols-2 gap-4 px-4 sm:gap-6 md:grid-cols-3 lg:mx-auto lg:max-w-6xl lg:px-8">
        {ideas.map((idea, i) => (
          <li key={idea.templateId} className={cn("group", i >= 4 && "hidden md:block")}>
            <button
              type="button"
              onClick={() => start(idea.prompt)}
              className={cn(
                "idea-card relative block w-full text-left transition-transform duration-300 ease-out hover:-translate-y-1 hover:rotate-0 focus-visible:rotate-0",
                idea.tilt,
              )}
            >
              <span className="idea-bubble mb-2 inline-flex max-w-full items-center gap-1.5 rounded-pill border bg-background px-3 py-1.5 text-xs font-medium shadow-sm">
                <span className="size-1.5 shrink-0 rounded-full bg-accent" aria-hidden />
                <span className="truncate">{idea.prompt}</span>
              </span>
              <span className="block overflow-hidden rounded-2xl border bg-background shadow-soft">
                <span className="flex h-6 items-center gap-1 border-b bg-surface px-3" aria-hidden>
                  <i className="size-1.5 rounded-full bg-muted-foreground/30" />
                  <i className="size-1.5 rounded-full bg-muted-foreground/30" />
                  <i className="size-1.5 rounded-full bg-muted-foreground/30" />
                </span>
                <TemplateArtwork templateId={idea.templateId} className="aspect-[1.4]" />
              </span>
              <span className="sr-only">Start with: {idea.prompt}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
