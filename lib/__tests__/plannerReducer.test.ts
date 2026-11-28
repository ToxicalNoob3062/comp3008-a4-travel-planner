import { describe, expect, it } from "vitest";
import { initialState, isWhenComplete, plannerReducer } from "../plannerReducer";

describe("plannerReducer: minutes default", () => {
  it("choosing an hour sets the minutes to 00 when none were chosen", () => {
    const state = plannerReducer(initialState, { type: "SET_FIELD", field: "hour", value: "3" });
    expect(state.hour).toBe("3");
    expect(state.minute).toBe("00");
  });

  it("keeps minutes the user already chose", () => {
    const withMinute = plannerReducer(initialState, { type: "SET_FIELD", field: "minute", value: "30" });
    const state = plannerReducer(withMinute, { type: "SET_FIELD", field: "hour", value: "5" });
    expect(state.minute).toBe("30");
  });

  it("clearing the hour does not invent minutes", () => {
    const state = plannerReducer(initialState, { type: "SET_FIELD", field: "hour", value: "" });
    expect(state.minute).toBe("");
  });

  it("hour + AM/PM is now enough for a complete time (the P3 case: 3 PM)", () => {
    let state = plannerReducer(initialState, { type: "SET_MODE", mode: "arrive" });
    state = plannerReducer(state, { type: "SET_FIELD", field: "date", value: "2026-11-29" });
    state = plannerReducer(state, { type: "SET_FIELD", field: "hour", value: "3" });
    state = plannerReducer(state, { type: "SET_MERIDIEM", meridiem: "PM" });
    expect(isWhenComplete(state)).toBe(true);
  });
});
