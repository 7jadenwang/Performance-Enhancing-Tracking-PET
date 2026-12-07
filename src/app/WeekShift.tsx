import { useState } from "react";
import type { AthleteState, Enrollment, LocalDate } from "../domain/schema";
import { getSession, program, sessionLabel } from "../program/catalog";
import {
  previewWeekShift,
  type EnrollmentCommand,
} from "../program/enrollments";

export type WeekShiftCommand = Extract<
  EnrollmentCommand,
  { type: "shiftWeek" }
>;

export default function WeekShift({
  enrollment,
  workouts,
  date,
  onApply,
}: {
  enrollment: Enrollment;
  workouts: AthleteState["workouts"];
  date: LocalDate;
  onApply: (command: WeekShiftCommand) => Promise<boolean>;
}) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("1");
  const [saving, setSaving] = useState(false);
  const days = Number(input);
  let preview: ReturnType<typeof previewWeekShift> | undefined;
  try {
    preview = previewWeekShift(
      enrollment,
      workouts,
      program,
      date,
      open ? days : 1,
    );
  } catch {
    // Invalid entries have no applicable schedule.
  }
  if (!open && !preview?.moves.length) return null;

  return (
    <div className="sessionpreview">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
        Shift remaining week
      </button>
      {open && (
        <form
          onSubmit={async (event) => {
            event.preventDefault();
            if (!preview?.moves.length || saving) return;
            setSaving(true);
            try {
              if (
                await onApply({
                  type: "shiftWeek",
                  id: enrollment.id,
                  date,
                  days,
                  expected: preview,
                })
              ) {
                setOpen(false);
                setInput("1");
              }
            } finally {
              setSaving(false);
            }
          }}
        >
          <p className="hint">
            Moves upcoming program sessions from the selected date through
            Sunday.
          </p>
          <label className="field">
            Days to shift
            <input
              type="number"
              min="1"
              step="1"
              required
              value={input}
              disabled={saving}
              onChange={(event) => setInput(event.target.value)}
            />
          </label>
          {!preview ? (
            <p>
              Enter a positive whole number of days within the calendar range.
            </p>
          ) : preview.moves.length ? (
            <ul>
              {preview.moves.map(({ sessionId, from, to }) => (
                <li key={sessionId}>
                  {sessionLabel(getSession(sessionId)!)} · {from} → {to}
                </li>
              ))}
            </ul>
          ) : (
            <p>No remaining sessions to shift through Sunday.</p>
          )}
          {!!preview?.overlapDates.length && (
            <p className="notice">
              Other training on the same date: {preview.overlapDates.join(", ")}
              .
            </p>
          )}
          <button
            className="primary"
            type="submit"
            disabled={saving || !preview?.moves.length}
          >
            Apply shift
          </button>
        </form>
      )}
    </div>
  );
}
