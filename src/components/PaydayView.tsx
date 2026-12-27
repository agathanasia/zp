import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Info,
  Moon,
  Pencil,
  Plus,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import {
  AppSettings,
  ExpenseCountMode,
  ExpenseItem,
  PaydayCalculation,
  PaydayTarget,
  ThemeMode,
} from '../types';
import { getNextPaydayTarget, getPrevPaydayTarget } from '../utils/dateUtils';
import { cleanMoney, formatMoney, summarizeExpenses } from '../utils/salaryCalc';

interface PaydayViewProps {
  target: PaydayTarget;
  calculation: PaydayCalculation;
  expenses: ExpenseItem[];
  settings: AppSettings;
  onChangeTarget: (target: PaydayTarget) => void;
  onOpenBreakdown: () => void;
  onAddExpense: (amount: number, title: string) => void;
  onUpdateExpense: (id: string, amount: number, title: string) => void;
  onToggleExpense: (id: string) => void;
  onDeleteExpense: (id: string) => void;
  onChangeCountMode: (mode: ExpenseCountMode) => void;
  onCycleTheme: () => void;
}

function ThemeIcon({ mode }: { mode: ThemeMode }) {
  if (mode === 'light') return <Sun className="w-[18px] h-[18px]" />;
  if (mode === 'dark') return <Moon className="w-[18px] h-[18px]" />;
  return <CircleDot className="w-[18px] h-[18px]" />;
}

export const PaydayView: React.FC<PaydayViewProps> = ({
  target,
  calculation,
  expenses,
  settings,
  onChangeTarget,
  onOpenBreakdown,
  onAddExpense,
  onUpdateExpense,
  onToggleExpense,
  onDeleteExpense,
  onChangeCountMode,
  onCycleTheme,
}) => {
  const [isAdding, setIsAdding] = useState(false);
  const [newAmount, setNewAmount] = useState('');
  const [newTitle, setNewTitle] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editAmount, setEditAmount] = useState('');
  const [editTitle, setEditTitle] = useState('');

  const summary = useMemo(
    () => summarizeExpenses(expenses, calculation.totalPayout, settings.expenseCountMode),
    [expenses, calculation.totalPayout, settings.expenseCountMode]
  );

  const parseAmount = (raw: string): number => {
    const normalized = raw.replace(/\s+/g, '').replace(',', '.');
    const n = parseFloat(normalized);
    return Number.isFinite(n) && n >= 0 ? cleanMoney(n) : 0;
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseAmount(newAmount);
    const title = newTitle.trim();
    if (amount <= 0 && !title) return;
    onAddExpense(amount, title || 'Расход');
    setNewAmount('');
    setNewTitle('');
    setIsAdding(false);
  };

  const startEdit = (item: ExpenseItem) => {
    setEditingId(item.id);
    setEditAmount(String(item.amount));
    setEditTitle(item.title);
    setIsAdding(false);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId) return;
    const amount = parseAmount(editAmount);
    const title = editTitle.trim();
    if (amount <= 0 && !title) return;
    onUpdateExpense(editingId, amount, title || 'Расход');
    setEditingId(null);
  };

  const countModeLabel =
    settings.expenseCountMode === 'all'
      ? 'Все расходы'
      : settings.expenseCountMode === 'checked'
      ? 'Только отмеченные'
      : 'Только неотмеченные';

  return (
    <div className="flex flex-col h-full bg-[var(--bg)] text-[var(--text)] overflow-y-auto">
      <div className="w-full max-w-lg mx-auto px-6 pt-5 pb-10 flex-1 safe-top">
        {/* Top bar: subtle navigation & theme toggle */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-1 -ml-2">
            <button
              type="button"
              onClick={() => onChangeTarget(getPrevPaydayTarget(target))}
              aria-label="Предыдущая выплата"
              className="p-2 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface)] active:scale-95 transition"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <span className="text-[12px] font-medium text-[var(--text-muted)] px-1 select-none">
              {calculation.displayDateFull}
            </span>
            <button
              type="button"
              onClick={() => onChangeTarget(getNextPaydayTarget(target))}
              aria-label="Следующая выплата"
              className="p-2 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface)] active:scale-95 transition"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onCycleTheme}
            aria-label="Переключить тему"
            title="Переключить тему (Светлая / Тёмная / AMOLED)"
            className="p-2 -mr-2 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface)] active:scale-95 transition"
          >
            <ThemeIcon mode={settings.theme} />
          </button>
        </div>

        {/* Giant MM.DD Heading (Reference 2 signature hero) */}
        <div className="mt-2 mb-10">
          <h1 className="text-[46px] font-bold tracking-tight leading-none tabular-nums select-none">
            {calculation.displayDateMMDD}
          </h1>
          <p className="text-[13px] text-[var(--text-muted)] mt-2.5">
            {target.slot === 'second'
              ? `Аванс / 1-я половина (${calculation.fixedPeriodLabel})`
              : `Зарплата + ${calculation.revenuePercentUsed}% (${calculation.fixedPeriodLabel})`}
          </p>
        </div>

        {/* Crisp Horizontal Divider (Reference 2) */}
        <hr className="border-0 border-t border-[var(--border)] mb-7" />

        {/* Payout Sum + Calculation Breakdown Trigger */}
        <div className="flex items-center justify-between gap-3 mb-5">
          <button
            type="button"
            onClick={onOpenBreakdown}
            className="group text-left flex items-baseline gap-2 focus:outline-none"
          >
            <span className="text-[22px] font-normal tabular-nums tracking-tight text-[var(--text)] group-hover:text-[var(--accent)] transition">
              {calculation.isApproximate ? '~' : ''}
              {formatMoney(calculation.totalPayout)}
              <span className="text-[17px] text-[var(--text-secondary)] ml-1">₽</span>
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenBreakdown}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text)] active:scale-95 transition"
          >
            <Info className="w-3.5 h-3.5 text-[var(--accent)]" />
            Детали расчёта
          </button>
        </div>

        {/* Expenses Heading + Add Button */}
        <div className="flex items-center justify-between mb-3.5">
          <h2 className="text-[18px] font-bold tracking-tight">Расходы</h2>
          <button
            type="button"
            onClick={() => {
              setIsAdding((v) => !v);
              setEditingId(null);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[13px] font-semibold text-[var(--accent)] hover:bg-[var(--accent-soft)] active:scale-95 transition"
          >
            {isAdding ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {isAdding ? 'Отмена' : 'Добавить'}
          </button>
        </div>

        {/* Inline Add Form */}
        {isAdding && (
          <form
            onSubmit={handleAddSubmit}
            className="mb-5 p-3.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] space-y-2.5 animate-fade-in"
          >
            <div className="flex gap-2">
              <input
                type="text"
                inputMode="decimal"
                autoFocus
                value={newAmount}
                onChange={(e) => setNewAmount(e.target.value)}
                placeholder="Сумма"
                className="w-28 shrink-0 px-3 py-2 rounded-lg bg-[var(--bg)] border border-[var(--border)] text-[15px] tabular-nums text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40"
              />
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Название (например, еда)"
                className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[var(--bg)] border border-[var(--border)] text-[15px] text-[var(--text)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsAdding(false)}
                className="px-3 py-1.5 rounded-lg text-[13px] text-[var(--text-secondary)] hover:bg-[var(--border)]/40 transition"
              >
                Отмена
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-[var(--accent)] text-white text-[13px] font-semibold active:scale-95 transition"
              >
                Добавить
              </button>
            </div>
          </form>
        )}

        {/* Expenses Checklist (Reference 2 faithful minimal design) */}
        <div className="space-y-3 mb-6">
          {expenses.length === 0 ? (
            <div className="py-6 text-[14px] text-[var(--text-muted)]">
              Список расходов на {calculation.displayDateMMDD} пуст. Нажмите «Добавить», чтобы
              записать обязательные траты.
            </div>
          ) : (
            expenses.map((item) => {
              const isEditing = editingId === item.id;

              if (isEditing) {
                return (
                  <form
                    key={item.id}
                    onSubmit={handleEditSubmit}
                    className="p-3 rounded-xl bg-[var(--surface)] border border-[var(--border)] space-y-2.5"
                  >
                    <div className="flex gap-2">
                      <input
                        type="text"
                        inputMode="decimal"
                        autoFocus
                        value={editAmount}
                        onChange={(e) => setEditAmount(e.target.value)}
                        placeholder="Сумма"
                        className="w-28 shrink-0 px-2.5 py-1.5 rounded-lg bg-[var(--bg)] border border-[var(--border)] text-[15px] tabular-nums text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40"
                      />
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        placeholder="Название"
                        className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-[var(--bg)] border border-[var(--border)] text-[15px] text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="px-3 py-1 rounded-lg text-[13px] text-[var(--text-secondary)]"
                      >
                        Отмена
                      </button>
                      <button
                        type="submit"
                        className="px-3.5 py-1 rounded-lg bg-[var(--accent)] text-white text-[13px] font-semibold"
                      >
                        Сохранить
                      </button>
                    </div>
                  </form>
                );
              }

              return (
                <div
                  key={item.id}
                  className="group flex items-center justify-between gap-2 py-0.5"
                >
                  <button
                    type="button"
                    onClick={() => onToggleExpense(item.id)}
                    className="flex items-center gap-3.5 text-left flex-1 min-w-0 py-0.5 active:opacity-75 transition"
                  >
                    {/* Crisp square checkbox matching Reference 2 */}
                    <span
                      className={`w-[21px] h-[21px] rounded-[3px] border-[1.5px] shrink-0 flex items-center justify-center transition ${
                        item.checked
                          ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                          : 'border-[var(--text-secondary)] bg-transparent'
                      }`}
                    >
                      {item.checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                    </span>

                    <span
                      className={`text-[17px] leading-snug tabular-nums truncate transition ${
                        item.checked
                          ? 'line-through text-[var(--text-muted)]'
                          : 'text-[var(--text)]'
                      }`}
                    >
                      {formatMoney(item.amount)} - {item.title}
                    </span>
                  </button>

                  {/* Edit / Delete actions */}
                  <div className="flex items-center gap-0.5 shrink-0 opacity-75 sm:opacity-40 sm:group-hover:opacity-100 transition">
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      aria-label="Редактировать"
                      className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface)] transition"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteExpense(item.id)}
                      aria-label="Удалить"
                      className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-red-500 hover:bg-red-500/10 transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Totals Block (Reference 2: bold "Итого ..." and "Остаток ...") */}
        <div className="space-y-2.5 pt-1">
          <div className="text-[19px] font-bold tabular-nums tracking-tight">
            Итого {formatMoney(summary.activeTotal)}
            <span className="text-[15px] font-semibold text-[var(--text-secondary)] ml-1">₽</span>
          </div>

          <div
            className={`text-[19px] font-bold tabular-nums tracking-tight ${
              summary.remaining < 0 ? 'text-red-500' : 'text-[var(--text)]'
            }`}
          >
            Остаток {formatMoney(summary.remaining)}
            <span
              className={`text-[15px] font-semibold ml-1 ${
                summary.remaining < 0 ? 'text-red-400' : 'text-[var(--text-secondary)]'
              }`}
            >
              ₽
            </span>
          </div>
        </div>

        {/* Checkbox Progress & Counting Mode Switcher */}
        <div className="mt-7 pt-4 border-t border-[var(--border)] space-y-3">
          {expenses.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[12.5px] text-[var(--text-muted)] tabular-nums">
              <span>
                Оплачено ({summary.checkedCount}/{summary.totalCount}):{' '}
                <strong className="text-[var(--text-secondary)] font-semibold">
                  {formatMoney(summary.checkedTotal, true)}
                </strong>
              </span>
              <span>
                Осталось оплатить:{' '}
                <strong className="text-[var(--text-secondary)] font-semibold">
                  {formatMoney(summary.uncheckedTotal, true)}
                </strong>
              </span>
            </div>
          )}

          {/* Mode Toggle: All / Checked / Unchecked */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] text-[var(--text-muted)]">В «Итого» считать:</span>
            <div className="inline-flex p-0.5 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[11.5px] font-medium">
              {(
                [
                  { id: 'all', label: 'Все' },
                  { id: 'checked', label: 'Отмеч.' },
                  { id: 'unchecked', label: 'Неотмеч.' },
                ] as { id: ExpenseCountMode; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeCountMode(opt.id)}
                  className={`px-2.5 py-1 rounded-md transition ${
                    settings.expenseCountMode === opt.id
                      ? 'bg-[var(--surface-elevated)] text-[var(--text)] shadow-xs font-semibold'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {settings.expenseCountMode !== 'all' && (
            <p className="text-[11.5px] text-[var(--text-muted)]">
              Сейчас «Итого» и «Остаток» считаются по режиму «{countModeLabel}». Полная сумма
              списка: {formatMoney(summary.allTotal, true)}.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
