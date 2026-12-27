import {
  AppSettings,
  ExpenseCountMode,
  ExpenseItem,
  PaydayCalculation,
  PaydayTarget,
  SelfTestResult,
  ShiftEntry,
} from '../types';
import {
  MONTH_NAMES_GENITIVE,
  MONTH_NAMES_NOMINATIVE,
  formatDateKey,
  formatMMDD,
  formatRussianFullDate,
  getDaysInMonth,
  getPaydayDayForSlot,
  getPaydayStorageKey,
  getPrevMonth,
  getTodayParts,
} from './dateUtils';

/** Convert rubles to exact integer kopecks to eliminate IEEE-754 floating-point drift. */
export function toKopecks(rubles: number): number {
  if (!Number.isFinite(rubles)) return 0;
  return Math.round(rubles * 100);
}

/** Convert integer kopecks back to rubles rounded to 2 decimal places. */
export function fromKopecks(kopecks: number): number {
  return Math.round(kopecks) / 100;
}

/** Round arbitrary ruble amount cleanly to max 2 decimals without float artifacts. */
export function cleanMoney(amount: number): number {
  return fromKopecks(toKopecks(amount));
}

/**
 * Format ruble amount in Russian style with clean thin/regular spacing,
 * omitting decimals when exact integer, showing 2 decimals when fractional.
 */
export function formatMoney(amount: number, withCurrency = false): string {
  const kopecks = toKopecks(amount);
  const isNeg = kopecks < 0;
  const absKop = Math.abs(kopecks);
  const whole = Math.floor(absKop / 100);
  const frac = absKop % 100;

  const wholeStr = whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const fracStr = frac > 0 ? `,${frac < 10 ? '0' : ''}${frac}` : '';
  const sign = isNeg ? '−' : '';
  return `${sign}${wholeStr}${fracStr}${withCurrency ? ' ₽' : ''}`;
}

/** Compact revenue formatter for tight calendar cells (e.g. 42500 -> "42.5к", 85000 -> "85к"). */
export function formatCompactRevenue(revenue: number): string {
  if (revenue <= 0) return '';
  if (revenue >= 1_000_000) {
    const m = Math.round(revenue / 100_000) / 10;
    return `${m}м`;
  }
  if (revenue >= 1000) {
    const k = Math.round(revenue / 100) / 10;
    const str = Number.isInteger(k) ? `${k}` : `${k}`.replace('.', ',');
    return `${str}к`;
  }
  return `${Math.round(revenue)}`;
}

/**
 * Collects all shift entries with type === 'work' in an inclusive date range within a single month.
 */
function getWorkShiftsInRange(
  shifts: Record<string, ShiftEntry>,
  year: number,
  month: number,
  startDay: number,
  endDay: number
): ShiftEntry[] {
  const list: ShiftEntry[] = [];
  for (let d = startDay; d <= endDay; d++) {
    const key = formatDateKey(year, month, d);
    const entry = shifts[key];
    if (entry && entry.type === 'work') {
      list.push(entry);
    }
  }
  return list;
}

/**
 * Strict salary calculation engine:
 *
 * - 25th payday (slot === 'second') of (Y, M):
 *   Fixed = (count of work shifts from Y-M-01 to Y-M-15) * baseRate
 *   Bonus = 0
 *
 * - 10th payday (slot === 'first') of (Y, M):
 *   Let (prevY, prevM) = previous month of (Y, M), lastDay = daysInMonth(prevY, prevM)
 *   Fixed = (count of work shifts from prevY-prevM-16 to prevY-prevM-lastDay) * baseRate
 *   Bonus = revenuePercent% of sum(revenue for work shifts in prevY-prevM-01..prevY-prevM-lastDay)
 */
export function calculatePayday(
  target: PaydayTarget,
  shifts: Record<string, ShiftEntry>,
  settings: Pick<AppSettings, 'baseRate' | 'revenuePercent' | 'firstPaydayDay' | 'secondPaydayDay'>,
  todayKeyOverride?: string
): PaydayCalculation {
  const todayKey = todayKeyOverride ?? getTodayParts().key;
  const paydayDay = getPaydayDayForSlot(target.year, target.month, target.slot, settings);
  const paydayDateKey = formatDateKey(target.year, target.month, paydayDay);
  const storageKey = getPaydayStorageKey(target);
  const displayDateMMDD = formatMMDD(target.month, paydayDay);
  const displayDateFull = formatRussianFullDate(target.year, target.month, paydayDay);

  const baseRateKopecks = toKopecks(Math.max(0, settings.baseRate));
  const percent = Math.max(0, settings.revenuePercent);

  if (target.slot === 'second') {
    // 25th payday: shifts 1..15 of current month (target.year, target.month)
    const fixedPeriodStart = formatDateKey(target.year, target.month, 1);
    const fixedPeriodEnd = formatDateKey(target.year, target.month, 15);
    const fixedShifts = getWorkShiftsInRange(shifts, target.year, target.month, 1, 15);
    const fixedShiftCount = fixedShifts.length;
    const fixedKopecks = fixedShiftCount * baseRateKopecks;

    const isApproximate = todayKey <= fixedPeriodEnd;

    return {
      target,
      storageKey,
      displayDateMMDD,
      displayDateFull,
      paydayDay,
      paydayDateKey,
      fixedPeriodStart,
      fixedPeriodEnd,
      fixedPeriodLabel: `1–15 ${MONTH_NAMES_GENITIVE[target.month - 1]} ${target.year}`,
      fixedShiftCount,
      fixedShifts,
      fixedAmount: fromKopecks(fixedKopecks),
      bonusPeriodStart: null,
      bonusPeriodEnd: null,
      bonusPeriodLabel: null,
      bonusTotalRevenue: 0,
      bonusShiftsWithRevenue: [],
      bonusAmount: 0,
      totalPayout: fromKopecks(fixedKopecks),
      baseRateUsed: fromKopecks(baseRateKopecks),
      revenuePercentUsed: percent,
      isApproximate,
    };
  }

  // 10th payday (slot === 'first'):
  // Fixed from 16..lastDay of previous month + Bonus from 1..lastDay of previous month
  const prev = getPrevMonth(target.year, target.month);
  const prevLastDay = getDaysInMonth(prev.year, prev.month);

  const fixedPeriodStart = formatDateKey(prev.year, prev.month, 16);
  const fixedPeriodEnd = formatDateKey(prev.year, prev.month, prevLastDay);
  const fixedShifts = getWorkShiftsInRange(shifts, prev.year, prev.month, 16, prevLastDay);
  const fixedShiftCount = fixedShifts.length;
  const fixedKopecks = fixedShiftCount * baseRateKopecks;

  const bonusPeriodStart = formatDateKey(prev.year, prev.month, 1);
  const bonusPeriodEnd = formatDateKey(prev.year, prev.month, prevLastDay);
  const allPrevMonthShifts = getWorkShiftsInRange(shifts, prev.year, prev.month, 1, prevLastDay);

  let totalRevenueKopecks = 0;
  let hasMissingRevenue = false;
  const bonusShiftsWithRevenue: ShiftEntry[] = [];

  for (const s of allPrevMonthShifts) {
    const revKop = toKopecks(Math.max(0, s.revenue));
    totalRevenueKopecks += revKop;
    if (revKop > 0) {
      bonusShiftsWithRevenue.push(s);
    } else {
      hasMissingRevenue = true;
    }
  }

  // Exact integer math for percent: round((totalRevenueKopecks * percent) / 100)
  const bonusKopecks = Math.round((totalRevenueKopecks * percent) / 100);
  const totalKopecks = fixedKopecks + bonusKopecks;

  const isApproximate = todayKey <= bonusPeriodEnd || hasMissingRevenue;

  return {
    target,
    storageKey,
    displayDateMMDD,
    displayDateFull,
    paydayDay,
    paydayDateKey,
    fixedPeriodStart,
    fixedPeriodEnd,
    fixedPeriodLabel: `16–${prevLastDay} ${MONTH_NAMES_GENITIVE[prev.month - 1]} ${prev.year}`,
    fixedShiftCount,
    fixedShifts,
    fixedAmount: fromKopecks(fixedKopecks),
    bonusPeriodStart,
    bonusPeriodEnd,
    bonusPeriodLabel: `весь ${MONTH_NAMES_NOMINATIVE[prev.month - 1].toLowerCase()} ${prev.year} (1–${prevLastDay})`,
    bonusTotalRevenue: fromKopecks(totalRevenueKopecks),
    bonusShiftsWithRevenue,
    bonusAmount: fromKopecks(bonusKopecks),
    totalPayout: fromKopecks(totalKopecks),
    baseRateUsed: fromKopecks(baseRateKopecks),
    revenuePercentUsed: percent,
    isApproximate,
  };
}

export interface ExpenseSummary {
  allTotal: number;
  checkedTotal: number;
  uncheckedTotal: number;
  activeTotal: number;
  remaining: number;
  checkedCount: number;
  totalCount: number;
}

export function summarizeExpenses(
  expenses: ExpenseItem[],
  payoutAmount: number,
  mode: ExpenseCountMode
): ExpenseSummary {
  let allKop = 0;
  let checkedKop = 0;
  let uncheckedKop = 0;
  let checkedCount = 0;

  for (const item of expenses) {
    const kop = toKopecks(Math.max(0, item.amount));
    allKop += kop;
    if (item.checked) {
      checkedKop += kop;
      checkedCount++;
    } else {
      uncheckedKop += kop;
    }
  }

  const activeKop =
    mode === 'checked' ? checkedKop : mode === 'unchecked' ? uncheckedKop : allKop;
  const payoutKop = toKopecks(payoutAmount);
  const remainingKop = payoutKop - activeKop;

  return {
    allTotal: fromKopecks(allKop),
    checkedTotal: fromKopecks(checkedKop),
    uncheckedTotal: fromKopecks(uncheckedKop),
    activeTotal: fromKopecks(activeKop),
    remaining: fromKopecks(remainingKop),
    checkedCount,
    totalCount: expenses.length,
  };
}

/**
 * Built-in verification suite covering all boundary calendar and precision cases.
 */
export function runFormulaSelfTests(): SelfTestResult[] {
  const defaultParams = {
    baseRate: 3400,
    revenuePercent: 4,
    firstPaydayDay: 10,
    secondPaydayDay: 25,
  };

  const results: SelfTestResult[] = [];

  // 1. 25th payout (1..15 only, 16th excluded)
  {
    const shifts: Record<string, ShiftEntry> = {};
    for (const d of [1, 3, 5, 7, 10, 12, 15, 16, 20]) {
      const key = formatDateKey(2025, 12, d);
      shifts[key] = { date: key, type: 'work', revenue: 50000, note: '' };
    }
    const calc = calculatePayday(
      { year: 2025, month: 12, slot: 'second' },
      shifts,
      defaultParams,
      '2025-12-25'
    );
    results.push({
      name: '25.12: только смены 1–15 (7 смен × 3400, без бонуса и без 16-го)',
      passed: calc.fixedShiftCount === 7 && calc.totalPayout === 23800 && calc.bonusAmount === 0,
      expected: '7 смен, 23 800 ₽',
      actual: `${calc.fixedShiftCount} смен, ${formatMoney(calc.totalPayout, true)}`,
    });
  }

  // 2. Leap year Feb 29 (10.03.2024 -> Feb 16..29 fixed + Feb 1..29 bonus)
  {
    const shifts: Record<string, ShiftEntry> = {
      '2024-02-01': { date: '2024-02-01', type: 'work', revenue: 50000, note: '' },
      '2024-02-15': { date: '2024-02-15', type: 'work', revenue: 50000, note: '' },
      '2024-02-16': { date: '2024-02-16', type: 'work', revenue: 25000, note: '' },
      '2024-02-29': { date: '2024-02-29', type: 'work', revenue: 75000, note: '' },
    };
    const calc = calculatePayday(
      { year: 2024, month: 3, slot: 'first' },
      shifts,
      defaultParams,
      '2024-03-10'
    );
    // Fixed: 2 shifts (16 & 29) * 3400 = 6800. Bonus: 4% of 200000 = 8000. Total = 14800.
    results.push({
      name: 'Високосный февраль (10.03.2024): учёт 29 февраля',
      passed:
        calc.fixedPeriodEnd === '2024-02-29' &&
        calc.fixedShiftCount === 2 &&
        calc.bonusAmount === 8000 &&
        calc.totalPayout === 14800,
      expected: '16–29 фев, 2 смены (6 800) + 4% от 200 000 (8 000) = 14 800 ₽',
      actual: `${calc.fixedPeriodEnd}, ${calc.fixedShiftCount} смены (${formatMoney(calc.fixedAmount)}) + ${formatMoney(calc.bonusAmount)} = ${formatMoney(calc.totalPayout, true)}`,
    });
  }

  // 3. Non-leap year Feb 28 (10.03.2025 -> Feb 16..28)
  {
    const shifts: Record<string, ShiftEntry> = {
      '2025-02-28': { date: '2025-02-28', type: 'work', revenue: 100000, note: '' },
    };
    const calc = calculatePayday(
      { year: 2025, month: 3, slot: 'first' },
      shifts,
      defaultParams,
      '2025-03-10'
    );
    // Fixed: 1 * 3400 = 3400. Bonus: 4% of 100000 = 4000. Total = 7400.
    results.push({
      name: 'Невисокосный февраль (10.03.2025): окончание 28 февраля',
      passed: calc.fixedPeriodEnd === '2025-02-28' && calc.totalPayout === 7400,
      expected: '2025-02-28, итог 7 400 ₽',
      actual: `${calc.fixedPeriodEnd}, итог ${formatMoney(calc.totalPayout, true)}`,
    });
  }

  // 4. 30-day vs 31-day month (April 30 -> 10.05; May 31 -> 10.06)
  {
    const shifts: Record<string, ShiftEntry> = {
      '2025-04-30': { date: '2025-04-30', type: 'work', revenue: 50000, note: '' },
      '2025-05-31': { date: '2025-05-31', type: 'work', revenue: 50000, note: '' },
    };
    const calcApr = calculatePayday(
      { year: 2025, month: 5, slot: 'first' },
      shifts,
      defaultParams,
      '2025-05-10'
    );
    const calcMay = calculatePayday(
      { year: 2025, month: 6, slot: 'first' },
      shifts,
      defaultParams,
      '2025-06-10'
    );
    results.push({
      name: 'Месяцы 30 и 31 день (апрель → 10.05, май → 10.06)',
      passed:
        calcApr.fixedPeriodEnd === '2025-04-30' &&
        calcApr.totalPayout === 5400 &&
        calcMay.fixedPeriodEnd === '2025-05-31' &&
        calcMay.totalPayout === 5400,
      expected: '30 апр (5 400 ₽) и 31 мая (5 400 ₽)',
      actual: `${calcApr.fixedPeriodEnd} (${formatMoney(calcApr.totalPayout, true)}) и ${calcMay.fixedPeriodEnd} (${formatMoney(calcMay.totalPayout, true)})`,
    });
  }

  // 5. Year transition: 10.01.2026 pays for December 2025 (16..31 fixed + 1..31 bonus)
  {
    const shifts: Record<string, ShiftEntry> = {
      '2025-12-05': { date: '2025-12-05', type: 'work', revenue: 100000, note: '' },
      '2025-12-20': { date: '2025-12-20', type: 'work', revenue: 50000, note: '' },
      '2025-12-31': { date: '2025-12-31', type: 'work', revenue: 100000, note: '' },
      '2026-01-02': { date: '2026-01-02', type: 'work', revenue: 999999, note: '' }, // must NOT be included
    };
    const calc = calculatePayday(
      { year: 2026, month: 1, slot: 'first' },
      shifts,
      defaultParams,
      '2026-01-10'
    );
    // Fixed: 2 shifts (Dec 20, Dec 31) = 6800. Bonus: 4% of 250000 = 10000. Total = 16800.
    results.push({
      name: 'Переход года (10.01.2026 за декабрь 2025, январь исключён)',
      passed:
        calc.fixedPeriodStart === '2025-12-16' &&
        calc.fixedPeriodEnd === '2025-12-31' &&
        calc.fixedShiftCount === 2 &&
        calc.bonusTotalRevenue === 250000 &&
        calc.bonusAmount === 10000 &&
        calc.totalPayout === 16800,
      expected: 'дек 2025: 6 800 + 10 000 = 16 800 ₽',
      actual: `${calc.fixedPeriodStart}..${calc.fixedPeriodEnd}: ${formatMoney(calc.fixedAmount)} + ${formatMoney(calc.bonusAmount)} = ${formatMoney(calc.totalPayout, true)}`,
    });
  }

  // 6. Precision test: no floating point drift on fractional 4%
  {
    const shifts: Record<string, ShiftEntry> = {
      '2025-07-03': { date: '2025-07-03', type: 'work', revenue: 33333, note: '' },
      '2025-07-18': { date: '2025-07-18', type: 'work', revenue: 10000.1, note: '' },
    };
    const calc = calculatePayday(
      { year: 2025, month: 8, slot: 'first' },
      shifts,
      defaultParams,
      '2025-08-10'
    );
    // Revenue = 43333.10 -> 4% = 1733.324 -> rounds to 1733.32. Fixed = 3400. Total = 5133.32
    results.push({
      name: 'Точность без плавающих артефактов (4% от 43 333,10 ₽)',
      passed: calc.bonusAmount === 1733.32 && calc.totalPayout === 5133.32,
      expected: 'бонус 1 733,32 ₽, итог 5 133,32 ₽',
      actual: `бонус ${formatMoney(calc.bonusAmount, true)}, итог ${formatMoney(calc.totalPayout, true)}`,
    });
  }

  return results;
}
