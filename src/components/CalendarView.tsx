import React, { useEffect, useMemo, useRef } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Moon,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import { AppSettings, PaydayTarget, ShiftEntry, ThemeMode } from '../types';
import {
  MONTH_NAMES_NOMINATIVE,
  WEEKDAYS_SHORT,
  buildMonthWeeks,
  formatDateKey,
  getFirstWeekdayMondayBased,
  getPaydaySlotForDate,
  getTodayParts,
} from '../utils/dateUtils';
import { formatCompactRevenue } from '../utils/salaryCalc';

interface CalendarViewProps {
  year: number;
  onChangeYear: (year: number) => void;
  shifts: Record<string, ShiftEntry>;
  settings: AppSettings;
  onSelectDate: (dateKey: string) => void;
  onOpenPayday: (target: PaydayTarget) => void;
  onCycleTheme: () => void;
  onOpenSettings: () => void;
}

const MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

function ThemeIcon({ mode }: { mode: ThemeMode }) {
  if (mode === 'light') return <Sun className="w-[18px] h-[18px]" />;
  if (mode === 'dark') return <Moon className="w-[18px] h-[18px]" />;
  return <CircleDot className="w-[18px] h-[18px]" />;
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  year,
  onChangeYear,
  shifts,
  settings,
  onSelectDate,
  onOpenPayday,
  onCycleTheme,
  onOpenSettings,
}) => {
  const today = useMemo(() => getTodayParts(), []);
  const monthRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const didInitialScrollRef = useRef(false);

  const scrollToMonth = (month: number, behavior: ScrollBehavior = 'smooth') => {
    const el = monthRefs.current[month];
    if (el) {
      el.scrollIntoView({ behavior, block: 'start' });
    }
  };

  // Scroll straight to current month on first render
  useEffect(() => {
    if (!didInitialScrollRef.current && year === today.year) {
      didInitialScrollRef.current = true;
      requestAnimationFrame(() => {
        scrollToMonth(today.month, 'auto');
      });
    }
  }, [year, today.year, today.month]);

  const handleTodayClick = () => {
    if (year !== today.year) {
      onChangeYear(today.year);
      setTimeout(() => scrollToMonth(today.month, 'smooth'), 60);
    } else {
      scrollToMonth(today.month, 'smooth');
    }
  };

  // Count work shifts per month for subtle month badges
  const workCountByMonth = useMemo(() => {
    const counts: Record<number, number> = {};
    const prefix = `${year}-`;
    for (const [key, entry] of Object.entries(shifts)) {
      if (entry.type === 'work' && key.startsWith(prefix)) {
        const m = Number(key.slice(5, 7));
        counts[m] = (counts[m] || 0) + 1;
      }
    }
    return counts;
  }, [shifts, year]);

  return (
    <div className="flex flex-col h-full bg-[var(--bg)] text-[var(--text)]">
      {/* Top Header (Reference 1 style) */}
      <header className="sticky top-0 z-20 bg-[var(--bg)] border-b border-[var(--border)] safe-top">
        <div className="flex items-center justify-between px-3 h-12">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label="Настройки"
              className="p-2 -ml-1 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface)] active:scale-95 transition"
            >
              <SlidersHorizontal className="w-[19px] h-[19px]" />
            </button>

            <div className="flex items-center">
              <button
                type="button"
                onClick={() => onChangeYear(year - 1)}
                aria-label="Предыдущий год"
                className="p-1.5 rounded-lg text-[var(--text)] hover:bg-[var(--surface)] active:scale-95 transition"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="text-[17px] font-semibold tracking-tight px-1 tabular-nums select-none">
                {year}
              </span>
              <button
                type="button"
                onClick={() => onChangeYear(year + 1)}
                aria-label="Следующий год"
                className="p-1.5 rounded-lg text-[var(--text)] hover:bg-[var(--surface)] active:scale-95 transition"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onCycleTheme}
              title={`Тема: ${settings.theme === 'light' ? 'Светлая' : settings.theme === 'dark' ? 'Тёмная' : 'AMOLED'}`}
              aria-label="Переключить тему"
              className="p-2 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface)] active:scale-95 transition"
            >
              <ThemeIcon mode={settings.theme} />
            </button>

            <button
              type="button"
              onClick={handleTodayClick}
              className="px-2.5 py-1.5 rounded-lg text-[15px] font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)] active:scale-95 transition"
            >
              Сегодня
            </button>
          </div>
        </div>

        {/* Sticky Weekdays Row */}
        <div className="grid grid-cols-7 px-1.5 pb-1.5 pt-0.5 text-[11px] font-medium">
          {WEEKDAYS_SHORT.map((wd, idx) => (
            <div
              key={wd}
              className={`text-center select-none ${
                idx >= 5 ? 'text-[var(--weekend-text)] opacity-80' : 'text-[var(--text-muted)]'
              }`}
            >
              {wd}
            </div>
          ))}
        </div>

        {/* Schedule Subtitle Bar (inspired by "New work schedule" strip in Photo 1) */}
        <div className="flex items-center justify-between px-3.5 py-1.5 border-t border-[var(--border)] bg-[var(--bg)] text-[12px]">
          <span className="font-semibold text-[var(--text)] truncate pr-2">
            {settings.scheduleName}
          </span>
          <div className="flex items-center gap-2.5 shrink-0 text-[11px] text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-[3px] bg-[var(--work-tile)] inline-block" />
              Смена
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-[3px] bg-[var(--off-tile)] inline-block" />
              Вых
            </span>
            <span className="inline-flex items-center gap-0.5 font-semibold text-[var(--accent)]">
              ₽ Выплата
            </span>
          </div>
        </div>
      </header>

      {/* Vertical Scrollable List of 12 Months */}
      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto px-1.5 pb-6 scroll-smooth"
      >
        {MONTHS.map((month) => {
          const weeks = buildMonthWeeks(year, month);
          const startCol = getFirstWeekdayMondayBased(year, month);
          const isCurrentMonth = year === today.year && month === today.month;
          const shiftCount = workCountByMonth[month] || 0;

          return (
            <section
              key={month}
              ref={(el) => {
                monthRefs.current[month] = el as HTMLDivElement | null;
              }}
              className="pt-5 pb-2 scroll-mt-2"
            >
              {/* Month Title positioned above the first day column (Photo 1 signature touch) */}
              <div className="grid grid-cols-7 items-baseline mb-1.5 px-0.5">
                <div
                  style={{ gridColumnStart: Math.min(startCol + 1, 5) }}
                  className="col-span-3 flex items-baseline gap-2"
                >
                  <h2
                    className={`text-[18px] font-bold tracking-tight ${
                      isCurrentMonth ? 'text-[var(--accent)]' : 'text-[var(--text)]'
                    }`}
                  >
                    {MONTH_NAMES_NOMINATIVE[month - 1]}
                  </h2>
                  {shiftCount > 0 && (
                    <span className="text-[11px] font-medium text-[var(--text-muted)] tabular-nums">
                      {shiftCount} см.
                    </span>
                  )}
                </div>
              </div>

              {/* Weeks Grid */}
              <div className="flex flex-col">
                {weeks.map((week, wIdx) => (
                  <div
                    key={wIdx}
                    className="grid grid-cols-7 border-t border-[var(--border)]"
                  >
                    {week.map((day, dIdx) => {
                      if (day === null) {
                        return <div key={dIdx} className="min-h-[64px]" />;
                      }

                      const dateKey = formatDateKey(year, month, day);
                      const entry = shifts[dateKey];
                      const isToday = dateKey === today.key;
                      const isWeekend = dIdx >= 5;
                      const paydaySlot = getPaydaySlotForDate(year, month, day, settings);

                      const tileBg =
                        entry?.type === 'work'
                          ? 'bg-[var(--work-tile)]'
                          : entry?.type === 'off'
                          ? 'bg-[var(--off-tile)]'
                          : '';

                      const badgeText =
                        entry?.type === 'work'
                          ? 'С'
                          : entry?.type === 'off'
                          ? 'В'
                          : null;

                      const badgeColor =
                        entry?.type === 'work'
                          ? 'text-[var(--work-text)]'
                          : entry?.type === 'off'
                          ? 'text-[var(--off-text)]'
                          : '';

                      const compactRev =
                        entry?.type === 'work' && entry.revenue > 0
                          ? formatCompactRevenue(entry.revenue)
                          : '';

                      const hasNote = Boolean(entry?.note && entry.note.trim().length > 0);

                      return (
                        <div
                          key={dIdx}
                          onClick={() => onSelectDate(dateKey)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onSelectDate(dateKey);
                            }
                          }}
                          className="relative min-h-[64px] p-[2px] cursor-pointer select-none group active:opacity-75 transition-opacity"
                        >
                          <div
                            className={`h-full w-full rounded-[5px] px-1 pt-1 pb-1 flex flex-col justify-between transition-colors ${tileBg} ${
                              !tileBg ? 'group-hover:bg-[var(--surface)]' : ''
                            }`}
                          >
                            {/* Top row: shift letter on left, date number on right */}
                            <div className="flex items-start justify-between gap-0.5 leading-none">
                              <span
                                className={`text-[11px] font-bold leading-none mt-0.5 ${badgeColor}`}
                              >
                                {badgeText || (hasNote ? '•' : '')}
                              </span>

                              <span
                                className={`inline-flex items-center justify-center tabular-nums text-[13px] font-medium leading-none ${
                                  isToday
                                    ? 'w-[22px] h-[22px] -mt-0.5 -mr-0.5 rounded-full bg-[var(--today-bg)] text-[var(--today-text)] font-bold shadow-xs'
                                    : isWeekend
                                    ? 'text-[var(--weekend-text)]'
                                    : 'text-[var(--text)]'
                                }`}
                              >
                                {day}
                              </span>
                            </div>

                            {/* Bottom row: revenue / note / quick Payday ₽ badge */}
                            <div className="flex items-end justify-between gap-0.5 mt-1 min-h-[16px]">
                              {compactRev ? (
                                <span className="text-[9.5px] font-semibold leading-none tabular-nums text-[var(--work-text)] truncate">
                                  {compactRev}
                                </span>
                              ) : hasNote && badgeText ? (
                                <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] opacity-80" />
                              ) : (
                                <span />
                              )}

                              {paydaySlot && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onOpenPayday({ year, month, slot: paydaySlot });
                                  }}
                                  title={`Открыть день выплаты (${day}.${month < 10 ? '0' + month : month})`}
                                  className="px-1 py-[2px] rounded-[4px] bg-[var(--accent)] text-white text-[9.5px] font-bold leading-none shadow-xs hover:opacity-90 active:scale-90 transition shrink-0"
                                >
                                  ₽
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};
