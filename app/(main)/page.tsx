"use client";
import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Pencil, Search, TrendingDown, TrendingUp, X } from "lucide-react";
import { useTx } from "@/components/AppShell";
import TransactionItem from "@/components/TransactionItem";
import BalanceModal from "@/components/BalanceModal";
import Hero from "@/components/Hero";
import Sparkline from "@/components/Sparkline";
import { useCountUp } from "@/lib/useCountUp";
import { fetchDebts } from "@/lib/api";
import { calcBalance, calcDailyTrend, calcMonthSummary, getMonthTransactions } from "@/lib/calculations";
import { displayText, formatVND, formatMonth, getCurrentMonth } from "@/lib/formatters";

type Filter = "all" | "income" | "expense";

function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default function Home() {
  const { transactions, loading, loadError, deleteById, openEditModal, setBalance } = useTx();
  const [month, setMonth] = useState(getCurrentMonth());
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [editingBalance, setEditingBalance] = useState(false);

  const [saved, setSaved] = useState(0);
  useEffect(() => {
    fetchDebts()
      .then((items) => setSaved((items ?? []).filter((i) => i.kind === "saving").reduce((s, i) => s + i.paid, 0)))
      .catch(() => {});
  }, []);

  const balance = useMemo(() => calcBalance(transactions), [transactions]);
  const summary = useMemo(() => calcMonthSummary(transactions, month), [transactions, month]);
  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return getMonthTransactions(transactions, month)
      .filter((t) => filter === "all" || t.type === filter)
      .filter((t) => !q || displayText(t.category).toLowerCase().includes(q) || t.note.toLowerCase().includes(q))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [transactions, month, filter, search]);

  const ready = !loading && !loadError;
  const shown = useCountUp(balance);

  return (
    <div className="min-h-screen bg-[#F0F8FF] dark:bg-[#0D1117]">
      {/* Big balance */}
      <Hero className="hero-violet pb-20">
        <button
          onClick={() => setEditingBalance(true)}
          disabled={!ready}
          className="w-full text-center pt-10 pb-4 active:scale-95 transition-transform"
        >
          <p className="rise text-white/80 text-sm font-semibold">Tiền đang có</p>
          <p
            data-testid="balance"
            className="pop text-white font-extrabold mt-2 break-words tabular-nums"
            style={{ fontSize: "clamp(2rem,10vw,2.8rem)", letterSpacing: "-1px", lineHeight: 1.15 }}
          >
            {ready ? formatVND(shown) : "..."}
          </p>
          <span className="rise inline-flex items-center gap-1.5 mt-4 px-4 py-2 rounded-full border border-white/40 bg-white/15 text-white text-xs font-semibold" style={{ "--i": 2 } as React.CSSProperties}>
            <Pencil size={12} /> Nhập số tiền
          </span>
        </button>
        {ready && saved > 0 && (
          <p className="rise text-center text-white/85 text-xs font-semibold">
            Tiết kiệm {formatVND(saved)} · Còn tiêu được {formatVND(balance - saved)}
          </p>
        )}
      </Hero>
      <div className="relative px-4 pb-4 -mt-14 space-y-3">
        {loadError && (
          <div className="card p-4 text-center text-sm text-[#F44336]">
            Không tải được dữ liệu. Kiểm tra mạng rồi tải lại trang.
          </div>
        )}

        {/* Month totals — tap to filter */}
        <div className="grid grid-cols-2 gap-3">
          {([
            { key: "income", label: "Thu", value: summary.totalIncome, color: "#10BFC4", grad: "grad-teal", Icon: TrendingUp },
            { key: "expense", label: "Chi", value: summary.totalExpense, color: "#F2735F", grad: "grad-coral", Icon: TrendingDown },
          ] as const).map(({ key, label, value, color, grad, Icon }, i) => (
            <button
              key={key}
              onClick={() => setFilter(filter === key ? "all" : key)}
              aria-pressed={filter === key}
              className="rise card p-3.5 text-left active:scale-95 transition-all"
              style={{ "--i": i + 1, outline: filter === key ? `2px solid ${color}` : "none" } as React.CSSProperties}
            >
              <span className="flex items-center gap-2">
                <span className={`${grad} w-6 h-6 rounded-full flex items-center justify-center`}>
                  <Icon size={13} className="text-white" />
                </span>
                <span className="text-xs font-bold text-[#2B2350] dark:text-white">{label}</span>
              </span>
              <p className="font-extrabold text-base mt-2 text-[#2B2350] dark:text-white tabular-nums">{formatVND(value)}</p>
              <Sparkline key={`${month}-${value}`} values={calcDailyTrend(transactions, month, key)} color={color} />
            </button>
          ))}
        </div>

        {/* Month picker */}
        <div className="rise card flex items-center justify-between px-4 py-2.5" style={{ "--i": 3 } as React.CSSProperties}>
          <button onClick={() => setMonth(shiftMonth(month, -1))} className="p-1.5 active:scale-75 transition-transform" aria-label="Tháng trước">
            <ChevronLeft size={18} className="text-brand dark:text-violet-300" />
          </button>
          <span className="font-bold text-[#2B2350] dark:text-white text-sm">{formatMonth(month)}</span>
          <button onClick={() => setMonth(shiftMonth(month, 1))} className="p-1.5 active:scale-75 transition-transform" aria-label="Tháng sau">
            <ChevronRight size={18} className="text-brand dark:text-violet-300" />
          </button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Tìm giao dịch..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="card w-full dark:text-white pl-9 pr-9 py-3 text-sm outline-none focus:ring-2 focus:ring-violet-200"
          />
          {search && (
            <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" aria-label="Xoá tìm kiếm">
              <X size={16} />
            </button>
          )}
        </div>

        {/* List */}
        {list.length > 0 ? (
          <div key={`${month}-${filter}`} className="space-y-2.5">
            {list.map((tx, i) => (
              <div key={tx.id} className="rise card px-3.5" style={{ "--i": Math.min(i, 8) } as React.CSSProperties}>
                <TransactionItem transaction={tx} onDelete={deleteById} onEdit={openEditModal} />
              </div>
            ))}
          </div>
        ) : (
          ready && <p className="text-center text-sm text-gray-400 py-8">Chưa có giao dịch. Nhấn + để thêm.</p>
        )}
      </div>

      <BalanceModal
        open={editingBalance}
        current={balance}
        onClose={() => setEditingBalance(false)}
        onSave={setBalance}
      />
    </div>
  );
}
