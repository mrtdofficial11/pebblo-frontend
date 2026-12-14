import { mockResponse, newId } from "@/mocks/latency";
import { api, USE_MOCKS } from "@/lib/api-client";

/**
 * The marketing site's forms. `website` is a hidden field people never see: bots fill it in, and the
 * server then answers as if it worked but keeps nothing.
 */
export interface MarketingService {
  joinWaitlist(email: string, opts?: { source?: string; website?: string }): Promise<{ ok: true }>;
  /** Goes to the support inbox; the reference is shown on screen (no email is sent to the address typed in). */
  sendContact(input: { name: string; email: string; message: string; website?: string }): Promise<{ ticketId: string }>;
}

const mockMarketingService: MarketingService = {
  async joinWaitlist() {
    return mockResponse({ ok: true as const });
  },
  async sendContact() {
    return mockResponse({ ticketId: newId("ticket") });
  },
};

const httpMarketingService: MarketingService = {
  joinWaitlist: (email, opts) => api.post<{ ok: true }>("/public/waitlist", { email, ...(opts?.source ? { source: opts.source } : {}), ...(opts?.website ? { website: opts.website } : {}) }),
  sendContact: (input) => api.post<{ ticketId: string }>("/public/contact", { ...input, page: window.location.pathname }),
};

export const marketingService: MarketingService = USE_MOCKS ? mockMarketingService : httpMarketingService;
