"use client";
import { useState } from "react";
import { CalendarClock, Check, Pencil, Trash2, X } from "lucide-react";
import { Debt } from "@/types";
import { formatAmountInput, formatDate, formatVND, getTodayISO, parseAmount } from "@/lib/formatters";
import { nextInstallment } from "@/lib/schedule";

interface Props {
  debt: Debt;
  onEdit: (debt: Debt) => void;
  onDelete: (debt: Debt) => void;
  onPay: (debt: Debt, amount: number) => Promise<void>;
  onInstallment: (debt: Debt) => Promise<void>;
  onSpend: (debt: Debt) => Promise<void>;
}

export default function DebtItem({ debt, onEdit, onDelete, onPay, onInstallment, onSpend }: Props) {
  const [paying, setPaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [amount, setAmount] = useState("");
  const remaining = Math.max(0, debt.amount - debt.paid);
  const saving = debt.kind === "saving";
  const due = nextInstallment(debt, getTodayISO());

  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    await action();
    setBusy(false);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const value = parseAmount(amount);
    if (!value) return;
    await run(() => onPay(debt, value));
    setPaying(false);
    setAmount("");
  }

  const dueText = due && (due.daysLeft < 0 ? `Quá hạn ${-due.daysLeft} ngày` : due.daysLeft === 0 ? "Hôm nay" : `Còn ${due.daysLeft} ngày`);
  const urgent = due && due.daysLeft <= 3;

  return (
    <div className="card p-4">
      <div className="flex items-start gap-3">
        <div className={`${saving ? "grad-teal" : "grad-coral"} w-11 h-11 rounded-full flex items-center justify-center text-white font-extrabold uppercase flex-shrink-0`}>
          {debt.name.charAt(0)}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-bold text-[#2B2350] dark:text-white text-sm truncate">{debt.name}</p>
          {debt.note && <p className="text-xs text-gray-400 truncate">{debt.note}</p>}
          <p className={`font-extrabold text-lg mt-1 ${saving ? "text-[#10BFC4]" : remaining ? "text-[#F44336]" : "text-[#4CAF50]"}`}>
            {saving ? formatVND(debt.paid) : remaining ? formatVND(remaining) : "Đã trả xong"}
          </p>
          {saving ? (
            <p className="text-xs text-gray-400">
              {remaining ? `Mục tiêu ${formatVND(debt.amount)} · còn thiếu ${formatVND(remaining)}` : "Đủ tiền rồi 🎉"}
            </p>
          ) : debt.schedule?.totalMonths ? (
            <p className="text-xs text-gray-400">
              Đã trả {Math.min(debt.schedule.monthsPaid, debt.schedule.totalMonths)}/{debt.schedule.totalMonths} kỳ
            </p>
          ) : (
            debt.paid > 0 && (
              <p className="text-xs text-gray-400">Đã trả {formatVND(debt.paid)} / {formatVND(debt.amount)}</p>
            )
          )}
        </div>
        <button onClick={() => onEdit(debt)} className="p-1.5 text-gray-400" aria-label="Sửa">
          <Pencil size={14} />
        </button>
        <button onClick={() => onDelete(debt)} className="p-1.5 text-gray-400" aria-label="Xoá">
          <Trash2 size={14} />
        </button>
      </div>

      {debt.paid > 0 && (
        <div className="mt-3 h-1.5 rounded-full bg-gray-100 dark:bg-white/10 overflow-hidden">
          <div key={debt.paid} className="grow grad-teal h-full rounded-full" style={{ width: `${Math.min(100, (debt.paid / debt.amount) * 100)}%` }} />
        </div>
      )}

      {due && (
        <div className={`mt-3 rounded-2xl p-3 ${urgent ? "bg-red-50 dark:bg-red-500/15" : "bg-violet-50 dark:bg-white/5"}`}>
          <div className="flex items-center gap-2">
            <CalendarClock size={16} className={urgent ? "text-[#F44336]" : "text-brand dark:text-violet-300"} />
            <p className="flex-1 text-xs font-bold text-[#2B2350] dark:text-white">Ngày {formatDate(due.date)}</p>
            <span className={`text-[11px] font-bold ${urgent ? "text-[#F44336]" : "text-gray-400"}`}>{dueText}</span>
          </div>
          <div className="flex items-center justify-between gap-2 mt-2">
            <p className="text-sm font-extrabold text-[#2B2350] dark:text-white">{formatVND(due.amount)}</p>
            <button onClick={() => run(() => onInstallment(debt))} disabled={busy} className="btn-brand px-3.5 py-2 rounded-xl text-white text-xs font-bold disabled:opacity-50">
              {saving ? "Đã để dành" : "Đã trả"}
            </button>
          </div>
        </div>
      )}

      {(saving || remaining > 0) && (paying ? (
        <form onSubmit={submit} className="mt-3 flex items-center gap-2">
          <input
            type="text"
            inputMode="numeric"
            autoFocus
            placeholder={saving ? "Số tiền bỏ thêm" : "Số tiền trả"}
            value={amount}
            onChange={(e) => setAmount(formatAmountInput(e.target.value))}
            className="flex-1 min-w-0 bg-gray-50 dark:bg-white/10 dark:text-white rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-violet-200"
          />
          <button type="button" onClick={() => setPaying(false)} className="p-2.5 rounded-xl bg-gray-100 dark:bg-white/15 text-gray-500 dark:text-gray-400" aria-label="Huỷ">
            <X size={16} />
          </button>
          <button type="submit" disabled={!parseAmount(amount) || busy} className="p-2.5 rounded-xl btn-brand text-white disabled:opacity-50" aria-label="Xác nhận">
            <Check size={16} />
          </button>
        </form>
      ) : (
        <div className="mt-3 flex gap-2">
          <button onClick={() => setPaying(true)} className="flex-1 py-2.5 rounded-xl border border-brand/40 text-brand dark:text-violet-300 text-sm font-semibold">
            {saving ? "Bỏ thêm" : "Trả bớt"}
          </button>
          {saving && debt.paid > 0 && (
            <button onClick={() => run(() => onSpend(debt))} disabled={busy} className="flex-1 py-2.5 rounded-xl border border-brand/40 text-brand dark:text-violet-300 text-sm font-semibold disabled:opacity-50">
              Đã mua
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
