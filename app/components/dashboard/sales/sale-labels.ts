/** Words for a stored sale status, for receipts lists and sale details. */
export function saleStatusLabel(status: string | null | undefined): string {
  if (!status) return "Not recorded";
  if (status === "completed") return "Done";
  if (status === "partially_refunded") return "Part returned";
  if (status === "refunded") return "Returned";
  if (status === "voided") return "Void";
  const words = status.replace(/_/g, " ");
  return words[0]!.toUpperCase() + words.slice(1);
}
