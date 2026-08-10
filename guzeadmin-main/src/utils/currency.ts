/** Format Rwandan Franc (whole RWF, no decimals): 1000000 → "1,000,000 RWF" */
export function formatFrw(
  amount: number | string | null | undefined,
  fallback = "—"
): string {
  if (amount == null || amount === "") return fallback;
  const num = Number(amount);
  if (!Number.isFinite(num)) return fallback;
  return `${Math.round(num).toLocaleString("en-US")} RWF`;
}

/** Format amount with currency — RWF/FRW uses comma + RWF suffix */
export function formatMoney(
  amount: number | string | null | undefined,
  currency?: string | null,
  fallback = "—"
): string {
  const code = String(currency || "RWF").toUpperCase();
  if (code === "FRW" || code === "RWF") return formatFrw(amount, fallback);

  const num = Number(amount);
  if (!Number.isFinite(num)) return fallback;
  return `${num.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ${code}`;
}
