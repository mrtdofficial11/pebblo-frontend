import { toast as sonner } from "sonner";
import { getStrings } from "@/i18n";

/**
 * The app's toast: sonner's, except that right after the "confirm your email" notice, the
 * screen's own error toast ("Could not create the project. Please try again.") is skipped,
 * because retrying won't help until the email is confirmed.
 */
let unverifiedAt = 0;

/** Shown by the API client when the server answers 403 `email_unverified`. */
export function showEmailUnverified(message: string) {
  unverifiedAt = Date.now();
  sonner.error(message, {
    id: "email-unverified",
    action: { label: getStrings().shell.verifyEmailAction, onClick: () => window.location.assign("/app/verify-email") },
  });
}

const error: typeof sonner.error = (message, data) => {
  if (Date.now() - unverifiedAt < 2000) return "email-unverified";
  return sonner.error(message, data);
};

export const toast: typeof sonner = Object.assign((...args: Parameters<typeof sonner>) => sonner(...args), sonner, { error });
