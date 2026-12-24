"use client";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { formatAmountInput, formatVND, parseAmount } from "@/lib/formatters";

interface Props {
  open: boolean;
  current: number;
  onClose: () => void;
  onSave: (amount: number) => Promise<boolean>;
}

export default function BalanceModal({ open, current, onClose, onSave }: Props) {
  const [amount, setAmount] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setAmount("");
    setSaving(false);
    setError("");
  }, [open]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!amount || saving) return;
    setSaving(true);
    const ok = await onSave(parseAmount(amount));
    setSaving(false);
    if (ok) onClose();
    else setError("Lưu thất bại, thử lại nhé.");
  }

  return (
    <>
      <div className="fixed inset-0 z-[60] bg-black/40 backdrop-blur-sm fade" onClick={onClose} />
      <div className="fixed bottom-0 left-0 right-0 z-[60] flex justify-center pointer-events-none">
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-[430px] max-h-[90dvh] overflow-y-auto bg-white dark:bg-[#251F47] rounded-t-3xl shadow-2xl pointer-events-auto sheet px-5 pt-5 space-y-4"
          style={{ paddingBottom: "max(24px, env(safe-area-inset-bottom))" }}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#2B2350] dark:text-white">Bạn đang có bao nhiêu?</h2>
            <button type="button" onClick={onClose} className="p-1.5" aria-label="Đóng">
              <X size={20} className="text-gray-500 dark:text-gray-400" />
            </button>
          </div>
          <div className="relative">
            <input
              type="text"
              inputMode="numeric"
              autoFocus
              placeholder="0"
              value={amount}
              onChange={(e) => setAmount(formatAmountInput(e.target.value))}
              className="w-full text-4xl font-bold text-center text-[#2B2350] dark:text-white border-b-2 border-brand bg-transparent py-3 px-8 outline-none placeholder-gray-300 dark:placeholder-gray-600"
            />
            <span className="absolute right-0 bottom-3.5 text-2xl font-bold text-gray-400">đ</span>
          </div>
          <p className="text-xs text-gray-400 text-center">Hiện đang ghi nhận: {formatVND(current)}</p>
          {error && <p className="text-xs font-semibold text-[#F44336] text-center">{error}</p>}
          <button
            type="submit"
            disabled={!amount || saving}
            className="w-full py-4 rounded-2xl btn-brand text-white font-bold disabled:opacity-50"
          >
            {saving ? "Đang lưu..." : "Lưu"}
          </button>
        </form>
      </div>
    </>
  );
}
