import type { Category, Finding, FixPlan, Severity } from "@/types";
import { securityTemplates } from "./findings-security";
import { readinessTemplates } from "./findings-readiness";
import { abuseTemplates } from "./findings-abuse";

export interface FindingTemplate {
  key: string;
  category: Category;
  severity: Severity;
  title: string;
  explanation: string;
  why: string;
  howToFix: string;
  file?: string;
  line?: number;
  snippet?: string;
  fix: FixPlan;
}

/** The 14 realistic findings used by every mock scan. */
export const findingTemplates: FindingTemplate[] = [...securityTemplates, ...abuseTemplates, ...readinessTemplates];

export const templateByKey = (key: string) => findingTemplates.find((t) => t.key === key)!;

/** Finding ids are `${scanId}:${templateKey}`. */
export const templateKeyOf = (findingId: string) => findingId.split(":")[1];

export function makeFinding(scanId: string, key: string, status: Finding["status"] = "open"): Finding {
  const t = templateByKey(key);
  return {
    id: `${scanId}:${key}`,
    scanId,
    category: t.category,
    severity: t.severity,
    title: t.title,
    explanation: t.explanation,
    why: t.why,
    howToFix: t.howToFix,
    file: t.file,
    line: t.line,
    snippet: t.snippet,
    status,
  };
}
