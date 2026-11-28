import { describe, expect, it } from "vitest";
import { recommendedReason, transfersLabel, walkLabel } from "../labels";
import type { Itinerary, Leg } from "../types";

const ride = (lineName: string): Leg => ({ type: "ride", lineName, vehicle: "bus", service: "regular", fromStop: "A", toStop: "B", depart: 0, arrive: 10, path: [] });
const walk: Leg = { type: "walk", from: "A", to: "B", depart: 0, minutes: 5, path: [] };
const trip = (legs: Leg[], walkMinutes = 0): Itinerary => ({ id: "t", leave: 0, arrive: 60, walkMinutes, summary: "", offsetMinutes: 0, legs });

describe("route comparison labels", () => {
  it("counts transfers as rides minus one, ignoring walks", () => {
    expect(transfersLabel(trip([walk, ride("39"), walk]))).toBe("No transfers");
    expect(transfersLabel(trip([ride("39"), walk, ride("1")]))).toBe("1 transfer");
    expect(transfersLabel(trip([ride("39"), ride("1"), ride("10")]))).toBe("2 transfers");
  });

  it("shows total walking time", () => {
    expect(walkLabel(trip([walk], 14))).toBe("14 min walking");
    expect(walkLabel(trip([ride("39")], 0))).toBe("No walking");
  });

  it("explains why the recommended route was chosen", () => {
    expect(recommendedReason("arrive", 15 * 60)).toBe("Arrives closest to 3:00 PM without being late");
    expect(recommendedReason("leave", 8 * 60 + 30)).toBe("Leaves soonest after 8:30 AM");
  });
});
