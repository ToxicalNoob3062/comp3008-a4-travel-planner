// Wording for how a route compares with the time the user asked for.
import { formatTime } from "./time";
import type { Itinerary, TimeMode } from "./types";

export function timingNote(itinerary: Itinerary, mode: TimeMode): string {
  const n = itinerary.offsetMinutes;
  if (mode === "arrive") return n === 0 ? "right on time" : `${n} min early`;
  return n === 0 ? "leaves right at your time" : `leaves ${n} min after your time`;
}

export function resultsTitle(mode: TimeMode, time: number): string {
  return mode === "arrive" ? `Routes arriving by ${formatTime(time)}` : `Routes leaving from ${formatTime(time)}`;
}

/** Label for the earlier/later buttons, e.g. "Arrive by 5:15 PM". */
export function shiftLabel(mode: TimeMode, time: number): string {
  return `${mode === "arrive" ? "Arrive by" : "Leave at"} ${formatTime(time)}`;
}

/** Number of changes between vehicles, e.g. "1 transfer" or "No transfers". */
export function transferCount(itinerary: Itinerary): number {
  return Math.max(0, itinerary.legs.filter((leg) => leg.type === "ride").length - 1);
}

export function transfersLabel(itinerary: Itinerary): string {
  const transfers = transferCount(itinerary);
  if (transfers === 0) return "No transfers";
  return transfers === 1 ? "1 transfer" : `${transfers} transfers`;
}

/** Total walking on the trip, e.g. "14 min walk". */
export function walkLabel(itinerary: Itinerary): string {
  return itinerary.walkMinutes === 0 ? "No walking" : `${itinerary.walkMinutes} min walk`;
}

/** Why the pre-selected route is the recommended one, in plain words. */
export function recommendedReason(mode: TimeMode, time: number): string {
  return mode === "arrive"
    ? `Arrives closest to ${formatTime(time)} without being late`
    : `Leaves soonest after ${formatTime(time)}`;
}
