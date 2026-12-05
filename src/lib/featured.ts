import type { Board, CompanyRow, TokenView } from "./types";

/**
 * The company used as the worked example on the landing page: the largest
 * pure-play treasury that has both a live token market and a reviewed capital
 * structure, so all three lenses have something to say.
 */
export function featured(board: Board | undefined): { row: CompanyRow; token: TokenView } | null {
  if (!board) return null;
  const candidates = board.rows.filter((r) => r.primaryToken >= 0);
  const pick =
    candidates.find((r) => r.entityId === "forward-industries") ??
    candidates.find((r) => r.capital && r.kind === "treasury") ??
    candidates.find((r) => r.kind === "treasury") ??
    candidates[0];
  return pick ? { row: pick, token: pick.tokens[pick.primaryToken] } : null;
}
