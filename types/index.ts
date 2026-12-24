export type TransactionType = "income" | "expense";

export interface Transaction {
  id: string;
  type: TransactionType;
  category: string;
  amount: number;
  note: string;
  date: string; // ISO date string YYYY-MM-DD
  createdAt: string;
}

export interface MonthSummary {
  month: string; // YYYY-MM
  totalIncome: number;
  totalExpense: number;
  balance: number;
}

// Category of the adjustment recorded when the user types "Tiền đang có". Counts toward the
// balance but not toward monthly income/expense totals.
export const BALANCE_CATEGORY = "Số dư";

export const EXPENSE_CATEGORIES = [
  { name: "Ăn uống", icon: "🍜", color: "#FF6B6B" },
  { name: "Di chuyển", icon: "🚗", color: "#4ECDC4" },
  { name: "Giải trí", icon: "🎮", color: "#45B7D1" },
  { name: "Mua sắm", icon: "🛍️", color: "#96CEB4" },
  { name: "Y tế", icon: "💊", color: "#FFEAA7" },
  { name: "Hoá đơn", icon: "📱", color: "#DDA0DD" },
  { name: "Giáo dục", icon: "📚", color: "#98D8C8" },
  { name: "Trả nợ", icon: "💸", color: "#9C6ADE" },
  { name: "Khác", icon: "💰", color: "#B0B0B0" },
] as const;

export const INCOME_CATEGORIES = [
  { name: "Lương", icon: "💼", color: "#4CAF50" },
  { name: "Thưởng", icon: "🎁", color: "#81C784" },
  { name: "Phụ cấp", icon: "💵", color: "#A5D6A7" },
  { name: "Đầu tư", icon: "📈", color: "#66BB6A" },
  { name: "Be Income", icon: "🐝", color: "#FFD700" },
  { name: "Khác", icon: "💚", color: "#C8E6C9" },
] as const;

// Monthly plan: pay (or set aside) `monthly` on `dueDay`.
export interface Schedule {
  monthly: number;
  dueDay: number;
  startMonth: string; // YYYY-MM of the first period
  monthsPaid: number; // confirmed periods
  totalMonths: number | null; // debts only
}

export type DebtInput = Omit<Debt, "id" | "paid"> & { paidAmount: number };

// An item on the "Kế hoạch" tab: money to pay back ("debt") or money set aside ("saving").
export interface Debt {
  id: string;
  kind: "debt" | "saving";
  name: string;
  amount: number;
  paid: number;
  note: string;
  schedule: Schedule | null;
}
