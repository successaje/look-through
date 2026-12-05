import type { MarketClock } from "./types";

/**
 * Whether the US stock market is in its regular session.
 *
 * Tokenized shares trade around the clock; the shares they track do not. When
 * the market is closed the "share price" is the last close, and any gap between
 * token and share is the token market's own guess. The UI says which is which.
 *
 * Exchange holidays are not modelled; on those days this reports "open".
 */
export function marketClock(now: Date): MarketClock {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const weekday = get("weekday");
  const minutes = (Number(get("hour")) % 24) * 60 + Number(get("minute"));
  const OPEN = 9 * 60 + 30;
  const CLOSE = 16 * 60;
  const weekend = weekday === "Sat" || weekday === "Sun";
  const open = !weekend && minutes >= OPEN && minutes < CLOSE;

  if (open) return { open, label: "US market open" };

  let next: string;
  if (!weekend && minutes < OPEN) next = "today";
  else if (weekday === "Fri" || weekday === "Sat" || weekday === "Sun") next = "Mon";
  else next = "tomorrow";
  return { open, label: `US market closed · opens ${next} 9:30 ET` };
}
