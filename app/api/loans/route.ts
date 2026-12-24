import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { loans } from "@/lib/schema";
import { eq, desc } from "drizzle-orm";
import { getAuthUser } from "@/lib/auth";
import { scheduleColumns } from "@/lib/scheduleColumns";

export async function GET() {
  const db = getDb();
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });

  const rows = await db
    .select()
    .from(loans)
    .where(eq(loans.userId, user.userId))
    .orderBy(desc(loans.createdAt));

  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const db = getDb();
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });

  const { kind, name, amount, paidAmount, note, schedule } = await req.json();
  if (!name || !amount) {
    return NextResponse.json({ error: "Thiếu thông tin khoản này" }, { status: 400 });
  }

  const inserted = await db
    .insert(loans)
    .values({
      userId: user.userId,
      name,
      lenderType: kind === "saving" ? "saving" : "personal",
      principal: Number(amount),
      paidAmount: Number(paidAmount ?? 0),
      ...scheduleColumns(schedule),
      note: note ?? "",
    })
    .returning();

  return NextResponse.json(inserted[0], { status: 201 });
}
