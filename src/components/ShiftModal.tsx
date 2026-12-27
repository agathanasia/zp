import React, { useEffect, useState } from 'react';
import { ArrowRight, Briefcase, Coffee, FileText, Trash2, Wallet, X } from 'lucide-react';
import { AppSettings, PaydayTarget, ShiftEntry, ShiftType } from '../types';
import {
  formatMMDD,
  formatRussianFullDate,
  getPaydaySlotForDate,
  parseDateKey,
} from '../utils/dateUtils';
import { cleanMoney, formatMoney } from '../utils/salaryCalc';

interface ShiftModalProps {
  dateKey: string | null;
  existingEntry: ShiftEntry | undefined;
  settings: AppSettings;
  onClose: () => void;
  onSave: (entry: ShiftEntry) => void;
  onDelete: (dateKey: string) => void;
  onOpenPayday: (target: PaydayTarget) => void;
}

export const ShiftModal: React.FC<ShiftModalProps> = ({
  dateKey,
  existingEntry,
  settings,
  onClose,
  onSave,
  onDelete,
  onOpenPayday,
}) => {
  const [type, setType] = useState<ShiftType>('work');
  const [revenueInput, setRevenueInput] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!dateKey) return;
    if (existingEntry) {
      setType(existingEntry.type);
      setRevenueInput(existingEntry.revenue > 0 ? String(existingEntry.revenue) : '');
      setNote(existingEntry.note);
    } else {
      setType('work');
      setRevenueInput('');
      setNote('');
    }
  }, [dateKey, existingEntry]);

  if (!dateKey) return null;

  const { year, month, day } = parseDateKey(dateKey);
  const fullDateLabel = formatRussianFullDate(year, month, day);
  const paydaySlot = getPaydaySlotForDate(year, month, day, settings);

  const parsedRevenue = (() => {
    const normalized = revenueInput.replace(/\s+/g, '').replace(',', '.');
    const n = parseFloat(normalized);
    return Number.isFinite(n) && n >= 0 ? cleanMoney(n) : 0;
  })();

  const estimatedBonus = cleanMoney((parsedRevenue * settings.revenuePercent) / 100);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (type === 'note' && note.trim().length === 0) {
      onDelete(dateKey);
      onClose();
      return;
    }
    onSave({
      date: dateKey,
      type,
      revenue: type === 'work' ? parsedRevenue : 0,
      note: note.trim(),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-[var(--surface-elevated)] text-[var(--text)] rounded-t-2xl sm:rounded-2xl border-t sm:border border-[var(--border)] shadow-2xl p-5 safe-bottom animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-[18px] font-bold tracking-tight">{fullDateLabel}</h3>
            <p className="text-[12px] text-[var(--text-muted)] mt-0.5">
              {existingEntry ? 'Редактирование дня' : 'Отметить смену или выходной'}
            </p>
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

        {/* Instant 1-tap Payday shortcut when date is 10th or 25th */}
        {paydaySlot && (
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenPayday({ year, month, slot: paydaySlot });
            }}
            className="w-full mb-4 px-3.5 py-3 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-between gap-2 font-semibold text-[14px] active:scale-[0.99] transition"
          >
            <span className="flex items-center gap-2">
              <Wallet className="w-4 h-4 shrink-0" />
              День выплаты {formatMMDD(month, day)} — открыть расчёт и расходы
            </span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Shift Type Selector */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setType('work')}
              className={`flex flex-col items-center justify-center gap-1 py-2.5 px-2 rounded-xl border text-[13px] font-semibold transition ${
                type === 'work'
                  ? 'bg-[var(--work-tile)] text-[var(--work-text)] border-transparent ring-2 ring-[var(--work-text)]/30'
                  : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)]'
              }`}
            >
              <Briefcase className="w-4 h-4" />
              <span>Смена</span>
            </button>

            <button
              type="button"
              onClick={() => setType('off')}
              className={`flex flex-col items-center justify-center gap-1 py-2.5 px-2 rounded-xl border text-[13px] font-semibold transition ${
                type === 'off'
                  ? 'bg-[var(--off-tile)] text-[var(--off-text)] border-transparent ring-2 ring-[var(--off-text)]/30'
                  : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)]'
              }`}
            >
              <Coffee className="w-4 h-4" />
              <span>Выходной</span>
            </button>

            <button
              type="button"
              onClick={() => setType('note')}
              className={`flex flex-col items-center justify-center gap-1 py-2.5 px-2 rounded-xl border text-[13px] font-semibold transition ${
                type === 'note'
                  ? 'bg-[var(--accent-soft)] text-[var(--accent)] border-transparent ring-2 ring-[var(--accent)]/30'
                  : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)]'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>Заметка</span>
            </button>
          </div>

          {/* Revenue Field (only for Work Shift) */}
          {type === 'work' && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-[13px] font-medium text-[var(--text-secondary)]">
                  Выручка за смену (₽)
                </label>
                <span className="text-[12px] text-[var(--text-muted)] tabular-nums">
                  Ставка: {formatMoney(settings.baseRate, true)}
                </span>
              </div>
              <div className="relative">
                <input
                  type="text"
                  inputMode="decimal"
                  value={revenueInput}
                  onChange={(e) => setRevenueInput(e.target.value)}
                  placeholder="0 (можно заполнить позже)"
                  className="w-full px-3.5 py-2.5 pr-12 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[16px] font-semibold tabular-nums text-[var(--text)] placeholder:text-[var(--text-muted)] placeholder:font-normal focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40"
                />
                {revenueInput && (
                  <button
                    type="button"
                    onClick={() => setRevenueInput('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[12px] px-2 py-1 rounded-md text-[var(--text-muted)] hover:bg-[var(--border)]/50"
                  >
                    0
                  </button>
                )}
              </div>
              <div className="flex items-center justify-between text-[12px] text-[var(--text-muted)] px-0.5 tabular-nums">
                <span>Бонус {settings.revenuePercent}% в выплату {settings.firstPaydayDay}-го:</span>
                <span className="font-semibold text-[var(--text-secondary)]">
                  +{formatMoney(estimatedBonus, true)}
                </span>
              </div>
            </div>
          )}

          {/* Note Input */}
          <div className="space-y-1.5">
            <label className="text-[13px] font-medium text-[var(--text-secondary)] block">
              Заметка {type !== 'note' && <span className="text-[var(--text-muted)]">(необязательно)</span>}
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Например: подмена, короткий день, касса..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[14px] text-[var(--text)] placeholder:text-[var(--text-muted)] resize-none focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2.5 pt-1">
            {existingEntry && (
              <button
                type="button"
                onClick={() => {
                  onDelete(dateKey);
                  onClose();
                }}
                aria-label="Удалить запись"
                className="p-3 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-red-500 hover:bg-red-500/10 active:scale-95 transition"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            )}
            <button
              type="submit"
              className="flex-1 py-3 px-4 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-semibold text-[15px] active:scale-[0.99] transition shadow-sm"
            >
              Сохранить
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
