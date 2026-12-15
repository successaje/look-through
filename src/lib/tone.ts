/**
 * Colour for a look-through multiple. Below $1.00 is a discount and is green.
 * At or above $1.00 is not a warning, so it is plain ink. Red is kept for the
 * one case that is a finding in itself: nothing left for shareholders after debt.
 */
export function multipleTone(multiple: number | null | undefined, empty = false): string {
  if (empty) return "text-premium";
  if (multiple === null || multiple === undefined) return "text-faint";
  return multiple < 1 ? "text-discount" : "text-over";
}

export function multipleColor(multiple: number | null | undefined, empty = false): string {
  if (empty) return "var(--premium)";
  if (multiple === null || multiple === undefined) return "var(--fg-faint)";
  return multiple < 1 ? "var(--discount)" : "var(--over)";
}
