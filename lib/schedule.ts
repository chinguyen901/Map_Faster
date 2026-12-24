import { Debt, Schedule } from "@/types";

const pad = (n: number) => String(n).padStart(2, "0");

export function addMonths(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

// Due date (YYYY-MM-DD) of the next unconfirmed period; the day is clamped to short months.
export function nextDueDate({ startMonth, monthsPaid, dueDay }: Schedule): string {
  const month = addMonths(startMonth, monthsPaid);
  const [y, m] = month.split("-").map(Number);
  return `${month}-${pad(Math.min(dueDay, new Date(y, m, 0).getDate()))}`;
}

// What is due next, or null when the item has no schedule or is already complete.
export function nextInstallment(debt: Debt, today: string) {
  const remaining = debt.amount - debt.paid;
  if (!debt.schedule || remaining <= 0) return null;
  const date = nextDueDate(debt.schedule);
  return {
    date,
    amount: Math.min(debt.schedule.monthly, remaining),
    daysLeft: Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000),
  };
}

// Everything due up to the end of this month, including missed periods.
export function dueThisMonth(items: Debt[], today: string): number {
  const month = today.slice(0, 7);
  return items.reduce((sum, debt) => {
    let remaining = debt.amount - debt.paid;
    const s = debt.schedule;
    if (!s) return sum;
    for (let i = s.monthsPaid; remaining > 0 && addMonths(s.startMonth, i) <= month; i++) {
      const amount = Math.min(s.monthly, remaining);
      sum += amount;
      remaining -= amount;
    }
    return sum;
  }, 0);
}
