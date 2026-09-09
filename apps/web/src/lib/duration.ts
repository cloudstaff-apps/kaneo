// The API stores a time entry as an interval and derives `duration` in seconds
// from it, so the UI parses shorthand into seconds and lets the caller turn that
// into a start/end pair. See apps/api/src/time-entry/duration.ts.

// A bare number means minutes: "45" is the most common thing people type, and
// reading it as hours would silently inflate every entry by 60x.
const BARE_NUMBER = /^\d+(?:\.\d+)?$/;
// Alternation is first-match-wins, so the longest spelling of each unit has to
// come first or "hrs" matches "h" and leaves "rs" as unparsed junk.
const UNIT_PART =
  /(\d+(?:\.\d+)?)\s*(hours|hour|hrs|hr|h|minutes|minute|mins|min|m)/gi;

const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;

// Guards against typos like "999999h" becoming a permanent record. A single
// entry longer than a 24h day is far more likely a mistake than real work.
const MAX_DURATION_SECONDS = 24 * SECONDS_PER_HOUR;

function isHourUnit(unit: string) {
  return unit.toLowerCase().startsWith("h");
}

/**
 * Parses duration shorthand into whole seconds.
 *
 * Accepts "2h", "30m", "1h 30m", "1.5h", "90m" and a bare "90" (minutes).
 * Returns null for anything unparseable, zero, or beyond a single day.
 */
export function parseDuration(input: string): number | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (BARE_NUMBER.test(trimmed)) {
    const seconds = Math.round(Number(trimmed) * SECONDS_PER_MINUTE);
    return seconds > 0 && seconds <= MAX_DURATION_SECONDS ? seconds : null;
  }

  let seconds = 0;
  let matched = false;
  let consumed = 0;

  UNIT_PART.lastIndex = 0;
  let part = UNIT_PART.exec(trimmed);
  while (part) {
    const [whole, amount, unit] = part;
    matched = true;
    // Measured with separators stripped so it can be compared against the
    // separator-free input below.
    consumed += whole.replace(/[\s,]/g, "").length;
    seconds += isHourUnit(unit)
      ? Number(amount) * SECONDS_PER_HOUR
      : Number(amount) * SECONDS_PER_MINUTE;
    part = UNIT_PART.exec(trimmed);
  }

  if (!matched) return null;

  // Reject trailing junk ("1h potato") rather than silently accepting the
  // part that happened to parse.
  const withoutSeparators = trimmed.replace(/[\s,]/g, "");
  if (consumed !== withoutSeparators.length) return null;

  const rounded = Math.round(seconds);
  return rounded > 0 && rounded <= MAX_DURATION_SECONDS ? rounded : null;
}

/** Formats seconds as compact shorthand: "2h", "30m", "1h 30m". */
export function formatDuration(seconds: number | null | undefined): string {
  if (!seconds || seconds <= 0) return "0m";

  const totalMinutes = Math.round(seconds / SECONDS_PER_MINUTE);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours && minutes) return `${hours}h ${minutes}m`;
  if (hours) return `${hours}h`;
  return `${minutes}m`;
}

/** Sums the stored durations of a task's entries, ignoring running ones. */
export function totalLoggedSeconds(
  entries: readonly { duration: number | null }[],
): number {
  return entries.reduce((total, entry) => total + (entry.duration ?? 0), 0);
}

export { MAX_DURATION_SECONDS };
