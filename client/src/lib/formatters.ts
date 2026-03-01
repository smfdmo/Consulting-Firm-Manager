export function formatCurrency(amount: number | string | null | undefined): string {
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  if (num == null || isNaN(num)) return "$0.00";
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(num);
}

export function formatDate(date: string | null | undefined): string {
  if (!date) return "";
  return new Date(date + "T00:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatHours(hours: number | string | null | undefined): string {
  const num = typeof hours === "string" ? parseFloat(hours) : hours;
  if (num == null || isNaN(num)) return "0h";
  return `${num.toFixed(1)}h`;
}

export function getStatusColor(status: string): string {
  switch (status) {
    case "active": return "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400";
    case "pipeline": return "bg-blue-500/10 text-blue-700 dark:text-blue-400";
    case "on hold": return "bg-amber-500/10 text-amber-700 dark:text-amber-400";
    case "closed": return "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400";
    case "draft": return "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400";
    case "sent": return "bg-blue-500/10 text-blue-700 dark:text-blue-400";
    case "paid": return "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400";
    case "overdue": return "bg-red-500/10 text-red-700 dark:text-red-400";
    case "prospect": return "bg-purple-500/10 text-purple-700 dark:text-purple-400";
    case "done": return "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400";
    case "in-progress": return "bg-blue-500/10 text-blue-700 dark:text-blue-400";
    case "todo": return "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400";
    default: return "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400";
  }
}

export function getEntityBadge(entity: string): string {
  return entity === "SPS"
    ? "bg-blue-500/10 text-blue-700 dark:text-blue-400"
    : "bg-violet-500/10 text-violet-700 dark:text-violet-400";
}

export function formatPhoneNumber(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 10);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
}

export function getPriorityColor(priority: string): string {
  switch (priority) {
    case "high": return "bg-red-500/10 text-red-700 dark:text-red-400";
    case "medium": return "bg-amber-500/10 text-amber-700 dark:text-amber-400";
    case "low": return "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400";
    default: return "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400";
  }
}
