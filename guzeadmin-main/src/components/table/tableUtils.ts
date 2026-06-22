export type StatusVariant = "success" | "warning" | "danger" | "info" | "neutral";

export function getStatusVariant(status?: string | null): StatusVariant {
  const s = (status || "").toLowerCase().trim();
  if (["rejected", "failed", "overdue", "cancelled", "refunded", "inactive"].includes(s)) {
    return "danger";
  }
  if (["approved", "active", "done", "paid", "completed", "delivered", "shipped", "dispatch"].includes(s)) {
    return "success";
  }
  if (["pending", "awaiting", "awaiting approval", "processing", "waiting"].includes(s)) {
    return "warning";
  }
  if (["on track", "in progress"].includes(s)) {
    return "info";
  }
  return "neutral";
}

export function isAlertRow(status?: string | null): boolean {
  return getStatusVariant(status) === "danger";
}

export function getTableRowClass(status?: string | null): string {
  return isAlertRow(status) ? "guze-table-row--alert" : "";
}
