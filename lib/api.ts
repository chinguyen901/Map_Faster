"use client";
import { Transaction, Debt, DebtInput } from "@/types";

export async function fetchTransactions(month?: string): Promise<Transaction[] | null> {
  const url = month ? `/api/transactions?month=${month}` : "/api/transactions";
  const res = await fetch(url, { credentials: "include" });
  if (res.status === 401) { window.location.href = "/login"; return null; }
  if (!res.ok) return null;
  const rows = await res.json();
  // Normalize DB row → Transaction type
  return rows.map((r: Record<string, unknown>) => ({
    id: r.id as string,
    type: r.type as Transaction["type"],
    category: r.category as string,
    amount: Number(r.amount),
    note: (r.note as string) ?? "",
    date: (r.date as string).slice(0, 10),
    createdAt: r.createdAt as string,
  }));
}

export async function createTransaction(data: {
  type: Transaction["type"];
  category: string;
  amount: number;
  note: string;
  date: string;
}): Promise<Transaction | null> {
  const res = await fetch("/api/transactions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(data),
  });
  if (res.status === 401) { window.location.href = "/login"; return null; }
  if (!res.ok) return null;
  const r = await res.json();
  return {
    id: r.id,
    type: r.type,
    category: r.category,
    amount: Number(r.amount),
    note: r.note ?? "",
    date: r.date.slice(0, 10),
    createdAt: r.createdAt,
  };
}

export async function updateTransaction(id: string, data: {
  type: Transaction["type"];
  category: string;
  amount: number;
  note: string;
  date: string;
}): Promise<Transaction | null> {
  const res = await fetch(`/api/transactions/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(data),
  });
  if (res.status === 401) { window.location.href = "/login"; return null; }
  if (!res.ok) return null;
  const r = await res.json();
  return {
    id: r.id,
    type: r.type,
    category: r.category,
    amount: Number(r.amount),
    note: r.note ?? "",
    date: r.date.slice(0, 10),
    createdAt: r.createdAt,
  };
}

export async function deleteTransactionById(id: string): Promise<boolean> {
  const res = await fetch(`/api/transactions/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
  if (res.status === 401) { window.location.href = "/login"; return false; }
  return res.ok;
}

export async function logout(): Promise<void> {
  await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
  window.location.href = "/login";
}

// --- Plans: debts and savings (both stored in the `loans` table) ---

function normalizeDebt(r: Record<string, unknown>): Debt {
  const kind = r.lenderType === "saving" ? "saving" : "debt";
  const monthly = Number(r.monthlyPayment ?? 0);
  const totalMonths = r.totalMonths != null ? Number(r.totalMonths) : null;
  const monthsPaid = Number(r.monthsPaid ?? 0);
  const schedule = monthly > 0 && r.dueDay != null && (kind === "saving" || totalMonths)
    ? { monthly, dueDay: Number(r.dueDay), startMonth: r.startMonth as string, monthsPaid, totalMonths }
    : null;
  // A monthly debt counts its confirmed periods plus any extra payments.
  const periods = kind === "debt" && schedule ? monthly * monthsPaid : 0;
  return {
    id: r.id as string,
    kind,
    name: r.name as string,
    amount: kind === "debt" && schedule ? monthly * totalMonths! : Number(r.principal),
    paid: periods + Number(r.paidAmount ?? 0),
    note: (r.note as string) ?? "",
    schedule,
  };
}

async function debtRequest(url: string, method: string, body?: unknown): Promise<Response | null> {
  const res = await fetch(url, {
    method,
    credentials: "include",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 401) { window.location.href = "/login"; return null; }
  return res.ok ? res : null;
}

export async function fetchDebts(): Promise<Debt[] | null> {
  const res = await debtRequest("/api/loans", "GET");
  return res ? (await res.json()).map(normalizeDebt) : null;
}

export async function saveDebt(data: DebtInput, id?: string): Promise<Debt | null> {
  const res = await debtRequest(id ? `/api/loans/${id}` : "/api/loans", id ? "PATCH" : "POST", data);
  return res ? normalizeDebt(await res.json()) : null;
}

// `amount` adds to the money paid/saved; `months` confirms that many monthly periods.
export async function payDebt(id: string, amount: number, months = 0): Promise<Debt | null> {
  const res = await debtRequest(`/api/loans/${id}/pay`, "POST", { amount, months });
  return res ? normalizeDebt(await res.json()) : null;
}

export async function deleteDebtById(id: string): Promise<boolean> {
  return (await debtRequest(`/api/loans/${id}`, "DELETE")) !== null;
}

// --- Account ---

export interface UserProfile {
  phone: string;
  email: string;
  createdAt: string;
}

export async function fetchUserProfile(): Promise<UserProfile | null> {
  const res = await fetch("/api/user/me", { credentials: "include" });
  if (res.status === 401) { window.location.href = "/login"; return null; }
  return res.ok ? res.json() : null;
}
