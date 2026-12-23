"use client";
import { useState } from "react";
import { Check, Pencil, Trash2, X } from "lucide-react";
import { Debt } from "@/types";
import { formatAmountInput, formatVND, parseAmount } from "@/lib/formatters";

interface Props {
  debt: Debt;
  onEdit: (debt: Debt) => void;
  onDelete: (debt: Debt) => void;
  onPay: (debt: Debt, amount: number) => Promise<void>;
}

export default function DebtItem({ debt, onEdit, onDelete, onPay }: Props) {
  const [paying, setPaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [amount, setAmount] = useState("");
  const remaining = Math.max(0, debt.amount - debt.paid);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const value = parseAmount(amount);
    if (!value || busy) return;
    setBusy(true);
    await onPay(debt, value);
    setBusy(false);
    setPaying(false);
    setAmount("");
  }

  return (
    <div className="card p-4">
      <div className="flex items-start gap-2">
        <div className="flex-1 min-w-0">
          <p className="font-bold text-[#1A1A2E] dark:text-white text-sm truncate">{debt.name}</p>
          {debt.note && <p className="text-xs text-gray-400 truncate">{debt.note}</p>}
          <p className={`font-extrabold text-lg mt-1 ${remaining ? "text-[#F44336]" : "text-[#4CAF50]"}`}>
            {remaining ? formatVND(remaining) : "Đã trả hết"}
          </p>
          {debt.paid > 0 && (
            <p className="text-xs text-gray-400">Đã trả {formatVND(debt.paid)} / {formatVND(debt.amount)}</p>
          )}
        </div>
        <button onClick={() => onEdit(debt)} className="p-1.5 text-gray-400" aria-label="Sửa">
          <Pencil size={14} />
        </button>
        <button onClick={() => onDelete(debt)} className="p-1.5 text-gray-400" aria-label="Xoá">
          <Trash2 size={14} />
        </button>
      </div>

      {remaining > 0 && (paying ? (
        <form onSubmit={submit} className="mt-3 flex items-center gap-2">
          <input
            type="text"
            inputMode="numeric"
            autoFocus
            placeholder="Số tiền trả"
            value={amount}
            onChange={(e) => setAmount(formatAmountInput(e.target.value))}
            className="flex-1 min-w-0 bg-gray-50 dark:bg-gray-800 dark:text-white rounded-xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-200"
          />
          <button type="button" onClick={() => setPaying(false)} className="p-2.5 rounded-xl bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400" aria-label="Huỷ">
            <X size={16} />
          </button>
          <button type="submit" disabled={!parseAmount(amount) || busy} className="p-2.5 rounded-xl bg-[#1E90FF] text-white disabled:opacity-50" aria-label="Xác nhận trả">
            <Check size={16} />
          </button>
        </form>
      ) : (
        <button onClick={() => setPaying(true)} className="w-full mt-3 py-2.5 rounded-xl bg-[#1E90FF] text-white text-sm font-semibold">
          Trả nợ
        </button>
      ))}
    </div>
  );
}
