export function formatVND(amount: number): string {
  return amount.toLocaleString("vi-VN") + " đ";
}

export function formatDateShort(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });
}

export function formatMonth(monthStr: string): string {
  const [year, month] = monthStr.split("-");
  return `Tháng ${parseInt(month)}/${year}`;
}

export function getCurrentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export function getTodayISO(): string {
  return new Date().toISOString().split("T")[0];
}

export function parseAmount(value: string): number {
  return parseInt(value.replace(/\D/g, ""), 10) || 0;
}

export function formatAmountInput(value: string): string {
  const digits = value.replace(/\D/g, "");
  return digits ? Number(digits).toLocaleString("vi-VN") : "";
}
