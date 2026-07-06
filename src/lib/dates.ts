export type BillUrgency = "overdue" | "due-soon" | "upcoming" | "paid" | "no-date";

export function billUrgency(dueDate: Date | string | null, status: string): BillUrgency {
  if (status === "paid") return "paid";
  if (!dueDate) return "no-date";

  const due = new Date(dueDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  due.setHours(0, 0, 0, 0);

  const daysUntil = Math.round((due.getTime() - today.getTime()) / 86_400_000);

  if (daysUntil < 0) return "overdue";
  if (daysUntil <= 7) return "due-soon";
  return "upcoming";
}

export function formatFriendlyDate(dueDate: Date | string | null): string {
  if (!dueDate) return "No date found";
  const due = new Date(dueDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dueMidnight = new Date(due);
  dueMidnight.setHours(0, 0, 0, 0);

  const daysUntil = Math.round((dueMidnight.getTime() - today.getTime()) / 86_400_000);

  const dateStr = due.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  if (daysUntil === 0) return `Today, ${dateStr}`;
  if (daysUntil === 1) return `Tomorrow, ${dateStr}`;
  if (daysUntil === -1) return `Yesterday, ${dateStr}`;
  if (daysUntil > 0) return `In ${daysUntil} days — ${dateStr}`;
  return `${Math.abs(daysUntil)} days ago — ${dateStr}`;
}

export function formatMoney(amount: number | null | undefined, currency = "USD"): string {
  if (amount === null || amount === undefined) return "Amount unknown";
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

export function monthlyEquivalent(amount: number | null | undefined, frequency: string | null | undefined): number {
  if (!amount) return 0;
  switch (frequency) {
    case "weekly":
      return amount * 4.345;
    case "yearly":
      return amount / 12;
    default:
      return amount; // monthly, or unknown -> treat as monthly
  }
}
