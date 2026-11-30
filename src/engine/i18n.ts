import {
  APP_LOCALES,
  SUPPORTED_APP_LOCALES,
  TRANSLATIONS,
  detectBrowserAppLocale,
  formatLanguageName,
  formatLanguageNativeName,
  isSupportedAppLocale,
  normalizeScenarioLocale,
  resolveAppLocale,
  type AppLocale,
  type AppLocaleMeta,
  type UiTranslations,
} from './locales';
import type { ScenarioLocale } from '../types/scenario';

export {
  APP_LOCALES,
  SUPPORTED_APP_LOCALES,
  TRANSLATIONS,
  detectBrowserAppLocale,
  formatLanguageName,
  formatLanguageNativeName,
  isSupportedAppLocale,
  normalizeScenarioLocale,
  resolveAppLocale,
};

export type { AppLocale, AppLocaleMeta, UiTranslations };

export const SUPPORTED_LOCALES = SUPPORTED_APP_LOCALES;

export function resolveLocale(raw?: string | null): AppLocale {
  return resolveAppLocale(raw);
}

export function getTranslations(
  locale?: AppLocale | ScenarioLocale | null
): UiTranslations {
  return TRANSLATIONS[resolveAppLocale(locale)];
}

export function getLocalizedTimeOfDay(
  totalMinutes: number,
  locale?: AppLocale | ScenarioLocale | null
): string {
  const t = getTranslations(locale).timeOfDay;
  const wrapped = ((Math.floor(totalMinutes) % 1440) + 1440) % 1440;
  const hour = Math.floor(wrapped / 60);
  if (hour >= 5 && hour < 12) return t.morning;
  if (hour >= 12 && hour < 14) return t.midday;
  if (hour >= 14 && hour < 18) return t.afternoon;
  if (hour >= 18 && hour < 22) return t.evening;
  return t.night;
}

export function selectAppLocale(state: { appLocale: AppLocale }): AppLocale {
  return resolveAppLocale(state.appLocale);
}

export const selectLocale = selectAppLocale;

export function selectTranslations(state: {
  appLocale: AppLocale;
}): UiTranslations {
  return getTranslations(state.appLocale);
}
