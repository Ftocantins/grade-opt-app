import { slotKey, type AvailabilitySlot, type DayOfWeek } from "./types";

export const week: DayOfWeek[] = [0, 1, 2, 3, 4, 5, 6];
export const hours = Array.from({ length: 13 }, (_, index) => index + 7);

export interface Interval {
  weekday: number;
  start: string;
  end: string;
}

export function clock(hour: number) {
  return String(hour).padStart(2, "0") + ":00";
}

// UI days start at zero on Monday. Only the draft/API uses ISO weekdays.
export function intervals(slots: AvailabilitySlot[]) {
  const selected = new Set(slots.map(slot => slotKey(slot.day, slot.hour)));
  const result: Interval[] = [];
  for (const day of week) {
    for (const hour of hours) {
      if (!selected.has(slotKey(day, hour))) continue;
      const last = result.at(-1);
      if (last?.weekday === day + 1 && last.end === clock(hour)) last.end = clock(hour + 1);
      else result.push({ weekday: day + 1, start: clock(hour), end: clock(hour + 1) });
    }
  }
  return result;
}

export function slotsFor(rows: Interval[]) {
  const slots: AvailabilitySlot[] = [];
  for (const row of rows) {
    const day = week[row.weekday - 1];
    if (day === undefined) continue;
    for (const hour of hours) {
      if (row.start <= clock(hour) && clock(hour) < row.end) slots.push({ day, hour });
    }
  }
  return slots;
}

export function restoreHours(rows: unknown): Interval[] {
  if (!Array.isArray(rows) || rows.length > 91 || !rows.every(row =>
    row && Number.isInteger(row.weekday) && row.weekday >= 1 && row.weekday <= 7
    && hours.some(hour => clock(hour) === row.start)
    && hours.some(hour => clock(hour + 1) === row.end) && row.start < row.end
  )) return [];
  return intervals(slotsFor(rows));
}
