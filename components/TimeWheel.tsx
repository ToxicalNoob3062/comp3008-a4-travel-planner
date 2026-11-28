"use client";

// A scrollable "wheel" for picking one value, like the time picker on a phone.
// The chosen value in the middle band is a text box: click it and type the number (usability fix,
// P2 and P4 expected to type or pick the time directly). What is typed is checked: digits only, and inside
// the wheel's range. A wrong entry clears the value and reports a message through onError.
// Mouse / touch: scroll or drag the wheel, or click a value above or below the band.
// Keyboard: Tab to the box (the band turns red while focused), type the number, or use the arrow keys,
// Page Up/Down, Home/End. Escape or Tab leaves.
import { useEffect, useRef, useState } from "react";

const ROW = 40; // height of one value, in px
const VISIBLE = 3; // values shown at once
const TYPING_PAUSE_MS = 1000; // digits typed within this time are read as one number

interface TimeWheelProps {
  /** Name read by screen readers, e.g. "Hour". */
  label: string;
  /** Unit shown beside the chosen value inside the band, e.g. "hour". */
  unit: string;
  /** Which end of the shared band this wheel is, so two wheels side by side look like one pill. */
  side: "left" | "right";
  /** Choices in order. An empty string is the "not chosen yet" position, shown as a dash. */
  options: string[];
  value: string;
  onChange: (value: string) => void;
  /** How far Page Up / Page Down move. */
  pageStep?: number;
  /** Id of the text that explains how to use the wheel. */
  describedBy?: string;
  /** Called with a message when the typed text is not a valid value, and with null once it is. */
  onError?: (message: string | null) => void;
}

/** Text typed into the box, remembered together with the value it belongs to. */
interface Draft {
  text: string;
  /** The value when this text was typed. If the value changes another way (scroll, click), the draft is dropped. */
  base: string;
  error: string | null;
}

const WHEEL_STEP_PX = 40; // mouse-wheel travel over the box that moves one value

export default function TimeWheel({ label, unit, side, options, value, onChange, pageStep = 5, describedBy, onError }: TimeWheelProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  /** True while the wheel is animating to a new value: the rows roll through the band and the box text steps aside. */
  const [rolling, setRolling] = useState(false);
  /** Mouse-wheel travel over the box not yet turned into a step. */
  const wheelTravel = useRef(0);
  /** The row an animated scroll is heading to, or null when the wheel is not animating. */
  const animatingTo = useRef<number | null>(null);
  const animationTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Digits typed so far, e.g. "1" while waiting to see if "0" follows. */
  const typed = useRef("");
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const index = Math.max(0, options.indexOf(value));
  const choices = options.filter((option) => option !== "");
  const rangeMessage = `${label} must be a number from ${choices[0]} to ${choices[choices.length - 1]}.`;
  // A draft only counts while the value is still the one it was typed against.
  const liveDraft = draft !== null && draft.base === value ? draft : null;
  const error = liveDraft?.error ?? null;
  const shown = liveDraft ? liveDraft.text : value;

  // Tell the parent whenever the message changes, including when a scroll or click replaces a wrong entry.
  const onErrorRef = useRef(onError);
  useEffect(() => {
    onErrorRef.current = onError;
  });
  useEffect(() => {
    onErrorRef.current?.(error);
  }, [error]);

  // Keep the wheel lined up with the value (for example after an earlier/later search changes the time).
  // Skipped while an animated scroll is already on its way to that value.
  useEffect(() => {
    const list = listRef.current;
    if (!list || animatingTo.current === index) return;
    if (Math.round(list.scrollTop / ROW) !== index) list.scrollTop = index * ROW;
  }, [index]);

  useEffect(
    () => () => {
      if (animationTimer.current) clearTimeout(animationTimer.current);
      if (typingTimer.current) clearTimeout(typingTimer.current);
    },
    [],
  );

  const stopAnimating = () => {
    animatingTo.current = null;
    if (animationTimer.current) clearTimeout(animationTimer.current);
    setRolling(false);
  };

  /** Chooses a row: the value changes straight away and the wheel scrolls to it. */
  const select = (next: number) => {
    const list = listRef.current;
    const target = Math.min(options.length - 1, Math.max(0, next));
    if (list) {
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      stopAnimating();
      if (reduceMotion || Math.round(list.scrollTop / ROW) === target) {
        list.scrollTop = target * ROW;
      } else {
        animatingTo.current = target;
        setRolling(true);
        // Safety net in case the browser never reports reaching the row.
        animationTimer.current = setTimeout(stopAnimating, 800);
        list.scrollTo({ top: target * ROW, behavior: "smooth" });
      }
    }
    if (options[target] !== value) onChange(options[target]);
  };

  // Scrolling by hand: the value in the middle band is the choice straight away.
  const onScroll = () => {
    const list = listRef.current;
    if (!list) return;
    const current = Math.min(options.length - 1, Math.max(0, Math.round(list.scrollTop / ROW)));
    if (animatingTo.current !== null) {
      // Rows passed during an animated scroll are not choices; only the destination is.
      if (current === animatingTo.current) stopAnimating();
      return;
    }
    if (options[current] !== value) onChange(options[current]);
  };

  /** Typing digits: "7" goes to 7; "1" then "0" goes to 10. */
  const typeDigit = (digit: string) => {
    const find = (text: string) => options.findIndex((option) => option !== "" && Number(option) === Number(text));
    let text = typed.current + digit;
    let match = text.length <= 2 ? find(text) : -1;
    if (match === -1) {
      // The two digits together are not a valid value, so start again from this digit.
      text = digit;
      match = find(text);
    }
    typed.current = match === -1 ? "" : text;
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => (typed.current = ""), TYPING_PAUSE_MS);
    if (match !== -1) select(match);
  };

  /** Typing in the box: check the text, then choose the matching value or report what is wrong. */
  const onType = (event: React.ChangeEvent<HTMLInputElement>) => {
    const text = event.target.value.trim();
    if (text === "") {
      setDraft({ text, base: "", error: null });
      if (value !== "") onChange("");
      return;
    }
    if (!/^\d+$/.test(text)) {
      setDraft({ text, base: "", error: `Use digits only. ${rangeMessage}` });
      if (value !== "") onChange("");
      return;
    }
    const match = text.length <= 2 ? options.findIndex((option) => option !== "" && Number(option) === Number(text)) : -1;
    if (match === -1) {
      setDraft({ text, base: "", error: rangeMessage });
      if (value !== "") onChange("");
      return;
    }
    setDraft({ text, base: options[match], error: null });
    // The wheel rolls from the current value to the typed one, so the change is visible (unless reduced motion is on).
    select(match);
  };

  /** Leaving the box shows the value in its usual form (5 becomes 05 for minutes); a wrong entry stays visible. */
  const onBoxBlur = () => {
    if (!error) setDraft(null);
  };

  /** The mouse wheel over the box moves the wheel, as it does over the rest of the band. */
  const onBoxWheel = (event: React.WheelEvent<HTMLInputElement>) => {
    if (document.activeElement !== event.currentTarget) return;
    wheelTravel.current += event.deltaY;
    const steps = Math.trunc(wheelTravel.current / WHEEL_STEP_PX);
    if (steps !== 0) {
      wheelTravel.current -= steps * WHEEL_STEP_PX;
      setDraft(null);
      select(index + steps);
    }
  };

  const onBoxKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      event.currentTarget.blur();
      return;
    }
    const moves: Record<string, number> = {
      ArrowDown: index + 1,
      ArrowUp: index - 1,
      PageDown: index + pageStep,
      PageUp: index - pageStep,
      Home: options[0] === "" ? 1 : 0,
      End: options.length - 1,
    };
    if (event.key in moves) {
      event.preventDefault();
      setDraft(null);
      select(moves[event.key]);
    }
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (/^\d$/.test(event.key)) {
      event.preventDefault();
      typeDigit(event.key);
      return;
    }
    if (event.key === "Escape") {
      event.currentTarget.blur();
      return;
    }
    const moves: Record<string, number> = {
      ArrowDown: index + 1,
      ArrowUp: index - 1,
      PageDown: index + pageStep,
      PageUp: index - pageStep,
      Home: options[0] === "" ? 1 : 0,
      End: options.length - 1,
      Backspace: 0,
      Delete: 0,
    };
    if (event.key in moves) {
      event.preventDefault();
      typed.current = "";
      select(moves[event.key]);
    }
  };

  const rounded = side === "left" ? "rounded-l-full" : "rounded-r-full";
  return (
    // The wrapper clips the list, which is wider than it, so the scrollbar is never visible in any browser.
    // `overflow-clip` (not hidden) so the browser can never scroll the wrapper sideways and shift the band.
    // `group` lets the band, the chosen value and the unit change colour while the wheel has focus.
    <div className="group relative w-[104px] overflow-clip">
      {/* The band marks the chosen value: grey normally, red while the wheel is focused. */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-10 h-10 border border-[#bdbdc2] bg-[#f2f2f4] transition-colors group-focus-within:border-2 group-focus-within:border-brand group-focus-within:bg-brand-tint ${rounded} ${
          side === "left" ? "border-r-0 group-focus-within:border-r-2" : "border-l-0 group-focus-within:border-l-2"
        }`}
      />
      {/* The unit stays in the band beside the chosen value, like a phone's timer picker. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-10 left-[54px] flex h-10 items-center text-sm font-semibold text-ink group-focus-within:text-brand"
      >
        {unit}
      </span>
      {/* The chosen value is a text box, so it can be typed. The text cursor and the tip below say it is editable. */}
      <input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        maxLength={3}
        role="spinbutton"
        aria-label={label}
        aria-describedby={describedBy}
        aria-invalid={error ? true : undefined}
        aria-valuemin={Number(choices[0] ?? 0)}
        aria-valuemax={Number(choices[choices.length - 1])}
        aria-valuenow={value === "" ? undefined : Number(value)}
        aria-valuetext={value === "" ? "Not chosen" : value}
        placeholder="– –"
        value={shown}
        onChange={onType}
        onFocus={(event) => event.currentTarget.select()}
        onBlur={onBoxBlur}
        onKeyDown={onBoxKeyDown}
        onWheel={onBoxWheel}
        className={`absolute top-[46px] z-[1] h-7 w-9 cursor-text rounded bg-transparent pr-0.5 text-right text-lg font-semibold tabular-nums outline-none placeholder:text-ink ${
          side === "left" ? "left-[12px]" : "left-[10px]"
        } ${rolling ? "text-transparent caret-transparent" : error ? "text-[#d32f2f]" : "text-ink group-focus-within:text-brand"}`}
      />
      <div
        ref={listRef}
        // The box in the band is the control screen readers and Tab use; the list is for pointer and touch.
        aria-hidden="true"
        tabIndex={-1}
        data-testid={`${label}-wheel`}
        onScroll={onScroll}
        onKeyDown={onKeyDown}
        // A wheel, touch or drag by the user takes over from any animated scroll.
        onWheel={stopAnimating}
        onTouchStart={stopAnimating}
        className="time-wheel relative w-[calc(100%+32px)] snap-y snap-mandatory overflow-y-scroll pr-8 outline-none"
        style={{ height: ROW * VISIBLE, paddingBlock: ROW }}
      >
        {options.map((option, i) => (
          <div
            key={option}
            aria-hidden="true"
            onClick={() => {
              setDraft(null);
              select(i);
            }}
            className={`flex cursor-pointer snap-center items-center justify-end pr-[58px] text-lg tabular-nums select-none ${
              i === index ? (rolling ? "font-semibold text-ink group-focus-within:text-brand" : "font-semibold text-transparent") : "text-[rgba(57,56,63,0.55)] hover:text-ink"
            }`}
            style={{ height: ROW }}
          >
            {/* The chosen row is drawn by the text box on top of it. */}
            {/* The "not chosen" row is blank, so nothing odd shows above the first value. */}
            {option === "" ? "" : option}
          </div>
        ))}
      </div>
    </div>
  );
}
