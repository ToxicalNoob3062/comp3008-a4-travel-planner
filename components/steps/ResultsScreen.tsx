"use client";

// Results: on-time routes, with the one closest to the requested time already selected.
// Usability fix (P1 was overwhelmed by the choices; P3 asked what the difference was and why the third route was
// selected first): the recommended route is listed first with a "Recommended" badge and the reason, and every
// card shows its transfers and walking time so the routes can be compared at a glance.
import type { Dispatch, ReactNode } from "react";
import Alert from "@mui/material/Alert";
import AlertTitle from "@mui/material/AlertTitle";
import Button from "@mui/material/Button";
import ChevronLeft from "@mui/icons-material/ChevronLeft";
import ChevronRight from "@mui/icons-material/ChevronRight";
import DirectionsWalk from "@mui/icons-material/DirectionsWalk";
import Schedule from "@mui/icons-material/Schedule";
import Star from "@mui/icons-material/Star";
import SwapHoriz from "@mui/icons-material/SwapHoriz";
import FadeUp from "@/components/motion/FadeUp";
import LayoutMotion from "@/components/motion/LayoutMotion";
import Pop from "@/components/motion/Pop";
import SelectionHighlight from "@/components/motion/SelectionHighlight";
import StepCard from "@/components/StepCard";
import { recommendedReason, resultsTitle, shiftLabel, timingNote, transferCount, transfersLabel, walkLabel } from "@/lib/labels";
import { requestedTime, type Action, type PlannerState } from "@/lib/plannerReducer";
import { formatDateShort, formatTime } from "@/lib/time";
import { tripLink } from "@/lib/tripLink";

export const SHIFT_MINUTES = 15;

interface ResultsScreenProps {
  state: PlannerState;
  dispatch: Dispatch<Action>;
  onShift: (minutes: number) => void;
  onSend: () => void;
  onReset: () => void;
}

export default function ResultsScreen({ state, dispatch, onShift, onSend, onReset }: ResultsScreenProps) {
  const mode = state.mode ?? "arrive";
  const time = requestedTime(state) ?? 0;
  const busy = state.search.status === "loading";
  const { send } = state;
  const sentRoute = send.status === "sent" ? state.results.find((r) => r.id === send.itineraryId) : undefined;
  // The first result in arrive-by order is the earliest; the pre-selected "closest" one is the best match.
  const bestId = mode === "arrive" ? state.results[state.results.length - 1]?.id : state.results[0]?.id;
  // The recommended route comes first; the others keep their time order below it.
  const best = state.results.find((r) => r.id === bestId);
  const routes = best ? [best, ...state.results.filter((r) => r.id !== bestId)] : state.results;
  // Explicit differences: a fact is highlighted only on the route(s) that are best at it, and only when the routes differ.
  const transfers = state.results.map(transferCount);
  const walks = state.results.map((r) => r.walkMinutes);
  const fewestTransfers = Math.min(...transfers);
  const leastWalking = Math.min(...walks);
  const transfersDiffer = new Set(transfers).size > 1;
  const walksDiffer = new Set(walks).size > 1;
  const origin = state.acceptedStops.from?.stopName ?? state.from?.name ?? "";

  return (
    <StepCard
      title={resultsTitle(mode, time)}
      headerAction={
        <Button startIcon={<ChevronLeft />} onClick={() => dispatch({ type: "GO", screen: "review" })}>
          Edit trip
        </Button>
      }
      footer={
        send.status === "sent" ? (
          <Button variant="outlined" size="large" fullWidth onClick={onReset}>
            Plan another trip
          </Button>
        ) : (
          // Phone: the two buttons sit side by side in the bar at the bottom of the screen, always in reach.
          <div className="flex flex-col gap-1.5 sm:gap-3">
            <p className="text-xs text-muted sm:text-sm">Not quite right? Search 15 minutes earlier or later.</p>
            <div className="grid grid-cols-2 gap-2">
              <Button
                className="!px-2 !text-[13px] !leading-tight sm:!px-[22px] sm:!text-[15px]"
                variant="contained"
                size="large"
                startIcon={<ChevronLeft />}
                disabled={busy || time - SHIFT_MINUTES < 0}
                onClick={() => onShift(-SHIFT_MINUTES)}
              >
                {shiftLabel(mode, time - SHIFT_MINUTES)}
              </Button>
              <Button
                className="!px-2 !text-[13px] !leading-tight sm:!px-[22px] sm:!text-[15px]"
                variant="contained"
                size="large"
                endIcon={<ChevronRight />}
                disabled={busy || time + SHIFT_MINUTES > 1439}
                onClick={() => onShift(SHIFT_MINUTES)}
              >
                {shiftLabel(mode, time + SHIFT_MINUTES)}
              </Button>
            </div>
          </div>
        )
      }
    >
      <p className="-mt-3 text-[13px] text-muted sm:text-sm">
        {formatDateShort(state.date)} · {origin} → {state.to?.name}
      </p>

      <LayoutMotion>
      <fieldset className="flex flex-col gap-2 sm:gap-3" aria-busy={busy}>
        <legend className="visually-hidden">Choose a route</legend>
        {routes.map((route, i) => {
          const selected = route.id === state.selectedId;
          const recommended = route.id === bestId;
          return (
            // Route cards arrive one after another, so the list reads top to bottom.
            <FadeUp
              // The requested time is part of the key, so an earlier/later search brings in a fresh,
              // staggered list even when some of the same routes are in it.
              key={`${time}-${route.id}`}
              order={i}
              delay={0.1}
              // Every card has the same size and border; the selected look is a separate layer that slides between cards.
              className={`relative flex flex-wrap items-center gap-3 rounded-lg border bg-white px-3 py-2.5 sm:px-4 sm:py-3 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#1976d2] ${
                selected ? "border-transparent" : "border-line hover:border-ink"
              }`}
            >
              {selected ? <SelectionHighlight group="route" className="rounded-lg border-2 border-brand bg-brand-tint" /> : null}
              <label className="relative flex min-w-[220px] flex-1 cursor-pointer items-start gap-2.5 sm:gap-3">
                <input
                  type="radio"
                  name="route"
                  className="mt-1 size-4 accent-[#d30f1d] sm:mt-1.5"
                  checked={selected}
                  onChange={() => dispatch({ type: "SELECT_ROUTE", id: route.id })}
                />
                <span className="flex flex-col gap-0.5">
                  {recommended ? (
                    // The badge and its reason answer "why is this one selected?" before the user has to ask.
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 pr-24 sm:pr-0">
                      <span className="rounded-full bg-brand px-2 py-0.5 text-[11px] font-semibold tracking-wide text-white uppercase">
                        Recommended
                      </span>
                      <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-brand-dark">
                        <Star aria-hidden="true" sx={{ fontSize: 16 }} />
                        {recommendedReason(mode, time)}
                      </span>
                    </span>
                  ) : null}
                  <span className="text-base font-medium text-ink sm:text-lg">
                    Leave {formatTime(route.leave)} <span aria-hidden="true">→</span>
                    <span className="visually-hidden">, </span> Arrive {formatTime(route.arrive)}
                  </span>
                  {/* Phone: room is left on the right of these two lines for the Explore button. */}
                  <span className="pr-24 text-[13px] text-muted sm:pr-0">{route.summary}</span>
                  {/* Timing, transfers and walking as chips with icons, in the same order on every card, so they read as
                      comparison facts and not as body text. Green marks the best value: the timing on the recommended route, and
                      the fewest transfers / least walking when the routes differ. */}
                  <span className="mt-1 flex flex-wrap gap-1 pr-24 sm:gap-1.5 sm:pr-0">
                    <FactChip Icon={Schedule} best={recommended}>
                      {timingNote(route, mode)}
                    </FactChip>
                    <FactChip Icon={SwapHoriz} best={transfersDiffer && transferCount(route) === fewestTransfers} bestNote="fewest">
                      {transfersLabel(route)}
                    </FactChip>
                    <FactChip Icon={DirectionsWalk} best={walksDiffer && route.walkMinutes === leastWalking} bestNote="least">
                      {walkLabel(route)}
                    </FactChip>
                  </span>
                </span>
              </label>
              {/* Phone: a compact button in the card's bottom-right corner, so a route is three lines tall. Wide: beside the text. */}
              <Button
                className="!absolute right-1.5 bottom-1.5 !min-h-9 sm:!relative sm:right-auto sm:bottom-auto sm:!min-h-0"
                variant="outlined"
                size="small"
                onClick={() => dispatch({ type: "OPEN_DETAILS", id: route.id })}
                aria-label={`Explore route leaving ${formatTime(route.leave)}`}
              >
                Explore<span className="hidden sm:inline">&nbsp;route</span>
              </Button>
            </FadeUp>
          );
        })}
      </fieldset>
      </LayoutMotion>

      <div aria-live="polite" className="contents">
        {state.notice ? (
          <Pop key={state.notice} stay>
            <Alert severity="warning">{state.notice}</Alert>
          </Pop>
        ) : null}
        {send.status === "sent" && sentRoute ? (
          <Pop stay>
          <Alert severity="success">
            <AlertTitle sx={{ fontWeight: 500 }}>Route sent to your phone</AlertTitle>
            Leave {formatTime(sentRoute.leave)} from {state.from?.name}, arrive {formatTime(sentRoute.arrive)} ({timingNote(sentRoute, mode)}).
            Reference {send.code}.
            {/* The link always starts its own line, so no separator is ever left dangling at a line break. */}
            <a className="mt-0.5 block font-medium underline" href={tripLink({
                code: send.code,
                fromName: state.from?.name ?? "",
                toName: state.to?.name ?? "",
                date: state.date,
                mode,
                time,
                itinerary: sentRoute,
              })} target="_blank" rel="noreferrer">
              See what was sent (opens in a new tab)
            </a>
          </Alert>
          </Pop>
        ) : null}
        {send.status === "error" ? (
          <Alert
            severity="error"
            action={
              <Button color="inherit" onClick={onSend}>
                Try again
              </Button>
            }
          >
            <AlertTitle sx={{ fontWeight: 500 }}>The route was not sent</AlertTitle>
            {send.message} Your route is still selected.
          </Alert>
        ) : null}
      </div>

    </StepCard>
  );
}

/** One comparison fact on a route card. Neutral: dark text on white. Best: dark green on light green (both above 7:1 contrast). */
function FactChip({ Icon, best = false, bestNote, children }: { Icon: typeof Schedule; best?: boolean; bestNote?: string; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-xs font-semibold whitespace-nowrap sm:gap-1 sm:px-2 sm:text-[13px] ${
        best ? "border-[#a5d6a7] bg-[#e8f5e9] text-[#1b5e20]" : "border-[#c9c9ce] bg-white text-ink"
      }`}
    >
      <Icon aria-hidden="true" sx={{ fontSize: { xs: 14, sm: 16 } }} />
      {children}
      {best && bestNote ? <span className="font-medium">· {bestNote}</span> : null}
    </span>
  );
}
