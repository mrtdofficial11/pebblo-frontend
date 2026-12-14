import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "@/lib/toast";

/** After GitHub sign-in the server sends the browser back with ?github=connected|cancelled|failed. Shows it once. */
export function useGithubReturn(messages: Record<string, string>) {
  const [params, setParams] = useSearchParams();
  const result = params.get("github");
  useEffect(() => {
    if (!result) return;
    const text = messages[result];
    if (text) (result === "connected" ? toast.success : toast.error)(text);
    setParams((p) => (p.delete("github"), p), { replace: true });
    // Runs once per result; the messages object is static copy.
  }, [result]);
  return result;
}
