export type ShiftType = 'work' | 'off' | 'note';

export interface ShiftEntry {
  date: string; // YYYY-MM-DD
  type: ShiftType;
  revenue: number; // in rubles (>= 0, rounded to 2 decimals max)
  note: string;
}

export interface ExpenseItem {
  id: string;
  amount: number; // positive number in rubles
  title: string;
  checked: boolean;
}

export type ExpenseCountMode = 'all' | 'checked' | 'unchecked';

export type ThemeMode = 'light' | 'dark' | 'amoled';

export type AccentId = 'coral' | 'ocean' | 'emerald' | 'indigo' | 'amber';

export interface AppSettings {
  baseRate: number; // default: 3400
  revenuePercent: number; // default: 4
  firstPaydayDay: number; // default: 10 (pays 2nd half of prev month + prev month bonus)
  secondPaydayDay: number; // default: 25 (pays 1st half of current month)
  scheduleName: string; // default: "Мой график смен"
  theme: ThemeMode;
  accent: AccentId;
  expenseCountMode: ExpenseCountMode; // default: 'all'
}

export type PaydaySlot = 'first' | 'second'; // 'first' = 10th, 'second' = 25th

export interface PaydayTarget {
  year: number;
  month: number; // 1..12
  slot: PaydaySlot;
}

export interface PaydayCalculation {
  target: PaydayTarget;
  storageKey: string; // e.g., "2025-12-second"
  displayDateMMDD: string; // e.g., "12.25"
  displayDateFull: string; // e.g., "25 декабря 2025"
  paydayDay: number; // actual clamped day in month (e.g., 10 or 25)
  paydayDateKey: string; // YYYY-MM-DD
  fixedPeriodStart: string; // YYYY-MM-DD
  fixedPeriodEnd: string; // YYYY-MM-DD
  fixedPeriodLabel: string; // e.g., "1–15 декабря 2025"
  fixedShiftCount: number;
  fixedShifts: ShiftEntry[];
  fixedAmount: number;
  bonusPeriodStart: string | null;
  bonusPeriodEnd: string | null;
  bonusPeriodLabel: string | null;
  bonusTotalRevenue: number;
  bonusShiftsWithRevenue: ShiftEntry[];
  bonusAmount: number;
  totalPayout: number;
  baseRateUsed: number;
  revenuePercentUsed: number;
  isApproximate: boolean; // true if period hasn't fully ended yet or any shift has 0 revenue on 10th
}

export interface AppDataState {
  version: number;
  shifts: Record<string, ShiftEntry>; // key: YYYY-MM-DD
  expensesByPayday: Record<string, ExpenseItem[]>; // key: YYYY-MM-first | YYYY-MM-second
  settings: AppSettings;
}

export interface SelfTestResult {
  name: string;
  passed: boolean;
  expected: string;
  actual: string;
}
