import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Settings, Wallet } from 'lucide-react';
import {
  AppDataState,
  AppSettings,
  ExpenseCountMode,
  PaydayTarget,
  ShiftEntry,
} from './types';
import {
  getDefaultPaydayTarget,
  getPaydayStorageKey,
  getTodayParts,
} from './utils/dateUtils';
import { calculatePayday, cleanMoney } from './utils/salaryCalc';
import {
  createDemoState,
  createEmptyState,
  loadAppState,
  saveAppState,
} from './utils/storage';
import { applyThemeToDocument, getNextThemeMode, THEMES } from './utils/themes';
import { CalendarView } from './components/CalendarView';
import { PaydayView } from './components/PaydayView';
import { SettingsView } from './components/SettingsView';
import { ShiftModal } from './components/ShiftModal';
import { BreakdownModal } from './components/BreakdownModal';

type TabId = 'calendar' | 'payday' | 'settings';

export function App() {
  const [state, setState] = useState<AppDataState>(() => loadAppState());
  const [activeTab, setActiveTab] = useState<TabId>('calendar');
  const [calendarYear, setCalendarYear] = useState<number>(() => getTodayParts().year);
  const [paydayTarget, setPaydayTarget] = useState<PaydayTarget>(() =>
    getDefaultPaydayTarget(loadAppState().settings)
  );

  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [breakdownOpen, setBreakdownOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Sync localStorage on every state update
  useEffect(() => {
    saveAppState(state);
  }, [state]);

  // Apply theme & accent CSS custom properties
  useEffect(() => {
    applyThemeToDocument(state.settings.theme, state.settings.accent);
  }, [state.settings.theme, state.settings.accent]);

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const notify = (msg: string) => setToast(msg);

  const currentPaydayCalc = useMemo(
    () => calculatePayday(paydayTarget, state.shifts, state.settings),
    [paydayTarget, state.shifts, state.settings]
  );

  const currentPaydayKey = getPaydayStorageKey(paydayTarget);
  const currentExpenses = state.expensesByPayday[currentPaydayKey] ?? [];

  // Shift CRUD
  const handleSaveShift = (entry: ShiftEntry) => {
    setState((prev) => ({
      ...prev,
      shifts: {
        ...prev.shifts,
        [entry.date]: entry,
      },
    }));
  };

  const handleDeleteShift = (dateKey: string) => {
    setState((prev) => {
      const next = { ...prev.shifts };
      delete next[dateKey];
      return { ...prev, shifts: next };
    });
  };

  // Expense CRUD for current payday
  const handleAddExpense = (amount: number, title: string) => {
    const newItem = {
      id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      amount: cleanMoney(amount),
      title,
      checked: false,
    };
    setState((prev) => {
      const list = prev.expensesByPayday[currentPaydayKey] ?? [];
      return {
        ...prev,
        expensesByPayday: {
          ...prev.expensesByPayday,
          [currentPaydayKey]: [...list, newItem],
        },
      };
    });
  };

  const handleUpdateExpense = (id: string, amount: number, title: string) => {
    setState((prev) => {
      const list = prev.expensesByPayday[currentPaydayKey] ?? [];
      return {
        ...prev,
        expensesByPayday: {
          ...prev.expensesByPayday,
          [currentPaydayKey]: list.map((item) =>
            item.id === id ? { ...item, amount: cleanMoney(amount), title } : item
          ),
        },
      };
    });
  };

  const handleToggleExpense = (id: string) => {
    setState((prev) => {
      const list = prev.expensesByPayday[currentPaydayKey] ?? [];
      return {
        ...prev,
        expensesByPayday: {
          ...prev.expensesByPayday,
          [currentPaydayKey]: list.map((item) =>
            item.id === id ? { ...item, checked: !item.checked } : item
          ),
        },
      };
    });
  };

  const handleDeleteExpense = (id: string) => {
    setState((prev) => {
      const list = prev.expensesByPayday[currentPaydayKey] ?? [];
      return {
        ...prev,
        expensesByPayday: {
          ...prev.expensesByPayday,
          [currentPaydayKey]: list.filter((item) => item.id !== id),
        },
      };
    });
  };

  const handleUpdateSettings = (patch: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...patch,
      },
    }));
  };

  const handleCycleTheme = () => {
    const next = getNextThemeMode(state.settings.theme);
    handleUpdateSettings({ theme: next });
    notify(`Тема: ${THEMES[next].label}`);
  };

  const handleOpenPayday = (target: PaydayTarget) => {
    setPaydayTarget(target);
    setActiveTab('payday');
  };

  const handleChangeCountMode = (mode: ExpenseCountMode) => {
    handleUpdateSettings({ expenseCountMode: mode });
  };

  return (
    <div className="h-dvh w-full flex flex-col bg-[var(--bg)] text-[var(--text)] overflow-hidden">
      {/* Main Active Screen */}
      <main className="flex-1 min-h-0 overflow-hidden relative">
        {activeTab === 'calendar' && (
          <CalendarView
            year={calendarYear}
            onChangeYear={setCalendarYear}
            shifts={state.shifts}
            settings={state.settings}
            onSelectDate={(key) => setSelectedDateKey(key)}
            onOpenPayday={handleOpenPayday}
            onCycleTheme={handleCycleTheme}
            onOpenSettings={() => setActiveTab('settings')}
          />
        )}

        {activeTab === 'payday' && (
          <PaydayView
            target={paydayTarget}
            calculation={currentPaydayCalc}
            expenses={currentExpenses}
            settings={state.settings}
            onChangeTarget={setPaydayTarget}
            onOpenBreakdown={() => setBreakdownOpen(true)}
            onAddExpense={handleAddExpense}
            onUpdateExpense={handleUpdateExpense}
            onToggleExpense={handleToggleExpense}
            onDeleteExpense={handleDeleteExpense}
            onChangeCountMode={handleChangeCountMode}
            onCycleTheme={handleCycleTheme}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            state={state}
            onUpdateSettings={handleUpdateSettings}
            onImportState={(nextState) => setState(nextState)}
            onResetEmpty={() => setState((prev) => createEmptyState(prev.settings))}
            onLoadDemo={() => setState((prev) => createDemoState(prev.settings))}
            onNotify={notify}
          />
        )}

        {/* Toast Notification */}
        {toast && (
          <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-[var(--text)] text-[var(--bg)] text-[13px] font-medium shadow-lg whitespace-nowrap animate-fade-in">
            {toast}
          </div>
        )}
      </main>

      {/* Bottom Tab Navigation Bar */}
      <nav
        aria-label="Основная навигация"
        className="shrink-0 bg-[var(--bg)] border-t border-[var(--border)] safe-bottom"
      >
        <div className="max-w-lg mx-auto grid grid-cols-3 h-[56px]">
          <button
            type="button"
            onClick={() => setActiveTab('calendar')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition ${
              activeTab === 'calendar'
                ? 'text-[var(--accent)] font-semibold'
                : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
            }`}
          >
            <CalendarDays className="w-[21px] h-[21px]" />
            <span>Календарь</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('payday')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition ${
              activeTab === 'payday'
                ? 'text-[var(--accent)] font-semibold'
                : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
            }`}
          >
            <Wallet className="w-[21px] h-[21px]" />
            <span>Выплаты ({currentPaydayCalc.displayDateMMDD})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition ${
              activeTab === 'settings'
                ? 'text-[var(--accent)] font-semibold'
                : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
            }`}
          >
            <Settings className="w-[21px] h-[21px]" />
            <span>Настройки</span>
          </button>
        </div>
      </nav>

      {/* Shift Editor Modal */}
      <ShiftModal
        dateKey={selectedDateKey}
        existingEntry={selectedDateKey ? state.shifts[selectedDateKey] : undefined}
        settings={state.settings}
        onClose={() => setSelectedDateKey(null)}
        onSave={handleSaveShift}
        onDelete={handleDeleteShift}
        onOpenPayday={handleOpenPayday}
      />

      {/* Calculation Breakdown Modal */}
      <BreakdownModal
        open={breakdownOpen}
        calculation={currentPaydayCalc}
        onClose={() => setBreakdownOpen(false)}
        onOpenSettings={() => setActiveTab('settings')}
        onEditShiftDate={(key) => setSelectedDateKey(key)}
      />
    </div>
  );
}

export default App;
