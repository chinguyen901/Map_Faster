import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { loans, pushSubscriptions } from "@/lib/schema";
import { normalizeDebt } from "@/lib/debt";
import { buildReminders, todayInVietnam } from "@/lib/reminders";
import { pushConfigured, sendPush } from "@/lib/push";

// Called daily by Vercel Cron (vercel.json), which sends CRON_SECRET as a bearer token.
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!pushConfigured()) return NextResponse.json({ error: "Missing VAPID keys" }, { status: 500 });

  const db = getDb();
  const subs = await db.select().from(pushSubscriptions);
  const userIds = [...new Set(subs.map((s) => s.userId))];
  const today = todayInVietnam();
  let sent = 0;

  for (const userId of userIds) {
    const rows = await db.select().from(loans).where(eq(loans.userId, userId));
    const reminders = buildReminders(rows.map(normalizeDebt), today);
    for (const sub of subs.filter((s) => s.userId === userId)) {
      for (const reminder of reminders) {
        if (await sendPush(sub, reminder)) sent++;
      }
    }
  }
  return NextResponse.json({ today, sent });
}
