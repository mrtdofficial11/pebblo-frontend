import { API_URL, USE_MOCKS, api } from "@/lib/api-client";
import { fakeLatency } from "@/mocks/latency";

/** A file uploaded into the project's public/ folder (images, fonts, PDFs). */
export interface ProjectAsset {
  path: string;
  /** Where the published site serves it, e.g. /images/logo.png. */
  sitePath: string;
  bytes: number;
  contentType: string;
  createdAt: string;
  /** For images the server could read. */
  width?: number;
  height?: number;
  /** Where the builder's preview can load it from. */
  url: string;
}

export interface AssetService {
  list(projectId: string): Promise<ProjectAsset[]>;
  upload(projectId: string, path: string, file: File): Promise<ProjectAsset>;
  remove(projectId: string, path: string): Promise<void>;
}

const enc = encodeURIComponent;
const rawUrl = (projectId: string, sitePath: string) => `${API_URL}/projects/${enc(projectId)}/assets/raw/${sitePath.slice(1).split("/").map(enc).join("/")}`;
type ServerAsset = Omit<ProjectAsset, "url">;

const httpAssetService: AssetService = {
  async list(projectId) {
    return (await api.get<ServerAsset[]>(`/projects/${enc(projectId)}/assets`)).map((a) => ({ ...a, url: rawUrl(projectId, a.sitePath) }));
  },
  async upload(projectId, path, file) {
    const a = await api.putFile<ServerAsset>(`/projects/${enc(projectId)}/assets?path=${enc(path)}`, file);
    return { ...a, url: rawUrl(projectId, a.sitePath) };
  },
  remove: (projectId, path) => api.del(`/projects/${enc(projectId)}/assets?path=${enc(path)}`),
};

/** Mock mode: kept in memory for this tab, shown through object URLs. */
const mockFiles = new Map<string, ProjectAsset[]>();
const mockAssetService: AssetService = {
  async list(projectId) {
    return mockFiles.get(projectId) ?? [];
  },
  async upload(projectId, path, file) {
    await fakeLatency(300, 600);
    if (file.size > 10 * 1024 * 1024) throw new Error("Files can be up to 10 MB.");
    const asset = { path, sitePath: path.slice("public".length), bytes: file.size, contentType: file.type || "application/octet-stream", createdAt: new Date().toISOString(), url: URL.createObjectURL(file) };
    mockFiles.set(projectId, [...(mockFiles.get(projectId) ?? []).filter((a) => a.path !== path), asset].sort((a, b) => a.path.localeCompare(b.path)));
    return asset;
  },
  async remove(projectId, path) {
    mockFiles.set(projectId, (mockFiles.get(projectId) ?? []).filter((a) => a.path !== path));
  },
};

export const assetService: AssetService = USE_MOCKS ? mockAssetService : httpAssetService;

/** public/<folder>/<safe-name>: images, fonts and other files each get a folder. */
export function uploadPathFor(file: File) {
  const name = file.name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9._-]/g, "").replace(/^[.-]+/, "") || "file";
  const folder = /\.(png|jpe?g|gif|webp|avif|svg|ico)$/.test(name) ? "images" : /\.(woff2?|ttf|otf)$/.test(name) ? "fonts" : "files";
  return `public/${folder}/${name}`;
}

/**
 * The builder preview is an in-page document, so "/images/logo.png" would load from the app's own
 * address. Points each uploaded file's address at where the preview can load it.
 */
export function withUploads(html: string, assets: ProjectAsset[]) {
  let out = html;
  for (const a of assets) {
    const escaped = a.sitePath.slice(1).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out.replace(new RegExp(`(["'(=\\s])\\.?/?${escaped}(?=["')\\s?#])`, "g"), (_m, before: string) => `${before}${a.url}`);
  }
  return out;
}
