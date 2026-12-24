import { Schedule } from "@/types";

// DB columns for a plan; all cleared when it has no monthly schedule.
export function scheduleColumns(s: Schedule | null | undefined) {
  return {
    monthlyPayment: s ? Number(s.monthly) : null,
    totalMonths: s?.totalMonths ? Number(s.totalMonths) : null,
    monthsPaid: s ? Number(s.monthsPaid) : 0,
    dueDay: s ? Number(s.dueDay) : null,
    startMonth: s?.startMonth ?? new Date().toISOString().slice(0, 7),
  };
}
