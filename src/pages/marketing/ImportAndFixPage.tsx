import { ArrowRight } from "lucide-react";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/primitives";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/overlays";
import { PageHero, Section, SectionHeader } from "@/components/marketing/basics";
import { FinalCta } from "@/features/marketing/home/ClosingSections";
import { appUrl } from "@/lib/utils";
import { trackEvent } from "@/lib/analytics";
import { t } from "@/i18n";

type Status = "Supported" | "Beta" | "Coming soon";
const tone: Record<Status, "pass" | "warn" | "neutral"> = { Supported: "pass", Beta: "warn", "Coming soon": "neutral" };

const sources: { name: string; how: string; status: Status; note?: string; steps: string[] }[] = [
  {
    name: "Lovable",
    how: "GitHub sync",
    status: "Supported",
    steps: ["Open your project settings and connect it to GitHub.", "Copy the repository link.", "Paste it into Pebblo's import screen."],
  },
  {
    name: "Bolt",
    how: "GitHub or ZIP",
    status: "Supported",
    steps: ["Push your project to GitHub, or download it as a ZIP.", "Choose GitHub or ZIP on the import screen.", "Paste the link or drop the file."],
  },
  {
    name: "Replit",
    how: "GitHub",
    status: "Supported",
    steps: ["Connect the Repl to a GitHub repository from its version control panel.", "Push your latest changes.", "Paste the repository link into Pebblo."],
  },
  {
    name: "v0",
    how: "GitHub or ZIP",
    status: "Beta",
    steps: ["Export your project to GitHub or download the code.", "Pick the matching source on the import screen.", "Check that all files were found in the summary."],
  },
  {
    name: "Cursor / Claude Code repos",
    how: "GitHub",
    status: "Supported",
    steps: ["Make sure your local repository is pushed to GitHub.", "Paste the repository link.", "Grant read-only access when asked."],
  },
  {
    name: "Any GitHub repo",
    how: "GitHub",
    status: "Supported",
    steps: ["Click Connect GitHub and pick the repository.", "Or paste a public repository link.", "We read the code; we never push without a pull request."],
  },
  {
    name: "ZIP upload",
    how: "Upload, up to 100 MB",
    status: "Supported",
    steps: ["Zip your project folder, leaving out node_modules.", "Drop the file on the import screen.", "We unpack it and start the analysis."],
  },
  {
    name: "Emergent",
    how: "To be confirmed",
    status: "Coming soon",
    note: "Export support being verified.",
    steps: ["Export support is being verified.", "Join the waitlist from the import screen to hear when it is ready."],
  },
  {
    name: "Base44",
    how: "To be confirmed",
    status: "Coming soon",
    note: "Export support being verified.",
    steps: ["Export support is being verified.", "Join the waitlist from the import screen to hear when it is ready."],
  },
];

function ImportCta() {
  return (
    <Button size="lg" asChild>
      <a href={appUrl("/import")} onClick={() => trackEvent("cta_click", { cta: "import_now" })}>
        {t.cta.importNow} <ArrowRight aria-hidden />
      </a>
    </Button>
  );
}

export default function ImportAndFixPage() {
  return (
    <>
      <Seo
        title="Import and fix an app from another tool | Pebblo"
        description="Bring an app built in Lovable, Bolt, Replit, v0 or any GitHub repo. We check it for security and payment problems and fix them as pull requests."
      />
      <PageHero
        eyebrow="Import & Fix"
        title="Bring the app you already built"
        intro="Keep your code and your work. We read it with read-only access, find what will break, and send fixes as pull requests."
      >
        <div className="flex justify-center">
          <ImportCta />
        </div>
      </PageHero>

      <Section>
        <SectionHeader eyebrow="Sources" title="Where you can import from" />
        <div className="relative overflow-x-auto rounded-card border">
          <table className="w-full text-sm">
            <caption className="sr-only">Supported import sources</caption>
            <thead className="bg-surface">
              <tr className="border-b">
                <th scope="col" className="p-4 text-left font-semibold">Source</th>
                <th scope="col" className="p-4 text-left font-semibold">How we import</th>
                <th scope="col" className="p-4 text-left font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {sources.map((s) => (
                <tr key={s.name} className="border-b last:border-0">
                  <th scope="row" className="p-4 text-left font-medium">{s.name}</th>
                  <td className="p-4 text-muted-foreground">{s.how}</td>
                  <td className="p-4">
                    <Badge tone={tone[s.status]}>{s.status}</Badge>
                    {s.note && <span className="ml-2 text-xs text-muted-foreground">{s.note}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section muted>
        <SectionHeader eyebrow="Step by step" title="How to get your code out" intro="Instructions per tool will be verified before launch." />
        <Tabs defaultValue={sources[0].name} className="mx-auto max-w-3xl">
          <TabsList aria-label="Import source" className="mb-4">
            {sources.map((s) => (
              <TabsTrigger key={s.name} value={s.name}>
                {s.name}
              </TabsTrigger>
            ))}
          </TabsList>
          {sources.map((s) => (
            <TabsContent key={s.name} value={s.name}>
              <Card className="p-6">
                <ol className="list-decimal space-y-2 pl-5">
                  {s.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </Card>
            </TabsContent>
          ))}
        </Tabs>
        <p className="mx-auto mt-6 max-w-3xl text-center text-sm text-muted-foreground">
          We ask for read-only access. You can revoke it any time. We do not change your live app.
        </p>
        <div className="mt-6 flex justify-center">
          <ImportCta />
        </div>
      </Section>
      <FinalCta />
    </>
  );
}
