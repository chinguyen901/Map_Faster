"use client";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, LogOut, Pencil, Search, X } from "lucide-react";
import AppShell, { useTx } from "@/components/AppShell";
import TransactionItem from "@/components/TransactionItem";
import BalanceModal from "@/components/BalanceModal";
import { logout } from "@/lib/api";
import { calcBalance, calcMonthSummary, getMonthTransactions } from "@/lib/calculations";
import { formatVND, formatMonth, getCurrentMonth } from "@/lib/formatters";

type Filter = "all" | "income" | "expense";

function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function HomeContent() {
  const { transactions, loading, loadError, deleteById, openEditModal, setBalance } = useTx();
  const [month, setMonth] = useState(getCurrentMonth());
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [editingBalance, setEditingBalance] = useState(false);

  const balance = useMemo(() => calcBalance(transactions), [transactions]);
  const summary = useMemo(() => calcMonthSummary(transactions, month), [transactions, month]);
  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return getMonthTransactions(transactions, month)
      .filter((t) => filter === "all" || t.type === filter)
      .filter((t) => !q || t.category.toLowerCase().includes(q) || t.note.toLowerCase().includes(q))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [transactions, month, filter, search]);

  const ready = !loading && !loadError;

  return (
    <div className="min-h-screen bg-[#F0F8FF] dark:bg-[#0D1117]">
      {/* Big balance */}
      <div className="bg-[#1E90FF] safe-header pb-10 px-5 rounded-b-[32px]">
        <div className="flex justify-end">
          <button onClick={() => logout()} className="p-2 -mr-2 text-blue-100" aria-label="Đăng xuất">
            <LogOut size={18} />
          </button>
        </div>
        <button
          onClick={() => setEditingBalance(true)}
          disabled={!ready}
          className="w-full text-center py-8 active:opacity-70 transition-opacity"
        >
          <p className="text-blue-100 text-sm font-medium">Tiền đang có</p>
          <p
            className="text-white font-extrabold mt-2 break-words"
            style={{ fontSize: "clamp(2.2rem,11vw,3rem)", letterSpacing: "-1px", lineHeight: 1.1 }}
          >
            {ready ? formatVND(balance) : "..."}
          </p>
          <span className="inline-flex items-center gap-1.5 mt-4 px-3.5 py-1.5 rounded-full bg-white/20 text-white text-xs font-semibold">
            <Pencil size={12} /> Nhập số tiền
          </span>
        </button>
      </div>

      <div className="px-4 py-4 space-y-3">
        {loadError && (
          <div className="card p-4 text-center text-sm text-[#F44336]">
            Không tải được dữ liệu. Kiểm tra mạng rồi tải lại trang.
          </div>
        )}

        {/* Month picker */}
        <div className="card flex items-center justify-between px-4 py-2.5">
          <button onClick={() => setMonth(shiftMonth(month, -1))} className="p-1.5" aria-label="Tháng trước">
            <ChevronLeft size={18} className="text-gray-500 dark:text-gray-400" />
          </button>
          <span className="font-bold text-[#1A1A2E] dark:text-white text-sm">{formatMonth(month)}</span>
          <button onClick={() => setMonth(shiftMonth(month, 1))} className="p-1.5" aria-label="Tháng sau">
            <ChevronRight size={18} className="text-gray-500 dark:text-gray-400" />
          </button>
        </div>

        {/* Month totals — tap to filter */}
        <div className="grid grid-cols-2 gap-3">
          {([
            { key: "income", label: "Thu", value: summary.totalIncome, color: "text-[#4CAF50]", ring: "ring-[#4CAF50]" },
            { key: "expense", label: "Chi", value: summary.totalExpense, color: "text-[#F44336]", ring: "ring-[#F44336]" },
          ] as const).map((b) => (
            <button
              key={b.key}
              onClick={() => setFilter(filter === b.key ? "all" : b.key)}
              aria-pressed={filter === b.key}
              className={`card p-3 text-left ${filter === b.key ? `ring-2 ${b.ring}` : ""}`}
            >
              <p className="text-xs text-gray-500 dark:text-gray-400">{b.label}</p>
              <p className={`font-bold text-sm mt-0.5 ${b.color}`}>{formatVND(b.value)}</p>
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Tìm giao dịch..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-white dark:bg-[#161B27] dark:text-white rounded-2xl pl-9 pr-9 py-3 text-sm shadow-sm outline-none focus:ring-2 focus:ring-blue-200"
          />
          {search && (
            <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" aria-label="Xoá tìm kiếm">
              <X size={16} />
            </button>
          )}
        </div>

        {/* List */}
        {list.length > 0 ? (
          <div className="card px-4 py-1 divide-y divide-gray-50 dark:divide-gray-700/50">
            {list.map((tx) => (
              <TransactionItem key={tx.id} transaction={tx} onDelete={deleteById} onEdit={openEditModal} />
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

export default function Home() {
  return (
    <AppShell>
      <HomeContent />
    </AppShell>
  );
}
