import { Debt } from "@/types";
import { nextDueDate } from "@/lib/schedule";
import { formatDate, formatVND } from "@/lib/formatters";

// Days until due on which we remind: 2 and 1 days before, the day itself, then up to 3 days late.
const DAYS_BEFORE = 2;
const DAYS_AFTER = 3;

export interface Reminder {
  title: string;
  body: string;
  tag: string;
}

// Unconfirmed periods inside the reminder window. A confirmed period moves `monthsPaid` on,
// so it drops out by itself.
export function buildReminders(items: Debt[], today: string): Reminder[] {
  const reminders: Reminder[] = [];
  for (const item of items) {
    const s = item.schedule;
    let remaining = item.amount - item.paid;
    if (!s) continue;
    for (let i = s.monthsPaid; remaining > 0; i++) {
      const date = nextDueDate({ ...s, monthsPaid: i });
      const days = Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000);
      if (days > DAYS_BEFORE) break;
      const amount = Math.min(s.monthly, remaining);
      remaining -= amount;
      if (days < -DAYS_AFTER) continue;

      const saving = item.kind === "saving";
      const when = days > 0 ? `Còn ${days} ngày` : days === 0 ? "Hôm nay" : `Quá hạn ${-days} ngày`;
      reminders.push({
        title: `${when}: ${saving ? "tiết kiệm" : "trả"} ${item.name}`,
        body: `${formatVND(amount)} · ngày ${formatDate(date)}`,
        tag: `${item.id}-${date}`,
      });
    }
  }
  return reminders;
}

export function todayInVietnam(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(now);
}
