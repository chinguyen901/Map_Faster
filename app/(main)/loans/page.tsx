"use client";
import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { useTx } from "@/components/AppShell";
import DebtItem from "@/components/DebtItem";
import DebtModal from "@/components/DebtModal";
import Hero from "@/components/Hero";
import { useCountUp } from "@/lib/useCountUp";
import { fetchDebts, saveDebt, payDebt, deleteDebtById } from "@/lib/api";
import { formatVND, getTodayISO } from "@/lib/formatters";
import { dueThisMonth, nextInstallment } from "@/lib/schedule";
import { Debt, DebtInput } from "@/types";

export default function DebtsPage() {
  const { recordTransaction } = useTx();
  const [debts, setDebts] = useState<Debt[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [kind, setKind] = useState<Debt["kind"]>("debt");
  // undefined = closed, null = adding, Debt = editing
  const [editing, setEditing] = useState<Debt | null | undefined>(undefined);

  const isSaving = kind === "saving";
  // Soonest due first; items without a schedule keep their order at the end.
  const today = getTodayISO();
  const dueDate = (d: Debt) => nextInstallment(d, today)?.date ?? "9999";
  const items = debts.filter((d) => d.kind === kind).sort((a, b) => dueDate(a).localeCompare(dueDate(b)));
  const monthDue = dueThisMonth(items, today);
  const target = items.reduce((s, d) => s + d.amount, 0);
  const remaining = items.reduce((s, d) => s + Math.max(0, d.amount - d.paid), 0);
  const total = isSaving ? items.reduce((s, d) => s + d.paid, 0) : remaining;
  const shown = useCountUp(total);
  const donePct = target ? Math.min(100, Math.round(((target - remaining) / target) * 100)) : 0;

  useEffect(() => {
    fetchDebts()
      .then((data) => (data ? setDebts(data) : setError("Không tải được danh sách.")))
      .catch(() => setError("Không tải được danh sách."))
      .finally(() => setLoading(false));
  }, []);

  async function handleSave(data: DebtInput): Promise<boolean> {
    const saved = await saveDebt(data, editing?.id);
    if (!saved) return false;
    setDebts((prev) =>
      editing ? prev.map((d) => (d.id === saved.id ? saved : d)) : [saved, ...prev]
    );
    setEditing(undefined);
    return true;
  }

  async function handleDelete(debt: Debt) {
    if (!confirm(`Xoá "${debt.name}"?`)) return;
    if (await deleteDebtById(debt.id)) setDebts((prev) => prev.filter((d) => d.id !== debt.id));
    else setError("Xoá thất bại, thử lại nhé.");
  }

  // Paying a debt is also an expense, so "Tiền đang có" goes down with it. Putting money into a
  // saving is not: the money is still yours until "Đã mua".
  async function pay(debt: Debt, amount: number, addPaid: number, months: number) {
    setError("");
    const updated = await payDebt(debt.id, addPaid, months);
    if (!updated) return setError("Ghi nhận thất bại, thử lại nhé.");
    setDebts((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
    if (debt.kind === "saving") return;
    const tx = await recordTransaction({
      type: "expense",
      category: "Trả nợ",
      amount,
      note: `Hoàn trả: ${debt.name}`,
      date: getTodayISO(),
    });
    if (!tx) setError("Đã ghi nhận nhưng chưa tạo được khoản chi, hãy thêm tay bằng nút +.");
  }

  const handlePay = (debt: Debt, amount: number) => pay(debt, amount, amount, 0);

  async function handleInstallment(debt: Debt) {
    const due = nextInstallment(debt, today);
    if (!due || !confirm(`Xác nhận ${debt.kind === "saving" ? "đã để dành" : "đã trả"} ${formatVND(due.amount)} cho "${debt.name}"?`)) return;
    // A debt's full period is counted by monthsPaid; a smaller last payment is added as money.
    const fullPeriod = debt.kind === "debt" && due.amount === debt.schedule!.monthly;
    await pay(debt, due.amount, fullPeriod ? 0 : due.amount, 1);
  }

  async function handleSpend(debt: Debt) {
    if (!confirm(`Ghi ${formatVND(debt.paid)} thành khoản chi cho "${debt.name}" và xoá mục tiêu này?`)) return;
    setError("");
    const tx = await recordTransaction({
      type: "expense",
      category: "Khác",
      amount: debt.paid,
      note: debt.name,
      date: getTodayISO(),
    });
    if (!tx) return setError("Ghi khoản chi thất bại, thử lại nhé.");
    if (await deleteDebtById(debt.id)) setDebts((prev) => prev.filter((d) => d.id !== debt.id));
    else setError("Đã ghi khoản chi nhưng chưa xoá được mục tiêu, hãy xoá tay.");
  }

  return (
    <div className="min-h-screen bg-[#F0F8FF] dark:bg-[#0D1117]">
      <Hero className={`${isSaving ? "hero-teal" : "hero-coral"} pb-20 text-center`}>
        <div className="rise relative mt-2 grid grid-cols-2 p-1 rounded-full bg-white/20 text-sm font-bold">
          <span
            className="absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-white transition-transform duration-500 ease-[cubic-bezier(0.3,1.4,0.5,1)]"
            style={{ transform: `translateX(${isSaving ? 100 : 0}%)` }}
          />
          {(["debt", "saving"] as const).map((k) => (
            <button key={k} onClick={() => setKind(k)} aria-pressed={kind === k} className={`relative py-2 ${kind === k ? "text-[#2B2350]" : "text-white"}`}>
              {k === "debt" ? "Phải trả" : "Tiết kiệm"}
            </button>
          ))}
        </div>
        <p className="rise pt-5 text-white/85 text-sm font-semibold">{isSaving ? "Đã tiết kiệm" : "Còn phải trả"}</p>
        <p data-testid="debt-total" className="pop text-white font-extrabold mt-2 pb-4 tabular-nums" style={{ fontSize: "clamp(1.8rem,9vw,2.5rem)" }}>
          {loading ? "..." : formatVND(shown)}
        </p>
      </Hero>

      <div className="relative px-4 pb-4 -mt-12 space-y-3">
        <div className="rise card p-4">
          <div className="flex justify-between text-xs font-bold text-[#2B2350] dark:text-white">
            <span>{isSaving ? "So với mục tiêu" : "Đã trả"}</span>
            <span>{donePct}%</span>
          </div>
          <div className="mt-2 h-2 rounded-full bg-gray-100 dark:bg-white/10 overflow-hidden">
            <div key={`${kind}-${donePct}`} className="grow grad-teal h-full rounded-full" style={{ width: `${donePct}%` }} />
          </div>
        </div>

        {monthDue > 0 && (
          <div className="rise card flex items-center justify-between p-4">
            <span className="text-xs font-bold text-gray-400">{isSaving ? "Cần để dành tháng này" : "Cần trả tháng này"}</span>
            <span data-testid="month-due" className="font-extrabold text-[#2B2350] dark:text-white">{formatVND(monthDue)}</span>
          </div>
        )}

        <button
          onClick={() => setEditing(null)}
          className="rise btn-brand w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl text-white text-sm font-bold active:scale-95 transition-transform"
        >
          <Plus size={16} /> {isSaving ? "Thêm mục tiết kiệm" : "Thêm khoản phải trả"}
        </button>

        {error && <div className="card p-3 text-center text-sm text-[#F44336]">{error}</div>}

        {!loading && !error && items.length === 0 && (
          <p className="text-center text-sm text-gray-400 py-8">
            {isSaving ? "Chưa có mục tiết kiệm nào." : "Không có khoản nào phải trả."}
          </p>
        )}

        {items.map((debt, i) => (
          <div key={debt.id} className="rise" style={{ "--i": Math.min(i, 8) + 1 } as React.CSSProperties}>
            <DebtItem debt={debt} onEdit={setEditing} onDelete={handleDelete} onPay={handlePay} onInstallment={handleInstallment} onSpend={handleSpend} />
          </div>
        ))}
      </div>

      <DebtModal
        open={editing !== undefined}
        debt={editing ?? null}
        kind={kind}
        onClose={() => setEditing(undefined)}
        onSave={handleSave}
      />
    </div>
  );
}
