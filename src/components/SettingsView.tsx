import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCopy,
  Download,
  FlaskConical,
  Palette,
  RotateCcw,
  Sliders,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import { AccentId, AppDataState, AppSettings, SelfTestResult, ThemeMode } from '../types';
import { cleanMoney, runFormulaSelfTests } from '../utils/salaryCalc';
import { exportBackupJSON, sanitizeImportedState } from '../utils/storage';
import { ACCENTS, THEMES } from '../utils/themes';
import { getTodayParts } from '../utils/dateUtils';

interface SettingsViewProps {
  state: AppDataState;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onImportState: (nextState: AppDataState) => void;
  onResetEmpty: () => void;
  onLoadDemo: () => void;
  onNotify: (message: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  state,
  onUpdateSettings,
  onImportState,
  onResetEmpty,
  onLoadDemo,
  onNotify,
}) => {
  const { settings } = state;

  const [baseRateStr, setBaseRateStr] = useState(String(settings.baseRate));
  const [percentStr, setPercentStr] = useState(String(settings.revenuePercent));
  const [firstDayStr, setFirstDayStr] = useState(String(settings.firstPaydayDay));
  const [secondDayStr, setSecondDayStr] = useState(String(settings.secondPaydayDay));
  const [scheduleName, setScheduleName] = useState(settings.scheduleName);

  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteJson, setPasteJson] = useState('');
  const [testResults, setTestResults] = useState<SelfTestResult[] | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSaveSalaryParams = (e: React.FormEvent) => {
    e.preventDefault();
    const rate = parseFloat(baseRateStr.replace(/\s+/g, '').replace(',', '.'));
    const pct = parseFloat(percentStr.replace(/\s+/g, '').replace(',', '.'));
    const d1 = parseInt(firstDayStr, 10);
    const d2 = parseInt(secondDayStr, 10);

    const safeRate = Number.isFinite(rate) && rate >= 0 ? cleanMoney(rate) : 3400;
    const safePct = Number.isFinite(pct) && pct >= 0 && pct <= 100 ? cleanMoney(pct) : 4;
    const safeD1 = Number.isFinite(d1) ? Math.max(1, Math.min(28, d1)) : 10;
    const safeD2 = Number.isFinite(d2) ? Math.max(1, Math.min(31, d2)) : 25;
    const safeName = scheduleName.trim() || 'Мой график смен';

    setBaseRateStr(String(safeRate));
    setPercentStr(String(safePct));
    setFirstDayStr(String(safeD1));
    setSecondDayStr(String(safeD2));
    setScheduleName(safeName);

    onUpdateSettings({
      baseRate: safeRate,
      revenuePercent: safePct,
      firstPaydayDay: safeD1,
      secondPaydayDay: safeD2,
      scheduleName: safeName,
    });
    onNotify('Параметры расчёта сохранены');
  };

  const handleResetDefaultParams = () => {
    setBaseRateStr('3400');
    setPercentStr('4');
    setFirstDayStr('10');
    setSecondDayStr('25');
    onUpdateSettings({
      baseRate: 3400,
      revenuePercent: 4,
      firstPaydayDay: 10,
      secondPaydayDay: 25,
    });
    onNotify('Восстановлены параметры 3400 ₽ / 4% / 10 и 25');
  };

  const handleDownloadJson = () => {
    const json = exportBackupJSON(state);
    const today = getTodayParts();
    const filename = `smeny-backup-${today.key}.json`;
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify(`Резервная копия сохранена: ${filename}`);
  };

  const handleCopyJson = async () => {
    const json = exportBackupJSON(state);
    try {
      await navigator.clipboard.writeText(json);
      onNotify('JSON скопирован в буфер обмена');
    } catch {
      onNotify('Не удалось скопировать — используйте скачивание файла');
    }
  };

  const processImportedText = (text: string) => {
    try {
      const parsed = JSON.parse(text);
      const clean = sanitizeImportedState(parsed);
      if (!clean) {
        onNotify('Ошибка: неверный формат резервной копии JSON');
        return;
      }
      onImportState(clean);
      setBaseRateStr(String(clean.settings.baseRate));
      setPercentStr(String(clean.settings.revenuePercent));
      setFirstDayStr(String(clean.settings.firstPaydayDay));
      setSecondDayStr(String(clean.settings.secondPaydayDay));
      setScheduleName(clean.settings.scheduleName);
      setPasteOpen(false);
      setPasteJson('');
      onNotify('Данные успешно восстановлены из JSON');
    } catch {
      onNotify('Ошибка чтения JSON — проверьте целостность файла');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        processImportedText(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleRunTests = () => {
    const res = runFormulaSelfTests();
    setTestResults(res);
    const passedAll = res.every((r) => r.passed);
    onNotify(passedAll ? `Все ${res.length} тестов формул пройдены!` : 'Обнаружена ошибка в тесте');
  };

  return (
    <div className="flex flex-col h-full bg-[var(--bg)] text-[var(--text)] overflow-y-auto">
      <div className="w-full max-w-lg mx-auto px-4 pt-5 pb-10 space-y-5 safe-top">
        <div>
          <h1 className="text-[24px] font-bold tracking-tight">Настройки</h1>
          <p className="text-[13px] text-[var(--text-muted)] mt-0.5">
            Все данные хранятся локально на устройстве, без интернета
          </p>
        </div>

        {/* Theme & Accent Section */}
        <section className="p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border)] space-y-4">
          <div className="flex items-center gap-2 font-semibold text-[15px]">
            <Palette className="w-4 h-4 text-[var(--accent)]" />
            Оформление и тема
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(Object.keys(THEMES) as ThemeMode[]).map((mode) => {
              const t = THEMES[mode];
              const active = settings.theme === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onUpdateSettings({ theme: mode })}
                  className={`py-2.5 px-2 rounded-xl border text-[13px] font-semibold transition flex flex-col items-center gap-1.5 ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border)] bg-[var(--bg)] text-[var(--text-secondary)]'
                  }`}
                >
                  <span
                    className="w-6 h-6 rounded-full border border-black/15 shadow-xs"
                    style={{ backgroundColor: t.bg }}
                  />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          <div>
            <div className="text-[12px] text-[var(--text-muted)] mb-2">Акцентная палитра</div>
            <div className="flex items-center justify-between gap-2">
              {(Object.keys(ACCENTS) as AccentId[]).map((accentId) => {
                const a = ACCENTS[accentId];
                const active = settings.accent === accentId;
                return (
                  <button
                    key={accentId}
                    type="button"
                    onClick={() => onUpdateSettings({ accent: accentId })}
                    className={`flex-1 py-2 px-1 rounded-xl border flex flex-col items-center gap-1 transition ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--bg)] shadow-xs'
                        : 'border-transparent hover:bg-[var(--bg)]/60'
                    }`}
                  >
                    <span
                      className="w-5 h-5 rounded-full"
                      style={{ backgroundColor: a.swatch }}
                    />
                    <span className="text-[10.5px] font-medium text-[var(--text-secondary)]">
                      {a.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Salary Formula Parameters */}
        <section className="p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border)]">
          <div className="flex items-center justify-between mb-3.5">
            <div className="flex items-center gap-2 font-semibold text-[15px]">
              <Sliders className="w-4 h-4 text-[var(--accent)]" />
              Параметры расчёта зарплаты
            </div>
            <button
              type="button"
              onClick={handleResetDefaultParams}
              className="text-[12px] text-[var(--text-muted)] hover:text-[var(--accent)] transition"
            >
              Сбросить (3400 / 4%)
            </button>
          </div>

          <form onSubmit={handleSaveSalaryParams} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[12px] text-[var(--text-secondary)] block mb-1">
                  Ставка за смену (₽)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={baseRateStr}
                  onChange={(e) => setBaseRateStr(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg)] border border-[var(--border)] text-[15px] font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40"
                />
              </div>
              <div>
                <label className="text-[12px] text-[var(--text-secondary)] block mb-1">
                  Процент от выручки (%)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={percentStr}
                  onChange={(e) => setPercentStr(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg)] border border-[var(--border)] text-[15px] font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[12px] text-[var(--text-secondary)] block mb-1">
                  1-я выплата (число)
                </label>
                <input
                  type="number"
                  min={1}
                  max={28}
                  value={firstDayStr}
                  onChange={(e) => setFirstDayStr(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg)] border border-[var(--border)] text-[15px] font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40"
                />
              </div>
              <div>
                <label className="text-[12px] text-[var(--text-secondary)] block mb-1">
                  2-я выплата (число)
                </label>
                <input
                  type="number"
                  min={1}
                  max={31}
                  value={secondDayStr}
                  onChange={(e) => setSecondDayStr(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--bg)] border border-[var(--border)] text-[15px] font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40"
                />
              </div>
            </div>

            <div>
              <label className="text-[12px] text-[var(--text-secondary)] block mb-1">
                Название графика в календаре
              </label>
              <input
                type="text"
                value={scheduleName}
                onChange={(e) => setScheduleName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--bg)] border border-[var(--border)] text-[14px] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-[14px] font-semibold active:scale-[0.99] transition"
            >
              Сохранить параметры
            </button>
          </form>
        </section>

        {/* Backup Export / Import */}
        <section className="p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border)] space-y-3">
          <div className="font-semibold text-[15px]">Резервная копия (JSON)</div>
          <p className="text-[12.5px] text-[var(--text-muted)] leading-relaxed">
            Сохраняйте резервную копию перед обновлением или переустановкой APK. Включает все
            смены, выручку, списки расходов и настройки.
          </p>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleDownloadJson}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[var(--bg)] border border-[var(--border)] text-[13px] font-semibold hover:border-[var(--accent)] active:scale-95 transition"
            >
              <Download className="w-4 h-4 text-[var(--accent)]" />
              Скачать JSON
            </button>

            <button
              type="button"
              onClick={handleCopyJson}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[var(--bg)] border border-[var(--border)] text-[13px] font-semibold hover:border-[var(--accent)] active:scale-95 transition"
            >
              <ClipboardCopy className="w-4 h-4 text-[var(--accent)]" />
              Копировать
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[var(--bg)] border border-[var(--border)] text-[13px] font-semibold hover:border-[var(--accent)] active:scale-95 transition"
            >
              <Upload className="w-4 h-4 text-[var(--accent)]" />
              Импорт файла
            </button>

            <button
              type="button"
              onClick={() => setPasteOpen((v) => !v)}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[var(--bg)] border border-[var(--border)] text-[13px] font-semibold hover:border-[var(--accent)] active:scale-95 transition"
            >
              Вставить JSON
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />

          {pasteOpen && (
            <div className="space-y-2 pt-1 animate-fade-in">
              <textarea
                rows={4}
                value={pasteJson}
                onChange={(e) => setPasteJson(e.target.value)}
                placeholder="Вставьте содержимое JSON-бэкапа..."
                className="w-full p-2.5 rounded-xl bg-[var(--bg)] border border-[var(--border)] text-[12px] font-mono focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/40"
              />
              <button
                type="button"
                onClick={() => processImportedText(pasteJson)}
                className="w-full py-2 rounded-xl bg-[var(--accent)] text-white text-[13px] font-semibold"
              >
                Восстановить из текста
              </button>
            </div>
          )}
        </section>

        {/* Built-in Edge-Case Self-Test Suite */}
        <section className="p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border)] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-semibold text-[15px]">
              <FlaskConical className="w-4 h-4 text-[var(--accent)]" />
              Проверка формул
            </div>
            <button
              type="button"
              onClick={handleRunTests}
              className="px-3 py-1.5 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] text-[12px] font-semibold active:scale-95 transition"
            >
              Запустить тест
            </button>
          </div>
          <p className="text-[12px] text-[var(--text-muted)]">
            Проверяет граничные случаи: високосный февраль (29 дней), 28/30/31 день, переход года
            10 января и точность 4% без ошибок округления.
          </p>

          {testResults && (
            <div className="space-y-2 pt-1">
              {testResults.map((t, i) => (
                <div
                  key={i}
                  className="p-2.5 rounded-xl bg-[var(--bg)] border border-[var(--border)] text-[12px] space-y-0.5"
                >
                  <div className="flex items-start gap-2 font-semibold">
                    {t.passed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                    )}
                    <span>{t.name}</span>
                  </div>
                  <div className="pl-6 text-[var(--text-muted)] tabular-nums">{t.actual}</div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Data Reset / Demo Controls */}
        <section className="p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border)] space-y-2.5">
          <div className="font-semibold text-[15px]">Управление данными</div>
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => {
                onLoadDemo();
                onNotify('Демо-данные загружены');
              }}
              className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[var(--bg)] border border-[var(--border)] text-[13px] font-medium hover:border-[var(--accent)] transition"
            >
              <RotateCcw className="w-4 h-4" />
              Загрузить демо
            </button>

            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[var(--bg)] border border-red-500/30 text-red-500 text-[13px] font-medium hover:bg-red-500/10 transition"
              >
                <Trash2 className="w-4 h-4" />
                Очистить всё
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onResetEmpty();
                  setConfirmClear(false);
                  onNotify('Все смены и расходы очищены');
                }}
                className="flex-1 py-2.5 px-3 rounded-xl bg-red-600 text-white text-[13px] font-semibold active:scale-95 transition"
              >
                Подтвердить очистку
              </button>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
