"use client";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Debt } from "@/types";
import { formatAmountInput, parseAmount } from "@/lib/formatters";

interface Props {
  open: boolean;
  debt: Debt | null;
  onClose: () => void;
  onSave: (data: Omit<Debt, "id">) => Promise<boolean>;
}

const inputClass =
  "w-full bg-gray-50 dark:bg-gray-800 dark:text-white rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-200";

export default function DebtModal({ open, debt, onClose, onSave }: Props) {
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setName(debt?.name ?? "");
    setAmount(debt ? debt.amount.toLocaleString("vi-VN") : "");
    setNote(debt?.note ?? "");
    setSaving(false);
    setError("");
  }, [open, debt]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !parseAmount(amount) || saving) return;
    setSaving(true);
    const ok = await onSave({ name: name.trim(), amount: parseAmount(amount), paid: debt?.paid ?? 0, note });
    setSaving(false);
    if (!ok) setError("Lưu thất bại, thử lại nhé.");
  }

  return (
    <>
      <div className="fixed inset-0 z-[60] bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="fixed bottom-0 left-0 right-0 z-[60] flex justify-center pointer-events-none">
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-[430px] max-h-[90dvh] overflow-y-auto bg-white dark:bg-[#161B27] rounded-t-3xl shadow-2xl pointer-events-auto px-5 pt-5 space-y-3"
          style={{ paddingBottom: "max(24px, env(safe-area-inset-bottom))" }}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#1A1A2E] dark:text-white">{debt ? "Sửa khoản nợ" : "Thêm khoản nợ"}</h2>
            <button type="button" onClick={onClose} className="p-1.5" aria-label="Đóng">
              <X size={20} className="text-gray-500 dark:text-gray-400" />
            </button>
          </div>
          <input type="text" required maxLength={100} placeholder="Nợ ai?" value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
          <input type="text" required inputMode="numeric" placeholder="Bao nhiêu?" value={amount} onChange={(e) => setAmount(formatAmountInput(e.target.value))} className={inputClass} />
          <input type="text" placeholder="Ghi chú (không bắt buộc)" value={note} onChange={(e) => setNote(e.target.value)} className={inputClass} />
          {error && <p className="text-xs font-semibold text-[#F44336]">{error}</p>}
          <button type="submit" disabled={saving} className="w-full py-4 rounded-2xl bg-[#1E90FF] text-white font-bold disabled:opacity-50">
            {saving ? "Đang lưu..." : "Lưu"}
          </button>
        </form>
      </div>
    </>
  );
}
