/**
 * Optional product expiry date, kept as a plain calendar day ("YYYY-MM-DD").
 * Anything empty or not a real date becomes null, so a bad value never blocks a save.
 */
export function normalizeExpiryDate(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const [y, m, d] = v.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  if (y < 2000 || y > 2100) return null;
  return v;
}
