import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { loans } from "@/lib/schema";
import { and, eq } from "drizzle-orm";
import { getAuthUser } from "@/lib/auth";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const db = getDb();
  const user = await getAuthUser();
  if (!user) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });

  const { id } = await params;
  const { name, amount, paid, note } = await req.json();
  if (!name || !amount) {
    return NextResponse.json({ error: "Thiếu thông tin bắt buộc" }, { status: 400 });
  }

  // Editing turns an old fixed-schedule loan into a plain debt; `amount` and `paid` already
  // carry its schedule totals.
  const updated = await db
    .update(loans)
    .set({
      name,
      lenderType: "personal",
      principal: Number(amount),
      paidAmount: Number(paid ?? 0),
      monthlyPayment: null,
      totalMonths: null,
      monthsPaid: 0,
      dueDay: null,
      note: note ?? "",
    })
    .where(and(eq(loans.id, id), eq(loans.userId, user.userId)))
    .returning();

  if (updated.length === 0) {
    return NextResponse.json({ error: "Không tìm thấy khoản nợ" }, { status: 404 });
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
    return NextResponse.json({ error: "Không tìm thấy khoản nợ" }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
