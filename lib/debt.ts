import { Debt } from "@/types";

// DB row of `loans` → Debt. Shared by the browser and the reminder job.
export function normalizeDebt(r: Record<string, unknown>): Debt {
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
