import { isEnabled } from "@/config/flags";
import { accountDb } from "@/mocks/account/db";

/** Someone else from the workspace who has this project open right now. */
export interface Presence {
  id: string;
  name: string;
  initials: string;
  /** Tailwind background class for the avatar and file markers. */
  color: string;
  activity: "viewing" | "editing";
  /** A tab name ("Preview") when viewing, or a file path when editing. */
  where: string;
}

/** Contract for the realtime presence channel (a websocket in the real backend). */
export interface PresenceService {
  /** Calls `onChange` whenever someone joins, leaves or moves. Returns an unsubscribe function. */
  subscribe(projectId: string, files: string[], onChange: (people: Presence[]) => void): () => void;
}

/** Mock: the first active teammate on the Team page joins after a moment and moves between tabs and files. */
const mockPresenceService: PresenceService = {
  subscribe(_projectId, files, onChange) {
    const editable = files.filter((f) => /\.(tsx?|html|css)$/.test(f));
    const moves: Pick<Presence, "activity" | "where">[] = [
      { activity: "viewing", where: "Preview" },
      ...(editable[0] ? [{ activity: "editing" as const, where: editable[0] }] : []),
      { activity: "viewing", where: "Launch Check" },
      ...(editable[1] ? [{ activity: "editing" as const, where: editable[1] }] : []),
    ];
    // Only active teammates (not the owner, not pending invites) can be online.
    const mate = accountDb.read().members.find((m) => m.status === "active" && m.role !== "owner");
    if (!mate) return () => {};
    const initials = mate.name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
    const base = { id: mate.id, name: mate.name, initials, color: "bg-emerald-500" };
    let step = 0;
    const join = setTimeout(() => onChange([{ ...base, ...moves[0] }]), 1500);
    const move = setInterval(() => {
      step = (step + 1) % moves.length;
      onChange([{ ...base, ...moves[step] }]);
    }, 12_000);
    return () => {
      clearTimeout(join);
      clearInterval(move);
    };
  },
};

/** Without a real-time server there is nobody to show, so the real app subscribes to nothing. */
const offlinePresence: PresenceService = { subscribe: () => () => undefined };

export const presenceService: PresenceService = isEnabled("presence") ? mockPresenceService : offlinePresence;
