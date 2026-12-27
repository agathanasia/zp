import React from 'react';
import { Calculator, Calendar, Settings, X } from 'lucide-react';
import { PaydayCalculation } from '../types';
import { formatRussianFullDate, parseDateKey } from '../utils/dateUtils';
import { formatMoney } from '../utils/salaryCalc';

interface BreakdownModalProps {
  open: boolean;
  calculation: PaydayCalculation;
  onClose: () => void;
  onOpenSettings: () => void;
  onEditShiftDate: (dateKey: string) => void;
}

export const BreakdownModal: React.FC<BreakdownModalProps> = ({
  open,
  calculation,
  onClose,
  onOpenSettings,
  onEditShiftDate,
}) => {
  if (!open) return null;

  const isFirstPayday = calculation.target.slot === 'first';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[86vh] flex flex-col bg-[var(--surface-elevated)] text-[var(--text)] rounded-t-2xl sm:rounded-2xl border-t sm:border border-[var(--border)] shadow-2xl animate-sheet-up overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border)]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Calculator className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-[17px] font-bold leading-tight">
                Детализация {calculation.displayDateMMDD}
              </h3>
              <p className="text-[12px] text-[var(--text-muted)]">{calculation.displayDateFull}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="p-2 -mr-1 rounded-full text-[var(--text-muted)] hover:bg-[var(--surface)] transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Summary Total Card */}
          <div className="p-4 rounded-xl bg-[var(--surface)] border border-[var(--border)]">
            <div className="text-[12px] text-[var(--text-muted)] mb-1">
              {calculation.isApproximate ? 'Примерная сумма выплаты' : 'Итоговая сумма выплаты'}
            </div>
            <div className="text-[28px] font-bold tabular-nums tracking-tight">
              {calculation.isApproximate ? '~' : ''}
              {formatMoney(calculation.totalPayout, true)}
            </div>
          </div>

          {/* Fixed Part Block */}
          <div className="p-4 rounded-xl bg-[var(--surface)] border border-[var(--border)] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-semibold">Фиксированная часть</span>
              <span className="text-[15px] font-bold tabular-nums">
                {formatMoney(calculation.fixedAmount, true)}
              </span>
            </div>
            <div className="text-[12px] text-[var(--text-secondary)]">
              Период: <span className="font-medium text-[var(--text)]">{calculation.fixedPeriodLabel}</span>
            </div>
            <div className="text-[13px] text-[var(--text-secondary)] tabular-nums pt-1 border-t border-[var(--border)]">
              {calculation.fixedShiftCount} смен × {formatMoney(calculation.baseRateUsed, true)} ={' '}
              <span className="font-semibold text-[var(--text)]">
                {formatMoney(calculation.fixedAmount, true)}
              </span>
            </div>

            {calculation.fixedShifts.length > 0 ? (
              <div className="pt-2 flex flex-wrap gap-1.5">
                {calculation.fixedShifts.map((s) => {
                  const p = parseDateKey(s.date);
                  return (
                    <button
                      key={s.date}
                      type="button"
                      onClick={() => {
                        onClose();
                        onEditShiftDate(s.date);
                      }}
                      className="px-2 py-1 rounded-md bg-[var(--work-tile)] text-[var(--work-text)] text-[11px] font-semibold tabular-nums hover:opacity-85 transition"
                      title="Нажмите, чтобы отредактировать смену"
                    >
                      {p.day < 10 ? `0${p.day}` : p.day}.{p.month < 10 ? `0${p.month}` : p.month}
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-[12px] text-[var(--text-muted)] pt-1">
                За этот период рабочих смен пока не отмечено.
              </p>
            )}
          </div>

          {/* Bonus Part Block */}
          {isFirstPayday ? (
            <div className="p-4 rounded-xl bg-[var(--surface)] border border-[var(--border)] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-semibold">
                  Бонус {calculation.revenuePercentUsed}% от выручки
                </span>
                <span className="text-[15px] font-bold tabular-nums">
                  {formatMoney(calculation.bonusAmount, true)}
                </span>
              </div>
              <div className="text-[12px] text-[var(--text-secondary)]">
                Период:{' '}
                <span className="font-medium text-[var(--text)]">
                  {calculation.bonusPeriodLabel}
                </span>
              </div>
              <div className="text-[13px] text-[var(--text-secondary)] tabular-nums pt-1 border-t border-[var(--border)]">
                {calculation.revenuePercentUsed}% от {formatMoney(calculation.bonusTotalRevenue, true)} ={' '}
                <span className="font-semibold text-[var(--text)]">
                  {formatMoney(calculation.bonusAmount, true)}
                </span>
              </div>

              {calculation.bonusShiftsWithRevenue.length > 0 ? (
                <div className="pt-2 space-y-1 max-h-40 overflow-y-auto pr-1">
                  {calculation.bonusShiftsWithRevenue.map((s) => {
                    const p = parseDateKey(s.date);
                    return (
                      <button
                        key={s.date}
                        type="button"
                        onClick={() => {
                          onClose();
                          onEditShiftDate(s.date);
                        }}
                        className="w-full flex items-center justify-between text-[12px] py-1 px-2 rounded-lg hover:bg-[var(--border)]/40 transition text-left"
                      >
                        <span className="text-[var(--text-secondary)] flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                          {formatRussianFullDate(p.year, p.month, p.day)}
                        </span>
                        <span className="font-semibold tabular-nums text-[var(--text)]">
                          {formatMoney(s.revenue, true)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[12px] text-[var(--text-muted)] pt-1">
                  Выручка за прошлый месяц пока не внесена (0 ₽). Нажмите на смены в календаре,
                  чтобы указать выручку.
                </p>
              )}
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[12px] text-[var(--text-secondary)] leading-relaxed">
              В выплату 25-го числа входит только фиксированная ставка за смены с 1 по 15 число
              текущего месяца. Процент от выручки ({calculation.revenuePercentUsed}%) за весь месяц
              приходит 10-го числа следующего месяца.
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-[var(--border)] flex items-center justify-between gap-3 safe-bottom bg-[var(--surface-elevated)]">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSettings();
            }}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text)] transition"
          >
            <Settings className="w-4 h-4" />
            Изменить параметры
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[var(--accent)] text-white text-[14px] font-semibold active:scale-95 transition"
          >
            Понятно
          </button>
        </div>
      </div>
    </div>
  );
};
