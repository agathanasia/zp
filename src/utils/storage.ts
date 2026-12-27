import {
  AccentId,
  AppDataState,
  AppSettings,
  ExpenseCountMode,
  ExpenseItem,
  ShiftEntry,
  ThemeMode,
} from '../types';
import {
  formatDateKey,
  getDaysInMonth,
  getPaydayStorageKey,
  getPrevMonth,
  getTodayParts,
} from './dateUtils';
import { cleanMoney } from './salaryCalc';

const STORAGE_KEY = 'smeny_pay_offline_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  baseRate: 3400,
  revenuePercent: 4,
  firstPaydayDay: 10,
  secondPaydayDay: 25,
  scheduleName: 'Мой график смен',
  theme: 'light',
  accent: 'coral',
  expenseCountMode: 'all',
};

export function createEmptyState(preserveSettings?: Partial<AppSettings>): AppDataState {
  return {
    version: 1,
    shifts: {},
    expensesByPayday: {},
    settings: {
      ...DEFAULT_SETTINGS,
      ...preserveSettings,
    },
  };
}

/**
 * Generates realistic initial demo data for the current & previous month
 * so the calendar (Photo 1) and payday checklist (Photo 2) work immediately out of the box.
 */
export function createDemoState(preserveSettings?: Partial<AppSettings>): AppDataState {
  const today = getTodayParts();
  const prev = getPrevMonth(today.year, today.month);
  const currDays = getDaysInMonth(today.year, today.month);
  const prevDays = getDaysInMonth(prev.year, prev.month);

  const shifts: Record<string, ShiftEntry> = {};

  // Previous month shifts (1..lastDay) so 10th payday shows real fixed + 4% bonus
  const prevRevenues = [
    48500, 52000, 61200, 44000, 58300, 67500, 49800, 53400, 62000, 55100, 47900, 64200, 51000,
    59600,
  ];
  let revIdx = 0;
  for (let d = 1; d <= prevDays; d++) {
    const cycle = (d - 1) % 4;
    const key = formatDateKey(prev.year, prev.month, d);
    if (cycle === 0 || cycle === 1) {
      shifts[key] = {
        date: key,
        type: 'work',
        revenue: prevRevenues[revIdx % prevRevenues.length],
        note: cycle === 0 && d === 16 ? 'Стартовая смена второй половины' : '',
      };
      revIdx++;
    } else if (cycle === 2) {
      shifts[key] = {
        date: key,
        type: 'off',
        revenue: 0,
        note: '',
      };
    }
  }

  // Current month: exact 7 work shifts in days 1..15 (7 * 3400 = 23 800 ₽)
  // plus remaining shifts through the month
  const currFirstHalfWork = new Set([1, 2, 5, 6, 9, 10, 13]);
  const currFirstHalfOff = new Set([3, 7, 11, 14]);
  const sampleCurrRevenues: Record<number, number> = {
    1: 54200,
    2: 61800,
    5: 48900,
    6: 72400,
    9: 51500,
    10: 63000,
    13: 57600,
  };

  for (let d = 1; d <= currDays; d++) {
    const key = formatDateKey(today.year, today.month, d);
    if (d <= 15) {
      if (currFirstHalfWork.has(d)) {
        shifts[key] = {
          date: key,
          type: 'work',
          revenue: d <= today.day ? sampleCurrRevenues[d] ?? 0 : 0,
          note: d === 10 ? 'День выплаты за прошлый месяц' : '',
        };
      } else if (currFirstHalfOff.has(d)) {
        shifts[key] = {
          date: key,
          type: 'off',
          revenue: 0,
          note: '',
        };
      }
    } else {
      const cycle = (d - 16) % 4;
      if (cycle === 1 || cycle === 2) {
        shifts[key] = {
          date: key,
          type: 'work',
          revenue: d <= today.day ? 52000 + ((d * 1700) % 19000) : 0,
          note: '',
        };
      } else if (cycle === 3) {
        shifts[key] = {
          date: key,
          type: 'off',
          revenue: 0,
          note: '',
        };
      }
    }
  }

  // Expenses for 25th of current month matching Photo 2 (Total 22015, Remaining 1785)
  const secondKey = getPaydayStorageKey({ year: today.year, month: today.month, slot: 'second' });
  const firstKey = getPaydayStorageKey({ year: today.year, month: today.month, slot: 'first' });

  const expensesByPayday: Record<string, ExpenseItem[]> = {
    [secondKey]: [
      { id: 'demo-1', amount: 3215, title: 'кредит', checked: false },
      { id: 'demo-2', amount: 5000, title: 'нг', checked: false },
      { id: 'demo-3', amount: 5600, title: 'еда', checked: false },
      { id: 'demo-4', amount: 3200, title: 'долг самому себе', checked: false },
      { id: 'demo-5', amount: 5000, title: 'кс', checked: false },
    ],
    [firstKey]: [
      { id: 'demo-10-1', amount: 18500, title: 'аренда', checked: true },
      { id: 'demo-10-2', amount: 4200, title: 'коммуналка и интернет', checked: true },
      { id: 'demo-10-3', amount: 6500, title: 'продукты', checked: false },
      { id: 'demo-10-4', amount: 3000, title: 'проезд и связь', checked: false },
    ],
  };

  return {
    version: 1,
    shifts,
    expensesByPayday,
    settings: {
      ...DEFAULT_SETTINGS,
      ...preserveSettings,
    },
  };
}

function isValidTheme(v: unknown): v is ThemeMode {
  return v === 'light' || v === 'dark' || v === 'amoled';
}

function isValidAccent(v: unknown): v is AccentId {
  return v === 'coral' || v === 'ocean' || v === 'emerald' || v === 'indigo' || v === 'amber';
}

function isValidCountMode(v: unknown): v is ExpenseCountMode {
  return v === 'all' || v === 'checked' || v === 'unchecked';
}

/**
 * Validates and sanitizes parsed state (used for both localStorage load and JSON backup import).
 */
export function sanitizeImportedState(raw: unknown): AppDataState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  const rawSettings = (obj.settings && typeof obj.settings === 'object'
    ? obj.settings
    : {}) as Record<string, unknown>;

  const settings: AppSettings = {
    baseRate:
      typeof rawSettings.baseRate === 'number' && Number.isFinite(rawSettings.baseRate) && rawSettings.baseRate >= 0
        ? cleanMoney(rawSettings.baseRate)
        : DEFAULT_SETTINGS.baseRate,
    revenuePercent:
      typeof rawSettings.revenuePercent === 'number' &&
      Number.isFinite(rawSettings.revenuePercent) &&
      rawSettings.revenuePercent >= 0 &&
      rawSettings.revenuePercent <= 100
        ? cleanMoney(rawSettings.revenuePercent)
        : DEFAULT_SETTINGS.revenuePercent,
    firstPaydayDay:
      typeof rawSettings.firstPaydayDay === 'number' &&
      Number.isFinite(rawSettings.firstPaydayDay)
        ? Math.max(1, Math.min(28, Math.round(rawSettings.firstPaydayDay)))
        : DEFAULT_SETTINGS.firstPaydayDay,
    secondPaydayDay:
      typeof rawSettings.secondPaydayDay === 'number' &&
      Number.isFinite(rawSettings.secondPaydayDay)
        ? Math.max(1, Math.min(31, Math.round(rawSettings.secondPaydayDay)))
        : DEFAULT_SETTINGS.secondPaydayDay,
    scheduleName:
      typeof rawSettings.scheduleName === 'string' && rawSettings.scheduleName.trim().length > 0
        ? rawSettings.scheduleName.trim().slice(0, 60)
        : DEFAULT_SETTINGS.scheduleName,
    theme: isValidTheme(rawSettings.theme) ? rawSettings.theme : DEFAULT_SETTINGS.theme,
    accent: isValidAccent(rawSettings.accent) ? rawSettings.accent : DEFAULT_SETTINGS.accent,
    expenseCountMode: isValidCountMode(rawSettings.expenseCountMode)
      ? rawSettings.expenseCountMode
      : DEFAULT_SETTINGS.expenseCountMode,
  };

  const shifts: Record<string, ShiftEntry> = {};
  if (obj.shifts && typeof obj.shifts === 'object') {
    const rawShifts = obj.shifts as Record<string, unknown>;
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    for (const [key, val] of Object.entries(rawShifts)) {
      if (!dateRegex.test(key) || !val || typeof val !== 'object') continue;
      const item = val as Record<string, unknown>;
      const type =
        item.type === 'work' || item.type === 'off' || item.type === 'note' ? item.type : 'work';
      const revenue =
        typeof item.revenue === 'number' && Number.isFinite(item.revenue) && item.revenue >= 0
          ? cleanMoney(item.revenue)
          : 0;
      const note = typeof item.note === 'string' ? item.note.slice(0, 500) : '';
      shifts[key] = { date: key, type, revenue, note };
    }
  }

  const expensesByPayday: Record<string, ExpenseItem[]> = {};
  if (obj.expensesByPayday && typeof obj.expensesByPayday === 'object') {
    const rawExp = obj.expensesByPayday as Record<string, unknown>;
    for (const [key, list] of Object.entries(rawExp)) {
      if (!Array.isArray(list)) continue;
      const cleanList: ExpenseItem[] = [];
      for (const entry of list) {
        if (!entry || typeof entry !== 'object') continue;
        const e = entry as Record<string, unknown>;
        const amount =
          typeof e.amount === 'number' && Number.isFinite(e.amount) && e.amount >= 0
            ? cleanMoney(e.amount)
            : 0;
        const title = typeof e.title === 'string' ? e.title.trim().slice(0, 120) : '';
        if (!title && amount === 0) continue;
        cleanList.push({
          id:
            typeof e.id === 'string' && e.id.length > 0
              ? e.id
              : `exp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          amount,
          title: title || 'Расход',
          checked: Boolean(e.checked),
        });
      }
      expensesByPayday[key] = cleanList;
    }
  }

  return {
    version: 1,
    shifts,
    expensesByPayday,
    settings,
  };
}

export function loadAppState(): AppDataState {
  try {
    const serialized = localStorage.getItem(STORAGE_KEY);
    if (!serialized) {
      const demo = createDemoState();
      saveAppState(demo);
      return demo;
    }
    const parsed = JSON.parse(serialized);
    const sanitized = sanitizeImportedState(parsed);
    if (sanitized) return sanitized;
  } catch {
    // fallback below
  }
  const fallback = createDemoState();
  saveAppState(fallback);
  return fallback;
}

export function saveAppState(state: AppDataState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage quota or private mode fallback
  }
}

export function exportBackupJSON(state: AppDataState): string {
  return JSON.stringify(
    {
      ...state,
      exportedAt: new Date().toISOString(),
    },
    null,
    2
  );
}
