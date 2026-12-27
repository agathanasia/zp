import { AppSettings, PaydaySlot, PaydayTarget } from '../types';

export const MONTH_NAMES_NOMINATIVE = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
];

export const MONTH_NAMES_GENITIVE = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
];

export const WEEKDAYS_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

/**
 * Returns number of days in month (1..12) for given year.
 * Handles leap years (e.g. 2024 -> 29, 2025 -> 28, 2000 -> 29, 1900 -> 28).
 */
export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

/**
 * Returns Monday-based day of week for the 1st of the month:
 * 0 = Monday, 1 = Tuesday, ..., 5 = Saturday, 6 = Sunday.
 */
export function getFirstWeekdayMondayBased(year: number, month: number): number {
  const jsDay = new Date(year, month - 1, 1).getDay(); // 0 = Sun, 1 = Mon, ...
  return jsDay === 0 ? 6 : jsDay - 1;
}

export function formatDateKey(year: number, month: number, day: number): string {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

export function parseDateKey(key: string): { year: number; month: number; day: number } {
  const [y, m, d] = key.split('-').map(Number);
  return { year: y, month: m, day: d };
}

export function getPrevMonth(year: number, month: number): { year: number; month: number } {
  if (month === 1) {
    return { year: year - 1, month: 12 };
  }
  return { year, month: month - 1 };
}

export function getNextMonth(year: number, month: number): { year: number; month: number } {
  if (month === 12) {
    return { year: year + 1, month: 1 };
  }
  return { year, month: month + 1 };
}

export function getTodayParts(): { year: number; month: number; day: number; key: string } {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const day = now.getDate();
  return { year, month, day, key: formatDateKey(year, month, day) };
}

export function clampPaydayDay(year: number, month: number, desiredDay: number): number {
  const maxDay = getDaysInMonth(year, month);
  return Math.max(1, Math.min(maxDay, Math.round(desiredDay)));
}

export function getPaydayDayForSlot(
  year: number,
  month: number,
  slot: PaydaySlot,
  settings: Pick<AppSettings, 'firstPaydayDay' | 'secondPaydayDay'>
): number {
  const desired = slot === 'first' ? settings.firstPaydayDay : settings.secondPaydayDay;
  return clampPaydayDay(year, month, desired);
}

export function getPaydayStorageKey(target: PaydayTarget): string {
  return `${target.year}-${pad2(target.month)}-${target.slot}`;
}

export function getNextPaydayTarget(target: PaydayTarget): PaydayTarget {
  if (target.slot === 'first') {
    return { year: target.year, month: target.month, slot: 'second' };
  }
  const next = getNextMonth(target.year, target.month);
  return { year: next.year, month: next.month, slot: 'first' };
}

export function getPrevPaydayTarget(target: PaydayTarget): PaydayTarget {
  if (target.slot === 'second') {
    return { year: target.year, month: target.month, slot: 'first' };
  }
  const prev = getPrevMonth(target.year, target.month);
  return { year: prev.year, month: prev.month, slot: 'second' };
}

/**
 * Picks the most relevant payday around today:
 * - If today <= firstPaydayDay + 2 -> show first payday (10th)
 * - If today <= secondPaydayDay + 3 -> show second payday (25th)
 * - Otherwise -> show next month's first payday (10th)
 */
export function getDefaultPaydayTarget(
  settings: Pick<AppSettings, 'firstPaydayDay' | 'secondPaydayDay'>
): PaydayTarget {
  const today = getTodayParts();
  const firstDay = clampPaydayDay(today.year, today.month, settings.firstPaydayDay);
  const secondDay = clampPaydayDay(today.year, today.month, settings.secondPaydayDay);

  if (today.day <= firstDay + 2) {
    return { year: today.year, month: today.month, slot: 'first' };
  }
  if (today.day <= secondDay + 3) {
    return { year: today.year, month: today.month, slot: 'second' };
  }
  const next = getNextMonth(today.year, today.month);
  return { year: next.year, month: next.month, slot: 'first' };
}

export function formatRussianFullDate(year: number, month: number, day: number): string {
  return `${day} ${MONTH_NAMES_GENITIVE[month - 1]} ${year}`;
}

export function formatMMDD(month: number, day: number): string {
  return `${pad2(month)}.${pad2(day)}`;
}

/**
 * Checks if a calendar cell date matches a payday slot in the given month.
 */
export function getPaydaySlotForDate(
  year: number,
  month: number,
  day: number,
  settings: Pick<AppSettings, 'firstPaydayDay' | 'secondPaydayDay'>
): PaydaySlot | null {
  const first = clampPaydayDay(year, month, settings.firstPaydayDay);
  const second = clampPaydayDay(year, month, settings.secondPaydayDay);
  if (day === first) return 'first';
  if (day === second) return 'second';
  return null;
}

/**
 * Builds weeks grid for a month (Monday-first). Each week is an array of 7 items (day number or null).
 */
export function buildMonthWeeks(year: number, month: number): (number | null)[][] {
  const daysCount = getDaysInMonth(year, month);
  const leadingEmpty = getFirstWeekdayMondayBased(year, month);
  const cells: (number | null)[] = [];

  for (let i = 0; i < leadingEmpty; i++) {
    cells.push(null);
  }
  for (let d = 1; d <= daysCount; d++) {
    cells.push(d);
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }

  const weeks: (number | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7));
  }
  return weeks;
}
