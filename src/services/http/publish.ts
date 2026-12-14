import { api } from "@/lib/api-client";
import type { DomainState, PublishService, SiteInfo } from "../workspace-tools.service";

const enc = encodeURIComponent;

/** Publishing through the server: it keeps each deploy, serves the app, and checks custom domains' DNS. */
export const httpPublishService: PublishService = {
  serverUpdatesProject: true,
  getSite: (projectId) => api.get<SiteInfo>(`/projects/${enc(projectId)}/site`),
  checkSubdomain: (name, projectId) => api.get<{ available: boolean; reason?: string }>(`/sites/subdomains/${enc(name)}${projectId ? `?projectId=${enc(projectId)}` : ""}`),
  connectDomain: (projectId, domain) => api.put<DomainState>(`/projects/${enc(projectId)}/domain`, { domain }),
  verifyDomain: (projectId) => api.post<DomainState>(`/projects/${enc(projectId)}/domain/verify`),
  async publish(projectId, target, onStep) {
    onStep(0);
    onStep(1);
    const site = await api.post<SiteInfo>(`/projects/${enc(projectId)}/publish`, target.kind === "sub" ? { target: "subdomain", subdomain: target.subdomain } : { target: "custom" });
    onStep(2);
    onStep(3);
    return { url: site.url! };
  },
  async unpublish(projectId) {
    await api.post(`/projects/${enc(projectId)}/unpublish`);
  },
  rollback: (projectId, deployId) => api.post<SiteInfo>(`/projects/${enc(projectId)}/deploys/${enc(deployId)}/rollback`),
};
