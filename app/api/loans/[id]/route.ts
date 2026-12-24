import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { loans } from "@/lib/schema";
import { and, eq } from "drizzle-orm";
import { getAuthUser } from "@/lib/auth";
import { scheduleColumns } from "@/lib/scheduleColumns";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const db = getDb();
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });

  const { id } = await params;
  const { kind, name, amount, paidAmount, note, schedule } = await req.json();
  if (!name || !amount) {
    return NextResponse.json({ error: "Thiếu thông tin bắt buộc" }, { status: 400 });
  }

  const updated = await db
    .update(loans)
    .set({
      name,
      lenderType: kind === "saving" ? "saving" : "personal",
      principal: Number(amount),
      paidAmount: Number(paidAmount ?? 0),
      ...scheduleColumns(schedule),
      note: note ?? "",
    })
    .where(and(eq(loans.id, id), eq(loans.userId, user.userId)))
    .returning();

  if (updated.length === 0) {
    return NextResponse.json({ error: "Không tìm thấy khoản này" }, { status: 404 });
  }

  return NextResponse.json(updated[0]);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const db = getDb();
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });

  const { id } = await params;
  const deleted = await db
    .delete(loans)
    .where(and(eq(loans.id, id), eq(loans.userId, user.userId)))
    .returning({ id: loans.id });

  if (deleted.length === 0) {
    return NextResponse.json({ error: "Không tìm thấy khoản này" }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
