import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import TimeWheel from "../TimeWheel";
import { renderWithMotion } from "@/test/motion";

const HOURS = ["", ...Array.from({ length: 12 }, (_, i) => String(i + 1))];
const MINUTES = ["", ...Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"))];

function Wheel({ options, label, start = "", onError }: { options: string[]; label: string; start?: string; onError?: (m: string | null) => void }) {
  const [value, setValue] = useState(start);
  return <TimeWheel label={label} unit="x" side="left" options={options} value={value} onChange={setValue} onError={onError} />;
}

const wheel = (name: string) => screen.getByRole("spinbutton", { name });

describe("TimeWheel", () => {
  it("starts with nothing chosen, so no time is picked for the user", () => {
    renderWithMotion(<Wheel options={HOURS} label="Hour" />);
    expect(wheel("Hour")).toHaveAttribute("aria-valuetext", "Not chosen");
    expect(wheel("Hour")).not.toHaveAttribute("aria-valuenow");
  });

  it("typing a digit in the box chooses that value", async () => {
    renderWithMotion(<Wheel options={HOURS} label="Hour" />);
    await userEvent.click(wheel("Hour"));
    await userEvent.keyboard("7");
    expect(wheel("Hour")).toHaveValue("7");
    expect(wheel("Hour")).toHaveAttribute("aria-valuenow", "7");
  });

  it("two digits are read as one number", async () => {
    renderWithMotion(
      <>
        <Wheel options={HOURS} label="Hour" />
        <Wheel options={MINUTES} label="Minute" />
      </>,
    );
    wheel("Hour").focus();
    await userEvent.keyboard("10");
    expect(wheel("Hour")).toHaveAttribute("aria-valuetext", "10");
    wheel("Minute").focus();
    await userEvent.keyboard("30");
    expect(wheel("Minute")).toHaveAttribute("aria-valuetext", "30");
  });

  it("the chosen value is a visible text box that can be typed into", async () => {
    renderWithMotion(<Wheel options={HOURS} label="Hour" />);
    const box = wheel("Hour");
    expect(box.tagName).toBe("INPUT");
    expect(box).toHaveAttribute("inputmode", "numeric");
    await userEvent.type(box, "12");
    expect(box).toHaveValue("12");
    expect(box).toHaveAttribute("aria-valuenow", "12");
  });

  it("an hour outside 1 to 12 is rejected with a message and clears the value", async () => {
    const onError = vi.fn();
    renderWithMotion(<Wheel options={HOURS} label="Hour" onError={onError} />);
    await userEvent.type(wheel("Hour"), "13");
    expect(wheel("Hour")).toHaveAttribute("aria-valuetext", "Not chosen");
    expect(wheel("Hour")).toHaveAttribute("aria-invalid", "true");
    expect(onError).toHaveBeenLastCalledWith("Hour must be a number from 1 to 12.");
    await userEvent.clear(wheel("Hour"));
    await userEvent.type(wheel("Hour"), "0");
    expect(onError).toHaveBeenLastCalledWith("Hour must be a number from 1 to 12.");
  });

  it("minutes above 59 and letters are rejected; fixing the entry clears the message", async () => {
    const onError = vi.fn();
    renderWithMotion(<Wheel options={MINUTES} label="Minute" onError={onError} />);
    await userEvent.type(wheel("Minute"), "75");
    expect(onError).toHaveBeenLastCalledWith("Minute must be a number from 00 to 59.");
    await userEvent.clear(wheel("Minute"));
    await userEvent.type(wheel("Minute"), "ab");
    expect(onError).toHaveBeenLastCalledWith("Use digits only. Minute must be a number from 00 to 59.");
    await userEvent.clear(wheel("Minute"));
    await userEvent.type(wheel("Minute"), "5");
    expect(onError).toHaveBeenLastCalledWith(null);
    expect(wheel("Minute")).toHaveAttribute("aria-valuetext", "05");
  });

  it("a typed minute is shown in its usual form after leaving the box", async () => {
    renderWithMotion(<Wheel options={MINUTES} label="Minute" />);
    await userEvent.type(wheel("Minute"), "5");
    expect(wheel("Minute")).toHaveValue("5");
    await userEvent.tab();
    expect(wheel("Minute")).toHaveValue("05");
  });

  it("a wrong entry stays visible after leaving the box, so the user can see what to fix", async () => {
    renderWithMotion(<Wheel options={HOURS} label="Hour" />);
    await userEvent.type(wheel("Hour"), "99");
    await userEvent.tab();
    expect(wheel("Hour")).toHaveValue("99");
  });

  it("clicking a value on the wheel replaces a wrong entry and clears its message", async () => {
    const onError = vi.fn();
    renderWithMotion(<Wheel options={HOURS} label="Hour" onError={onError} />);
    await userEvent.type(wheel("Hour"), "44");
    expect(onError).toHaveBeenLastCalledWith("Hour must be a number from 1 to 12.");
    await userEvent.click(screen.getByText("4"));
    expect(wheel("Hour")).toHaveAttribute("aria-valuetext", "4");
    expect(onError).toHaveBeenLastCalledWith(null);
  });

  it("arrow keys, Home, End and Page keys move the value", async () => {
    renderWithMotion(<Wheel options={MINUTES} label="Minute" start="10" />);
    wheel("Minute").focus();
    await userEvent.keyboard("{ArrowDown}");
    expect(wheel("Minute")).toHaveAttribute("aria-valuetext", "11");
    await userEvent.keyboard("{ArrowUp}{ArrowUp}");
    expect(wheel("Minute")).toHaveAttribute("aria-valuetext", "09");
    await userEvent.keyboard("{PageDown}");
    expect(wheel("Minute")).toHaveAttribute("aria-valuetext", "14");
    await userEvent.keyboard("{End}");
    expect(wheel("Minute")).toHaveAttribute("aria-valuetext", "59");
    await userEvent.keyboard("{Home}");
    expect(wheel("Minute")).toHaveAttribute("aria-valuetext", "00");
  });

  it("cannot go past either end", async () => {
    renderWithMotion(<Wheel options={HOURS} label="Hour" start="12" />);
    wheel("Hour").focus();
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    expect(wheel("Hour")).toHaveAttribute("aria-valuetext", "12");
  });

  it("deleting the text clears the value and Escape leaves the box", async () => {
    renderWithMotion(<Wheel options={HOURS} label="Hour" start="6" />);
    await userEvent.click(wheel("Hour"));
    await userEvent.keyboard("{Backspace}");
    expect(wheel("Hour")).toHaveAttribute("aria-valuetext", "Not chosen");
    await userEvent.keyboard("{Escape}");
    expect(wheel("Hour")).not.toHaveFocus();
  });

  it("clicking a value chooses it", async () => {
    renderWithMotion(<Wheel options={HOURS} label="Hour" />);
    await userEvent.click(screen.getByText("4"));
    expect(wheel("Hour")).toHaveAttribute("aria-valuetext", "4");
  });

  it("scrolling chooses the value in the middle straight away, without waiting for the wheel to stop", () => {
    renderWithMotion(<Wheel options={HOURS} label="Hour" />);
    const list = screen.getByTestId("Hour-wheel");
    act(() => {
      list.scrollTop = 40 * 3; // three rows down
      list.dispatchEvent(new Event("scroll"));
    });
    expect(wheel("Hour")).toHaveAttribute("aria-valuetext", "3");
    expect(wheel("Hour")).toHaveValue("3");
  });

  it("is reachable with Tab, with one stop per wheel", async () => {
    renderWithMotion(
      <>
        <Wheel options={HOURS} label="Hour" />
        <Wheel options={MINUTES} label="Minute" />
      </>,
    );
    await userEvent.tab();
    expect(wheel("Hour")).toHaveFocus();
    await userEvent.tab();
    expect(wheel("Minute")).toHaveFocus();
  });

  it("the not-chosen row is blank, so no dashes show above the first value", () => {
    renderWithMotion(<Wheel options={MINUTES} label="Minute" start="00" />);
    expect(screen.queryByText("– –")).not.toBeInTheDocument();
  });
});
