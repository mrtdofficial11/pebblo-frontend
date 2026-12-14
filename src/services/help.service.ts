import { helpArticles } from "@/content/help-articles";
import { USE_MOCKS, api } from "@/lib/api-client";
import { fakeLatency, mockQuery, mockResponse, newId } from "@/mocks/latency";
import type { HelpArticle } from "@/types";

/** Files can be up to 10 MB each, 5 per message (the server checks too). */
export const SUPPORT_FILE_LIMIT = 10 * 1024 * 1024;
export const SUPPORT_FILE_TYPES = ".png,.jpg,.jpeg,.gif,.webp,.pdf,.txt,.log,.csv,.json,.zip,.mp4,.mov,.webm";

/** Contract for help articles and support messages. */
export interface HelpService {
  listArticles(): Promise<HelpArticle[]>;
  getArticle(id: string): Promise<HelpArticle | null>;
  sendFeedback(articleId: string, helpful: boolean): Promise<void>;
  /** Uploads the files, then sends the message. Returns the reference the customer can quote. */
  contactSupport(input: { subject: string; message: string; attachments: File[] }): Promise<{ ticketId: string }>;
}

// Articles are site content shipped with the app (src/content/help-articles.ts), in both modes.
const articles = {
  listArticles: () => mockQuery(helpArticles, []),
  getArticle: (id: string) => mockQuery(helpArticles.find((a) => a.id === id) ?? null, null),
};

const httpHelpService: HelpService = {
  ...articles,
  sendFeedback: (articleId, helpful) => api.post(`/help/articles/${encodeURIComponent(articleId)}/feedback`, { helpful }),
  async contactSupport({ subject, message, attachments }) {
    const ids: string[] = [];
    for (const f of attachments) ids.push((await api.putFile<{ id: string }>(`/support/attachments?name=${encodeURIComponent(f.name)}`, f)).id);
    return api.post<{ ticketId: string }>("/support/tickets", { subject, message, attachmentIds: ids, page: window.location.pathname });
  },
};

const mockHelpService: HelpService = {
  ...articles,
  sendFeedback: async () => {
    await fakeLatency(200, 400);
  },
  contactSupport: () => mockResponse({ ticketId: newId("ticket") }),
};

export const helpService: HelpService = USE_MOCKS ? mockHelpService : httpHelpService;
