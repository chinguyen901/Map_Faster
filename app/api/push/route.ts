import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { pushSubscriptions } from "@/lib/schema";
import { getAuthUser } from "@/lib/auth";
import { isPushEndpoint, pushConfigured, sendPush } from "@/lib/push";

const unauthorized = () => NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });

export async function GET() {
  if (!(await getAuthUser())) return unauthorized();
  return NextResponse.json({ publicKey: pushConfigured() ? process.env.VAPID_PUBLIC_KEY : null });
}

// Save this device, then send a confirmation so the user sees that it works.
export async function POST(req: NextRequest) {
  const user = await getAuthUser();
  if (!user) return unauthorized();

  const { endpoint, keys } = await req.json();
  if (!isPushEndpoint(endpoint) || !keys?.p256dh || !keys?.auth || !pushConfigured()) {
    return NextResponse.json({ error: "Không bật được thông báo" }, { status: 400 });
  }

  const values = { userId: user.userId, endpoint, p256dh: String(keys.p256dh), auth: String(keys.auth) };
  const [saved] = await getDb()
    .insert(pushSubscriptions)
    .values(values)
    .onConflictDoUpdate({ target: pushSubscriptions.endpoint, set: values })
    .returning();

  const sent = await sendPush(saved, {
    title: "Đã bật nhắc đến hạn",
    body: "Bạn sẽ được nhắc trước 2 ngày, 1 ngày và đúng ngày.",
    tag: "enabled",
  });
  return NextResponse.json({ sent });
}

export async function DELETE(req: NextRequest) {
  const user = await getAuthUser();
  if (!user) return unauthorized();

  const { endpoint } = await req.json();
  await getDb()
    .delete(pushSubscriptions)
    .where(and(eq(pushSubscriptions.endpoint, String(endpoint)), eq(pushSubscriptions.userId, user.userId)));
  return NextResponse.json({ success: true });
}
