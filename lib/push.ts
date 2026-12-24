import { sendNotification } from "web-push";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { pushSubscriptions } from "@/lib/schema";

// Only real browser push services — the server must not POST to arbitrary URLs.
const PUSH_HOSTS = ["fcm.googleapis.com", ".push.services.mozilla.com", ".push.apple.com", ".notify.windows.com"];

export function isPushEndpoint(endpoint: unknown): endpoint is string {
  if (typeof endpoint !== "string") return false;
  try {
    const url = new URL(endpoint);
    return url.protocol === "https:" && PUSH_HOSTS.some((h) => (h.startsWith(".") ? url.hostname.endsWith(h) : url.hostname === h));
  } catch {
    return false;
  }
}

export function pushConfigured(): boolean {
  return Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
}

type Subscription = typeof pushSubscriptions.$inferSelect;

// Returns true when delivered to the push service; forgets subscriptions that no longer exist.
export async function sendPush(sub: Subscription, payload: object): Promise<boolean> {
  try {
    await sendNotification(
      { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
      JSON.stringify(payload),
      {
        vapidDetails: {
          subject: "https://thu-chi-tiet-kiem.vercel.app",
          publicKey: process.env.VAPID_PUBLIC_KEY!,
          privateKey: process.env.VAPID_PRIVATE_KEY!,
        },
        TTL: 12 * 60 * 60,
        urgency: "high",
      }
    );
    return true;
  } catch (error) {
    const status = (error as { statusCode?: number }).statusCode;
    if (status === 404 || status === 410) {
      await getDb().delete(pushSubscriptions).where(eq(pushSubscriptions.id, sub.id));
    } else {
      console.error("push failed", status);
    }
    return false;
  }
}
