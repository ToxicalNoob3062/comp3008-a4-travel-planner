import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ResultsScreen from "../ResultsScreen";
import { initialState, type PlannerState } from "@/lib/plannerReducer";
import type { Itinerary, Leg } from "@/lib/types";
import { renderWithMotion } from "@/test/motion";

const ride = (lineName: string): Leg => ({ type: "ride", lineName, vehicle: "bus", service: "regular", fromStop: "A", toStop: "B", depart: 0, arrive: 10, path: [] });
const route = (id: string, leave: number, arrive: number, offset: number, legs: Leg[], walk: number): Itinerary => ({
  id, leave, arrive, walkMinutes: walk, summary: legs.map((l) => (l.type === "ride" ? l.lineName : "walk")).join(" → "), offsetMinutes: offset, legs,
});

// The P3 search: arrive by 3:00 PM, three routes in time order, the last one is the closest.
const results = [
  route("a", 13 * 60 + 15, 14 * 60 + 17, 43, [ride("Bus 39"), ride("O-Train Line 1"), ride("Bus 10")], 14),
  route("b", 13 * 60 + 30, 14 * 60 + 28, 32, [ride("Bus 39"), ride("O-Train Line 1")], 9),
  route("c", 13 * 60 + 45, 14 * 60 + 47, 13, [ride("Bus 39"), ride("O-Train Line 1"), ride("Bus 10")], 14),
];

const state: PlannerState = {
  ...initialState, screen: "results", mode: "arrive", date: "2026-11-29", hour: "3", minute: "00", meridiem: "PM",
  to: { id: "carleton", name: "Carleton University", subtitle: "", kind: "place", lat: 0, lon: 0 },
  results, selectedId: "c",
};

function renderResults() {
  renderWithMotion(<ResultsScreen state={state} dispatch={vi.fn()} onShift={vi.fn()} onSend={vi.fn()} onReset={vi.fn()} />);
  return screen.getAllByRole("radio");
}

describe("ResultsScreen: recommended route", () => {
  it("lists the recommended route first, already selected", () => {
    const radios = renderResults();
    expect(radios[0]).toBeChecked();
    expect(radios[0]).toHaveAccessibleName(/Leave 1:45 PM/);
    // The others keep their time order below it.
    expect(radios[1]).toHaveAccessibleName(/Leave 1:15 PM/);
    expect(radios[2]).toHaveAccessibleName(/Leave 1:30 PM/);
  });

  it("shows one Recommended badge with the reason", () => {
    renderResults();
    expect(screen.getAllByText("Recommended")).toHaveLength(1);
    expect(screen.getByText("Arrives closest to 3:00 PM without being late")).toBeInTheDocument();
  });

  it("shows transfers and walking time on every card as separate facts", () => {
    const radios = renderResults();
    const card = (i: number) => within(radios[i].closest("label")!);
    expect(card(0).getByText("2 transfers")).toBeInTheDocument();
    expect(card(0).getByText("14 min walk")).toBeInTheDocument();
    expect(card(2).getByText("1 transfer")).toBeInTheDocument();
    expect(card(2).getByText("9 min walk")).toBeInTheDocument();
  });

  it("marks only the route that is best at a fact, when the routes differ", () => {
    renderResults();
    // Route b (listed third) has the fewest transfers and the least walking.
    expect(screen.getAllByText("· fewest")).toHaveLength(1);
    expect(screen.getAllByText("· least")).toHaveLength(1);
    const radios = screen.getAllByRole("radio");
    expect(within(radios[2].closest("label")!).getByText("· fewest")).toBeInTheDocument();
  });

  it("marks nothing as best when every route has the same transfers and walking", () => {
    const same = results.map((r) => ({ ...r, legs: results[0].legs, walkMinutes: 12 }));
    renderWithMotion(<ResultsScreen state={{ ...state, results: same }} dispatch={vi.fn()} onShift={vi.fn()} onSend={vi.fn()} onReset={vi.fn()} />);
    expect(screen.queryByText("· fewest")).not.toBeInTheDocument();
    expect(screen.queryByText("· least")).not.toBeInTheDocument();
  });

  it("only the recommended route's timing is shown in green", () => {
    const radios = renderResults();
    const chip = (i: number, text: RegExp) => within(radios[i].closest("label")!).getByText(text).closest("span");
    expect(chip(0, /13 min early/)).toHaveClass("bg-[#e8f5e9]");
    expect(chip(1, /43 min early/)).not.toHaveClass("bg-[#e8f5e9]");
  });
});
