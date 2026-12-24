"use client";
import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import AppShell, { useTx } from "@/components/AppShell";
import DebtItem from "@/components/DebtItem";
import DebtModal from "@/components/DebtModal";
import { fetchDebts, saveDebt, payDebt, deleteDebtById } from "@/lib/api";
import { formatVND, getTodayISO } from "@/lib/formatters";
import { Debt } from "@/types";

function DebtsContent() {
  const { recordTransaction } = useTx();
  const [debts, setDebts] = useState<Debt[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  // undefined = closed, null = adding, Debt = editing
  const [editing, setEditing] = useState<Debt | null | undefined>(undefined);

  useEffect(() => {
    fetchDebts()
      .then((data) => (data ? setDebts(data) : setError("Không tải được danh sách nợ.")))
      .catch(() => setError("Không tải được danh sách nợ."))
      .finally(() => setLoading(false));
  }, []);

  const total = debts.reduce((s, d) => s + Math.max(0, d.amount - d.paid), 0);

  async function handleSave(data: Omit<Debt, "id">): Promise<boolean> {
    const saved = await saveDebt(data, editing?.id);
    if (!saved) return false;
    setDebts((prev) =>
      editing ? prev.map((d) => (d.id === saved.id ? saved : d)) : [saved, ...prev]
    );
    setEditing(undefined);
    return true;
  }

  async function handleDelete(debt: Debt) {
    if (!confirm(`Xoá khoản nợ "${debt.name}"?`)) return;
    if (await deleteDebtById(debt.id)) setDebts((prev) => prev.filter((d) => d.id !== debt.id));
    else setError("Xoá thất bại, thử lại nhé.");
  }

  // Paying a debt is also an expense, so "Tiền đang có" goes down with it.
  async function handlePay(debt: Debt, amount: number) {
    setError("");
    const updated = await payDebt(debt.id, amount);
    if (!updated) return setError("Ghi nhận trả nợ thất bại, thử lại nhé.");
    setDebts((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
    const tx = await recordTransaction({
      type: "expense",
      category: "Trả nợ",
      amount,
      note: `Trả nợ: ${debt.name}`,
      date: getTodayISO(),
    });
    if (!tx) setError("Đã trừ nợ nhưng chưa ghi được khoản chi, hãy thêm tay bằng nút +.");
  }

  return (
    <div className="min-h-screen bg-[#F0F8FF] dark:bg-[#0D1117]">
      <div className="bg-[#1E90FF] safe-header pb-8 px-5 rounded-b-[32px] text-center">
        <p className="text-blue-100 text-sm font-medium">Đang nợ</p>
        <p className="text-white font-extrabold mt-1" style={{ fontSize: "clamp(1.8rem,9vw,2.4rem)" }}>
          {loading ? "..." : formatVND(total)}
        </p>
      </div>

      <div className="px-4 py-4 space-y-3">
        <button
          onClick={() => setEditing(null)}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl border-2 border-dashed border-[#1E90FF]/40 text-[#1E90FF] text-sm font-semibold"
        >
          <Plus size={16} /> Thêm khoản nợ
        </button>

        {error && <div className="card p-3 text-center text-sm text-[#F44336]">{error}</div>}

        {!loading && !error && debts.length === 0 && (
          <p className="text-center text-sm text-gray-400 py-8">Không nợ ai cả.</p>
        )}

        {debts.map((debt) => (
          <DebtItem key={debt.id} debt={debt} onEdit={setEditing} onDelete={handleDelete} onPay={handlePay} />
        ))}
      </div>

      <DebtModal
        open={editing !== undefined}
        debt={editing ?? null}
        onClose={() => setEditing(undefined)}
        onSave={handleSave}
      />
    </div>
  );
}

export default function DebtsPage() {
  return (
    <AppShell>
      <DebtsContent />
    </AppShell>
  );
}
