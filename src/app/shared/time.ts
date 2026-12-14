const pad = (n: number) => String(n).padStart(2, '0');

/** Formats a date as the value of an <input type="datetime-local"> (local time, minutes precision). */
export function toLocalInputValue(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * Default observation time: tonight at 22:00 during the day,
 * or the next full hour when it is already night.
 */
export function defaultObservationTime(now = new Date()): string {
  const date = new Date(now);
  if (date.getHours() >= 6 && date.getHours() < 22) {
    date.setHours(22, 0, 0, 0);
  } else {
    date.setMinutes(0, 0, 0);
    date.setHours(date.getHours() + 1);
  }
  return toLocalInputValue(date);
}

/** The next 06:00 local time after `now`: a check-in made tonight expires the next morning. */
export function nextMorning(now = new Date()): Date {
  const morning = new Date(now);
  morning.setHours(6, 0, 0, 0);
  if (morning.getTime() <= now.getTime()) {
    morning.setDate(morning.getDate() + 1);
  }
  return morning;
}
