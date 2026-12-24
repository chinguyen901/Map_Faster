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
