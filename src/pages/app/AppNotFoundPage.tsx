import { Link } from "react-router-dom";
import { SearchX } from "lucide-react";
import { Seo } from "@/components/Seo";
import { Button } from "@/components/ui/button";
import { useStrings } from "@/i18n";

export function AppNotFoundPage({ what = "page" }: { what?: "page" | "project" }) {
  const nf = useStrings().shell.notFound;
  const project = what === "project";
  return (
    <div className="mx-auto max-w-md p-6 py-20 text-center">
      <Seo title={nf.seoTitle} description={nf.seoDesc} noindex />
      <SearchX className="mx-auto size-10 text-muted-foreground" aria-hidden />
      <h1 className="mt-4 text-2xl font-bold">{project ? nf.project : nf.page}</h1>
      <p className="mt-2 text-muted-foreground">
        {project ? nf.projectBody : nf.pageBody}
      </p>
      <Button className="mt-6" asChild>
        <Link to={what === "project" ? "/app/projects" : "/app"}>{project ? nf.backProjects : nf.backHome}</Link>
      </Button>
    </div>
  );
}
