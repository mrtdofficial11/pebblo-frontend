import { format, formatDistanceToNow, parseISO } from "date-fns";

export const formatDate = (iso: string) => format(parseISO(iso), "d MMM yyyy");
export const timeAgo = (iso: string) => formatDistanceToNow(parseISO(iso), { addSuffix: true });
