import { BALANCE_CATEGORY, Transaction } from "@/types";

export function getMonthTransactions(transactions: Transaction[], month: string): Transaction[] {
  return transactions.filter((t) => t.date.startsWith(month));
}

// Money on hand: every transaction, including balance adjustments.
export function calcBalance(transactions: Transaction[]): number {
  return transactions.reduce((s, t) => s + (t.type === "income" ? t.amount : -t.amount), 0);
}

export function calcMonthSummary(transactions: Transaction[], month: string) {
  const txs = getMonthTransactions(transactions, month).filter((t) => t.category !== BALANCE_CATEGORY);
  const sum = (type: Transaction["type"]) =>
    txs.filter((t) => t.type === type).reduce((s, t) => s + t.amount, 0);
  return { totalIncome: sum("income"), totalExpense: sum("expense") };
}

// Running total per day of the month, for the sparklines (stops at today for the current month).
export function calcDailyTrend(transactions: Transaction[], month: string, type: Transaction["type"]): number[] {
  const [y, m] = month.split("-").map(Number);
  const now = new Date();
  const isCurrent = y === now.getFullYear() && m === now.getMonth() + 1;
  const days = isCurrent ? Math.max(2, now.getDate()) : new Date(y, m, 0).getDate();
  const perDay = new Array<number>(days).fill(0);
  for (const t of getMonthTransactions(transactions, month)) {
    if (t.type !== type || t.category === BALANCE_CATEGORY) continue;
    perDay[Math.min(days, Number(t.date.slice(8, 10))) - 1] += t.amount;
  }
  let total = 0;
  return perDay.map((v) => (total += v));
}
