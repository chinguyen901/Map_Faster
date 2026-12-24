"use client";

// Browser side of the due-date reminders.

export function notificationsSupported(): boolean {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

function keyToBytes(base64: string) {
  const padded = base64.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(base64.length / 4) * 4, "=");
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
}

async function currentSubscription(): Promise<PushSubscription | null> {
  const registration = await navigator.serviceWorker.getRegistration();
  return (await registration?.pushManager.getSubscription()) ?? null;
}

export async function isSubscribed(): Promise<boolean> {
  return Notification.permission === "granted" && (await currentSubscription()) !== null;
}

// Returns an error message, or null when reminders are on.
export async function enableNotifications(): Promise<string | null> {
  if ((await Notification.requestPermission()) !== "granted") {
    return "Bạn chưa cho phép thông báo. Hãy bật trong cài đặt của trình duyệt.";
  }
  const { publicKey } = await (await fetch("/api/push")).json();
  if (!publicKey) return "Máy chủ chưa cấu hình thông báo.";

  await navigator.serviceWorker.register("/sw.js");
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: keyToBytes(publicKey),
  });
  const res = await fetch("/api/push", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(subscription),
  });
  if (res.ok) return null;
  await subscription.unsubscribe();
  return "Không lưu được thiết bị, thử lại nhé.";
}

export async function disableNotifications(): Promise<void> {
  const subscription = await currentSubscription();
  if (!subscription) return;
  await fetch("/api/push", {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ endpoint: subscription.endpoint }),
  });
  await subscription.unsubscribe();
}
