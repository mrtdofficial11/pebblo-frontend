import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, URL } from "node:url";

/** public/robots.txt and sitemap.xml are written for https://pebblo.app; point them at VITE_SITE_URL in the build. */
function siteUrlInStaticFiles(siteUrl: string): Plugin {
  let outDir = "dist";
  return {
    name: "site-url-in-static-files",
    apply: "build",
    configResolved: (c) => void (outDir = c.build.outDir),
    writeBundle() {
      const to = siteUrl.replace(/\/$/, "");
      if (to === "https://pebblo.app") return;
      for (const file of ["robots.txt", "sitemap.xml"]) {
        const path = join(outDir, file);
        if (existsSync(path)) writeFileSync(path, readFileSync(path, "utf8").replaceAll("https://pebblo.app", to));
      }
    },
  };
}

/** The app's Content-Security-Policy, from Caddyfile, so `vite preview` (and the e2e tests) run under it. */
function appCsp(): string | undefined {
  const caddyfile = fileURLToPath(new URL("./Caddyfile", import.meta.url));
  if (!existsSync(caddyfile)) return undefined;
  return /header Content-Security-Policy "([^"]+)"/.exec(readFileSync(caddyfile, "utf8"))?.[1];
}

export default defineConfig(({ mode }) => {
  const csp = appCsp();
  const env = loadEnv(mode, process.cwd(), "VITE_");
  return {
    plugins: [react(), siteUrlInStaticFiles(env.VITE_SITE_URL || "https://pebblo.app")],
    resolve: {
      alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    },
    server: { port: 5173 },
    preview: { headers: csp ? { "Content-Security-Policy": csp } : {} },
  };
});
