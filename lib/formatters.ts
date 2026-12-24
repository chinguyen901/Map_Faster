export function formatVND(amount: number): string {
  return amount.toLocaleString("vi-VN") + " đ";
}

export function formatDate(dateStr: string): string {
  const [y, m, d] = dateStr.split("-");
  return `${d}/${m}/${y}`;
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
  const now = new Date();
  return `${getCurrentMonth()}-${String(now.getDate()).padStart(2, "0")}`;
}

export function parseAmount(value: string): number {
  return parseInt(value.replace(/\D/g, ""), 10) || 0;
}

export function formatAmountInput(value: string): string {
  const digits = value.replace(/\D/g, "");
  return digits ? Number(digits).toLocaleString("vi-VN") : "";
}

// Display wording for the stored "Trả nợ" category and its auto-generated notes.
export function displayText(text: string): string {
  return text.replace(/^Trả nợ/, "Hoàn trả");
}
