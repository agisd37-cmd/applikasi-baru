import {useCallback, useEffect, useState} from 'react';
import {
  DEFAULT_APP_SETTINGS,
  GAS_THEMES,
  type AppSettings,
} from '../data/area7Data';

const SETTINGS_STORAGE_KEY = 'azko_area7_gas_settings_v1';

export function useAppSettings(onDarkModeChange?: (isDark: boolean) => void) {
  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AppSettings>;
        return {
          ...DEFAULT_APP_SETTINGS,
          ...parsed,
          sidShare: {...DEFAULT_APP_SETTINGS.sidShare, ...(parsed.sidShare || {})},
          chanTarget: {...DEFAULT_APP_SETTINGS.chanTarget, ...(parsed.chanTarget || {})},
          convTarget: {...DEFAULT_APP_SETTINGS.convTarget, ...(parsed.convTarget || {})},
        };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_APP_SETTINGS;
  });

  const applyThemeAndFont = useCallback((themeId: string, fontName: string) => {
    const theme = GAS_THEMES.find((t) => t.id === themeId) || GAS_THEMES[0];
    const root = document.documentElement;
    root.setAttribute('data-theme', theme.id);
    root.setAttribute('data-theme-mode', theme.isDark ? 'dark' : 'light');
    root.style.setProperty('--a7-accent', theme.swatches[0]);
    root.style.setProperty('--a7-accent-2', theme.swatches[1]);
    root.style.setProperty('--a7-accent-3', theme.swatches[2]);
    root.style.setProperty('--font-sans', `'${fontName}', system-ui, sans-serif`);
    root.style.setProperty('--font-display', `'${fontName}', system-ui, sans-serif`);
  }, []);

  useEffect(() => {
    applyThemeAndFont(settings.theme, settings.font);
  }, [settings.theme, settings.font, applyThemeAndFont]);

  const saveSettingsPatch = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next: AppSettings = {
        ...prev,
        ...patch,
      };
      try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      return next;
    });
  }, []);

  const pickTheme = useCallback(
    (themeId: string) => {
      const theme = GAS_THEMES.find((t) => t.id === themeId);
      saveSettingsPatch({theme: themeId});
      if (theme && onDarkModeChange) {
        onDarkModeChange(theme.isDark);
      }
    },
    [onDarkModeChange, saveSettingsPatch],
  );

  const pickFont = useCallback(
    (fontName: string) => {
      saveSettingsPatch({font: fontName});
    },
    [saveSettingsPatch],
  );

  return {
    settings,
    saveSettingsPatch,
    pickTheme,
    pickFont,
  };
}
