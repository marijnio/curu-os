import type { ScenarioLocale } from '../../types/scenario';
import { enTranslations } from './en';
import { nlTranslations } from './nl';
import type { AppLocale, AppLocaleMeta, UiTranslations } from './types';

export type { AppLocale, AppLocaleMeta, UiTranslations } from './types';

export const APP_LOCALES: readonly AppLocaleMeta[] = [
  { code: 'en', nativeName: 'English', shortLabel: 'EN' },
  { code: 'nl', nativeName: 'Nederlands', shortLabel: 'NL' },
];

export const SUPPORTED_APP_LOCALES: readonly AppLocale[] = ['en', 'nl'];

export const TRANSLATIONS: Record<AppLocale, UiTranslations> = {
  en: enTranslations,
  nl: nlTranslations,
};

const NATIVE_LANGUAGE_FALLBACKS: Record<string, string> = {
  en: 'English',
  nl: 'Nederlands',
  de: 'Deutsch',
  fr: 'Français',
  es: 'Español',
  it: 'Italiano',
  pt: 'Português',
  pl: 'Polski',
  da: 'Dansk',
  sv: 'Svenska',
  no: 'Norsk',
  ja: '日本語',
};

export function isSupportedAppLocale(raw?: string | null): raw is AppLocale {
  return raw === 'en' || raw === 'nl';
}

export function resolveAppLocale(raw?: string | null): AppLocale {
  if (!raw || typeof raw !== 'string') return 'en';
  const normalized = raw.trim().toLowerCase().replace(/_/g, '-');
  if (normalized === 'nl' || normalized.startsWith('nl-')) {
    return 'nl';
  }
  return 'en';
}

export function detectBrowserAppLocale(): AppLocale {
  if (typeof navigator === 'undefined') return 'en';
  const candidates = Array.isArray(navigator.languages) && navigator.languages.length > 0
    ? navigator.languages
    : [navigator.language];

  for (const cand of candidates) {
    if (!cand) continue;
    const normalized = cand.trim().toLowerCase().replace(/_/g, '-');
    const primary = normalized.split('-')[0];
    if (isSupportedAppLocale(primary)) {
      return primary;
    }
  }
  return 'en';
}

export function normalizeScenarioLocale(raw?: string | null): ScenarioLocale {
  if (!raw || typeof raw !== 'string') return 'en';
  const cleaned = raw.trim().toLowerCase().replace(/_/g, '-');
  return cleaned || 'en';
}

function capitalizeFirst(value: string): string {
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function formatLanguageName(
  code: string,
  displayLocale: AppLocale
): string {
  const normalized = normalizeScenarioLocale(code);
  try {
    if (typeof Intl !== 'undefined' && typeof Intl.DisplayNames === 'function') {
      const display = new Intl.DisplayNames([displayLocale], { type: 'language' });
      const label = display.of(normalized);
      if (label && label.toLowerCase() !== normalized) {
        return capitalizeFirst(label);
      }
    }
  } catch {
    // Fall back to static map or uppercase code
  }
  const primary = normalized.split('-')[0];
  return NATIVE_LANGUAGE_FALLBACKS[normalized] ?? NATIVE_LANGUAGE_FALLBACKS[primary] ?? normalized.toUpperCase();
}

export function formatLanguageNativeName(code: string): string {
  const normalized = normalizeScenarioLocale(code);
  const primary = normalized.split('-')[0];
  const appMeta = APP_LOCALES.find((l) => l.code === normalized || l.code === primary);
  if (appMeta && normalized === appMeta.code) {
    return appMeta.nativeName;
  }
  try {
    if (typeof Intl !== 'undefined' && typeof Intl.DisplayNames === 'function') {
      const display = new Intl.DisplayNames([normalized], { type: 'language' });
      const label = display.of(normalized);
      if (label && label.toLowerCase() !== normalized) {
        return capitalizeFirst(label);
      }
    }
  } catch {
    // Fall back to static map or uppercase code
  }
  return NATIVE_LANGUAGE_FALLBACKS[normalized] ?? NATIVE_LANGUAGE_FALLBACKS[primary] ?? normalized.toUpperCase();
}
