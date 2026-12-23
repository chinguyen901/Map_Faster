"use client";
import { Transaction, Debt } from "@/types";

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

// --- Debts (stored in the `loans` table) ---

// Older rows may be fixed-schedule loans; show them as "total still to pay".
function normalizeDebt(r: Record<string, unknown>): Debt {
  const monthly = Number(r.monthlyPayment ?? 0);
  const months = Number(r.totalMonths ?? 0);
  const scheduled = monthly > 0 && months > 0;
  return {
    id: r.id as string,
    name: r.name as string,
    amount: scheduled ? monthly * months : Number(r.principal),
    paid: Number(r.paidAmount ?? 0) + (scheduled ? monthly * Number(r.monthsPaid ?? 0) : 0),
    note: (r.note as string) ?? "",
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

export async function saveDebt(data: Omit<Debt, "id">, id?: string): Promise<Debt | null> {
  const res = await debtRequest(id ? `/api/loans/${id}` : "/api/loans", id ? "PATCH" : "POST", data);
  return res ? normalizeDebt(await res.json()) : null;
}

export async function payDebt(id: string, amount: number): Promise<Debt | null> {
  const res = await debtRequest(`/api/loans/${id}/pay`, "POST", { amount });
  return res ? normalizeDebt(await res.json()) : null;
}

export async function deleteDebtById(id: string): Promise<boolean> {
  return (await debtRequest(`/api/loans/${id}`, "DELETE")) !== null;
}
