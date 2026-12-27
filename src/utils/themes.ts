import { AccentId, ThemeMode } from '../types';

export interface ThemePalette {
  id: ThemeMode;
  label: string;
  bg: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  weekendText: string;
  metaThemeColor: string;
  isDark: boolean;
}

export interface AccentPalette {
  id: AccentId;
  label: string;
  swatch: string;
  primary: string;
  primaryHover: string;
  primarySoftLight: string;
  primarySoftDark: string;
  workTileLight: string;
  workTextLight: string;
  workTileDark: string;
  workTextDark: string;
  offTileLight: string;
  offTextLight: string;
  offTileDark: string;
  offTextDark: string;
  todayBg: string;
  todayText: string;
}

export const THEMES: Record<ThemeMode, ThemePalette> = {
  light: {
    id: 'light',
    label: 'Светлая',
    bg: '#FFFFFF',
    surface: '#F7F8FA',
    surfaceElevated: '#FFFFFF',
    border: '#EAECEF',
    text: '#141619',
    textSecondary: '#4B5563',
    textMuted: '#8B95A1',
    weekendText: '#DC2626',
    metaThemeColor: '#FFFFFF',
    isDark: false,
  },
  dark: {
    id: 'dark',
    label: 'Тёмная',
    bg: '#1E1D1B',
    surface: '#282623',
    surfaceElevated: '#312E2A',
    border: '#3C3934',
    text: '#F5F4F0',
    textSecondary: '#B8B4AC',
    textMuted: '#847F77',
    weekendText: '#F87171',
    metaThemeColor: '#1E1D1B',
    isDark: true,
  },
  amoled: {
    id: 'amoled',
    label: 'AMOLED',
    bg: '#000000',
    surface: '#111113',
    surfaceElevated: '#1A1A1E',
    border: '#242429',
    text: '#FFFFFF',
    textSecondary: '#A8A8B3',
    textMuted: '#6E6E7A',
    weekendText: '#FB7185',
    metaThemeColor: '#000000',
    isDark: true,
  },
};

export const ACCENTS: Record<AccentId, AccentPalette> = {
  coral: {
    id: 'coral',
    label: 'Классика',
    swatch: '#EF233C',
    primary: '#E63946',
    primaryHover: '#D62839',
    primarySoftLight: '#FEE2E2',
    primarySoftDark: 'rgba(230, 57, 70, 0.2)',
    workTileLight: '#C5D5FA',
    workTextLight: '#2B4C9B',
    workTileDark: 'rgba(110, 148, 245, 0.24)',
    workTextDark: '#A8C5FF',
    offTileLight: '#C7F2DF',
    offTextLight: '#177554',
    offTileDark: 'rgba(52, 211, 153, 0.20)',
    offTextDark: '#86EFAC',
    todayBg: '#E62E2E',
    todayText: '#FFFFFF',
  },
  ocean: {
    id: 'ocean',
    label: 'Океан',
    swatch: '#2563EB',
    primary: '#2563EB',
    primaryHover: '#1D4ED8',
    primarySoftLight: '#DBEAFE',
    primarySoftDark: 'rgba(37, 99, 235, 0.22)',
    workTileLight: '#BFDBFE',
    workTextLight: '#1E40AF',
    workTileDark: 'rgba(59, 130, 246, 0.26)',
    workTextDark: '#93C5FD',
    offTileLight: '#CCFBF1',
    offTextLight: '#0F766E',
    offTileDark: 'rgba(45, 212, 191, 0.20)',
    offTextDark: '#5EEAD4',
    todayBg: '#2563EB',
    todayText: '#FFFFFF',
  },
  emerald: {
    id: 'emerald',
    label: 'Изумруд',
    swatch: '#10B981',
    primary: '#059669',
    primaryHover: '#047857',
    primarySoftLight: '#D1FAE5',
    primarySoftDark: 'rgba(16, 185, 129, 0.22)',
    workTileLight: '#A7F3D0',
    workTextLight: '#065F46',
    workTileDark: 'rgba(16, 185, 129, 0.25)',
    workTextDark: '#6EE7B7',
    offTileLight: '#E0E7FF',
    offTextLight: '#3730A3',
    offTileDark: 'rgba(129, 140, 248, 0.22)',
    offTextDark: '#A5B4FC',
    todayBg: '#059669',
    todayText: '#FFFFFF',
  },
  indigo: {
    id: 'indigo',
    label: 'Индиго',
    swatch: '#6366F1',
    primary: '#4F46E5',
    primaryHover: '#4338CA',
    primarySoftLight: '#E0E7FF',
    primarySoftDark: 'rgba(99, 102, 241, 0.24)',
    workTileLight: '#C7D2FE',
    workTextLight: '#3730A3',
    workTileDark: 'rgba(129, 140, 248, 0.26)',
    workTextDark: '#C7D2FE',
    offTileLight: '#FCE7F3',
    offTextLight: '#9D174D',
    offTileDark: 'rgba(244, 114, 182, 0.20)',
    offTextDark: '#F9A8D4',
    todayBg: '#4F46E5',
    todayText: '#FFFFFF',
  },
  amber: {
    id: 'amber',
    label: 'Янтарь',
    swatch: '#F59E0B',
    primary: '#D97706',
    primaryHover: '#B45309',
    primarySoftLight: '#FEF3C7',
    primarySoftDark: 'rgba(245, 158, 11, 0.22)',
    workTileLight: '#FDE68A',
    workTextLight: '#92400E',
    workTileDark: 'rgba(245, 158, 11, 0.24)',
    workTextDark: '#FCD34D',
    offTileLight: '#D1FAE5',
    offTextLight: '#065F46',
    offTileDark: 'rgba(52, 211, 153, 0.20)',
    offTextDark: '#6EE7B7',
    todayBg: '#D97706',
    todayText: '#FFFFFF',
  },
};

export function applyThemeToDocument(themeMode: ThemeMode, accentId: AccentId): void {
  const theme = THEMES[themeMode] ?? THEMES.light;
  const accent = ACCENTS[accentId] ?? ACCENTS.coral;
  const root = document.documentElement;

  root.style.setProperty('--bg', theme.bg);
  root.style.setProperty('--surface', theme.surface);
  root.style.setProperty('--surface-elevated', theme.surfaceElevated);
  root.style.setProperty('--border', theme.border);
  root.style.setProperty('--text', theme.text);
  root.style.setProperty('--text-secondary', theme.textSecondary);
  root.style.setProperty('--text-muted', theme.textMuted);
  root.style.setProperty('--weekend-text', theme.weekendText);

  root.style.setProperty('--accent', accent.primary);
  root.style.setProperty('--accent-hover', accent.primaryHover);
  root.style.setProperty(
    '--accent-soft',
    theme.isDark ? accent.primarySoftDark : accent.primarySoftLight
  );
  root.style.setProperty(
    '--work-tile',
    theme.isDark ? accent.workTileDark : accent.workTileLight
  );
  root.style.setProperty(
    '--work-text',
    theme.isDark ? accent.workTextDark : accent.workTextLight
  );
  root.style.setProperty(
    '--off-tile',
    theme.isDark ? accent.offTileDark : accent.offTileLight
  );
  root.style.setProperty(
    '--off-text',
    theme.isDark ? accent.offTextDark : accent.offTextLight
  );
  root.style.setProperty('--today-bg', accent.todayBg);
  root.style.setProperty('--today-text', accent.todayText);

  root.setAttribute('data-theme', themeMode);

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', theme.metaThemeColor);
  }
}

export function getNextThemeMode(current: ThemeMode): ThemeMode {
  if (current === 'light') return 'dark';
  if (current === 'dark') return 'amoled';
  return 'light';
}
