import { BALANCE_CATEGORY, Debt, Transaction } from "@/types";
import { nextInstallment } from "@/lib/schedule";
import { formatVND } from "@/lib/formatters";

// How the buddy addresses the user. Change here to rename everywhere.
export const BUDDY_CALL = "chủ nhân";

const STORAGE_KEY = "buddy-off";
const EVENT = "buddy-toggle";

export function isBuddyOff(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function setBuddyOff(off: boolean) {
  try {
    if (off) localStorage.setItem(STORAGE_KEY, "1");
    else localStorage.removeItem(STORAGE_KEY);
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}

export const BUDDY_EVENT = EVENT;

export interface BuddyContext {
  hour: number; // 0-23, local time
  today: string; // YYYY-MM-DD
  transactions: Transaction[];
  debts: Debt[];
}

export interface BuddyLines {
  // Said when the app opens: the most useful line right now.
  first: string;
  // Said now and then while the buddy runs around, and when it is tapped.
  pool: string[];
}

const pick = <T,>(items: T[]): T => items[Math.floor(Math.random() * items.length)];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function greetings(hour: number): string[] {
  const c = BUDDY_CALL;
  if (hour >= 5 && hour < 11)
    return [`Gâu gâu! Chào buổi sáng ${c}! Hôm nay ${c} thế nào ạ?`, `Sáng rồi, ${c} ăn sáng chưa ạ?`, `Chúc ${c} một ngày thật nhiều năng lượng!`];
  if (hour >= 11 && hour < 14)
    return [`Trưa rồi, ${c} nhớ ăn cơm nha!`, `${c} có mệt không ạ? Nghỉ trưa một chút đi!`, `Gâu! Chào ${c}, buổi trưa của ${c} ổn không ạ?`];
  if (hour >= 14 && hour < 18)
    return [`Chiều rồi, ${c} có mệt không ạ?`, `Cố lên ${c} ơi, sắp hết ngày rồi!`, `${c} nhớ uống nước nha!`];
  if (hour >= 18 && hour < 22)
    return [`Gâu! Chào buổi tối ${c}! Hôm nay thế nào ạ?`, `Một ngày dài rồi, ${c} vất vả quá!`, `Tối rồi, ${c} đã ăn tối chưa ạ?`];
  return [`Khuya rồi, ${c} nghỉ ngơi đi ạ!`, `${c} ngủ sớm cho khoẻ nha!`, `Muộn rồi đó ạ, mai làm tiếp nha ${c}!`];
}

// Small talk that fits any time of day, so the buddy keeps chatting while it runs around.
function funLines(): string[] {
  const c = BUDDY_CALL;
  return [
    `Gâu gâu! Em đang canh tiền cho ${c} nè!`,
    `Em chạy một vòng cho vui thôi ạ!`,
    `Tiết kiệm hôm nay, ăn xương ngày mai! Gâu!`,
    `Em đeo balo đựng tiền cho ${c} đó!`,
    `${c} nhớ ghi chi tiêu nha, gâu!`,
    `Hôm nay ${c} có cười chưa ạ?`,
  ];
}

// Lines chosen from the user's own data. Each is only added when it really applies.
function dataLines({ hour, today, transactions, debts }: BuddyContext): { urgent: string[]; extra: string[] } {
  const c = BUDDY_CALL;
  const urgent: string[] = [];
  const extra: string[] = [];

  for (const debt of debts) {
    const next = nextInstallment(debt, today);
    if (!next || next.daysLeft > 2) continue;
    const verb = debt.kind === "saving" ? "để dành" : "trả";
    const when = next.daysLeft < 0 ? `đã quá hạn ${-next.daysLeft} ngày` : next.daysLeft === 0 ? "đến hạn hôm nay" : `còn ${next.daysLeft} ngày nữa`;
    urgent.push(`Khoản ${verb} "${debt.name}" ${when} (${formatVND(next.amount)}) đó ạ!`);
  }

  for (const debt of debts) {
    if (debt.kind === "saving" && debt.amount > 0 && debt.paid >= debt.amount)
      urgent.push(`Mục tiêu "${debt.name}" đủ tiền rồi! Giỏi quá ${c} ơi!`);
  }

  const spentToday = transactions.some((t) => t.date === today && t.category !== BALANCE_CATEGORY);
  if (!spentToday && hour >= 18) extra.push(`Hôm nay ${c} chưa ghi gì hết nè. Có phát sinh gì không ạ?`);

  const saved = debts.filter((d) => d.kind === "saving").reduce((s, d) => s + d.paid, 0);
  if (saved > 0) extra.push(`${c} đã để dành được ${formatVND(saved)} rồi, tuyệt quá!`);

  return { urgent, extra };
}

export function buildBuddyLines(ctx: BuddyContext): BuddyLines {
  const { urgent, extra } = dataLines(ctx);
  const greet = greetings(ctx.hour);
  return {
    first: cap(urgent.length > 0 ? urgent[0] : pick([...greet, ...extra])),
    pool: [...greet, ...funLines(), ...urgent, ...extra].map(cap),
  };
}

export { pick as pickRandom };
