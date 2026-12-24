"use client";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { Debt, DebtInput, Schedule } from "@/types";
import { formatAmountInput, formatVND, getTodayISO, parseAmount } from "@/lib/formatters";
import { addMonths, nextDueDate } from "@/lib/schedule";

interface Props {
  open: boolean;
  debt: Debt | null;
  kind: Debt["kind"];
  onClose: () => void;
  onSave: (data: DebtInput) => Promise<boolean>;
}

const inputClass =
  "w-full bg-gray-50 dark:bg-white/10 dark:text-white rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-violet-200";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-xs font-semibold text-gray-400 mb-1">{label}</span>
      {children}
    </label>
  );
}

export default function DebtModal({ open, debt, kind, onClose, onSave }: Props) {
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState("");
  const [recurring, setRecurring] = useState(false);
  const [monthly, setMonthly] = useState("");
  const [months, setMonths] = useState("");
  const [monthsPaid, setMonthsPaid] = useState("");
  const [date, setDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const isSaving = kind === "saving";

  useEffect(() => {
    if (!open) return;
    const s = debt?.schedule;
    setName(debt?.name ?? "");
    setAmount(debt ? debt.amount.toLocaleString("vi-VN") : "");
    setNote(debt?.note ?? "");
    setSaved(debt?.paid ? debt.paid.toLocaleString("vi-VN") : "");
    setRecurring(!!s);
    setMonthly(s ? s.monthly.toLocaleString("vi-VN") : "");
    setMonths(s?.totalMonths ? String(s.totalMonths) : "");
    setMonthsPaid(s && s.monthsPaid ? String(s.monthsPaid) : "");
    setDate(s ? nextDueDate(s) : getTodayISO());
    setSaving(false);
    setError("");
  }, [open, debt]);

  if (!open) return null;

  // A monthly debt's total is derived from its schedule; everything else is typed in.
  const monthlyDebt = recurring && !isSaving;
  const total = monthlyDebt ? parseAmount(monthly) * (Number(months) || 0) : parseAmount(amount);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    const paidMonths = isSaving ? debt?.schedule?.monthsPaid ?? 0 : Number(monthsPaid) || 0;
    if (!name.trim() || !total || (recurring && (!parseAmount(monthly) || !date))) {
      return setError("Vui lòng điền đủ thông tin.");
    }
    if (monthlyDebt && paidMonths > Number(months)) return setError("Số kỳ đã trả lớn hơn tổng số kỳ.");

    let schedule: Schedule | null = null;
    if (recurring) {
      // Keep the original day (e.g. 31) if the date field was not touched.
      const old = debt?.schedule;
      const dueDay = old && date === nextDueDate(old) ? old.dueDay : Number(date.slice(8, 10));
      schedule = {
        monthly: parseAmount(monthly),
        dueDay,
        monthsPaid: paidMonths,
        startMonth: addMonths(date.slice(0, 7), -paidMonths),
        totalMonths: isSaving ? null : Number(months),
      };
    }

    // Money paid outside the monthly periods.
    const old = debt?.schedule;
    const extra = debt ? Math.max(0, debt.paid - (old ? old.monthly * old.monthsPaid : 0)) : 0;
    const paidAmount = isSaving ? parseAmount(saved) : monthlyDebt ? (old ? extra : debt?.paid ?? 0) : debt?.paid ?? 0;

    setSaving(true);
    const ok = await onSave({ kind, name: name.trim(), amount: total, paidAmount, note, schedule });
    setSaving(false);
    if (!ok) setError("Lưu thất bại, thử lại nhé.");
  }

  const money = (value: string, set: (v: string) => void, placeholder = "0") => (
    <input type="text" inputMode="numeric" placeholder={placeholder} value={value} onChange={(e) => set(formatAmountInput(e.target.value))} className={inputClass} />
  );

  return (
    <>
      <div className="fixed inset-0 z-[60] bg-black/40 backdrop-blur-sm fade" onClick={onClose} />
      <div className="fixed bottom-0 left-0 right-0 z-[60] flex justify-center pointer-events-none">
        <form
          onSubmit={handleSubmit}
          className="w-full max-w-[430px] max-h-[90dvh] overflow-y-auto bg-white dark:bg-[#251F47] rounded-t-3xl shadow-2xl pointer-events-auto sheet px-5 pt-5 space-y-3"
          style={{ paddingBottom: "max(24px, env(safe-area-inset-bottom))" }}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#2B2350] dark:text-white">{debt ? "Sửa" : "Thêm"} {isSaving ? "mục tiết kiệm" : "khoản phải trả"}</h2>
            <button type="button" onClick={onClose} className="p-1.5" aria-label="Đóng">
              <X size={20} className="text-gray-500 dark:text-gray-400" />
            </button>
          </div>

          <input type="text" maxLength={100} placeholder={isSaving ? "Tiết kiệm để làm gì?" : "Trả cho ai? (người, ngân hàng...)"} value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />

          <button
            type="button"
            role="switch"
            aria-checked={recurring}
            onClick={() => setRecurring(!recurring)}
            className="w-full flex items-center justify-between rounded-xl bg-gray-50 dark:bg-white/10 px-4 py-3 text-sm font-semibold text-[#2B2350] dark:text-white"
          >
            {isSaving ? "Để dành hằng tháng" : "Trả hằng tháng (vay ngân hàng...)"}
            <span className={`relative w-11 h-6 rounded-full transition-colors ${recurring ? "bg-brand" : "bg-gray-300 dark:bg-white/20"}`}>
              <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform ${recurring ? "translate-x-5" : ""}`} />
            </span>
          </button>

          {!monthlyDebt && <Field label={isSaving ? "Mục tiêu cần có" : "Số tiền phải trả"}>{money(amount, setAmount)}</Field>}
          {isSaving && <Field label="Đã có sẵn (nếu có)">{money(saved, setSaved)}</Field>}

          {recurring && (
            <>
              <Field label={isSaving ? "Mỗi tháng để dành" : "Mỗi tháng trả"}>{money(monthly, setMonthly)}</Field>
              {monthlyDebt && (
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Tổng số kỳ (tháng)">
                    <input type="number" inputMode="numeric" min={1} placeholder="12" value={months} onChange={(e) => setMonths(e.target.value)} className={inputClass} />
                  </Field>
                  <Field label="Đã trả mấy kỳ">
                    <input type="number" inputMode="numeric" min={0} placeholder="0" value={monthsPaid} onChange={(e) => setMonthsPaid(e.target.value)} className={inputClass} />
                  </Field>
                </div>
              )}
              <Field label={isSaving ? "Ngày để dành kỳ tới" : "Ngày trả kỳ tới"}>
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
              </Field>
              {monthlyDebt && total > 0 && <p className="text-xs text-gray-400">Tổng phải trả: {formatVND(total)}</p>}
            </>
          )}

          <input type="text" placeholder="Ghi chú (không bắt buộc)" value={note} onChange={(e) => setNote(e.target.value)} className={inputClass} />
          {error && <p className="text-xs font-semibold text-[#F44336]">{error}</p>}
          <button type="submit" disabled={saving} className="w-full py-4 rounded-2xl btn-brand text-white font-bold disabled:opacity-50">
            {saving ? "Đang lưu..." : "Lưu"}
          </button>
        </form>
      </div>
    </>
  );
}
