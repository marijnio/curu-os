import { ChevronDown, Globe } from 'lucide-react';
import {
  APP_LOCALES,
  selectAppLocale,
  selectTranslations,
  type AppLocale,
} from '../../engine/i18n';
import { useOsStore } from '../../store/useOsStore';

interface LanguageSwitcherProps {
  variant?: 'light' | 'dark';
  className?: string;
}

export function LanguageSwitcher({
  variant = 'light',
  className = '',
}: LanguageSwitcherProps) {
  const appLocale = useOsStore(selectAppLocale);
  const setAppLocale = useOsStore((s) => s.setAppLocale);
  const t = useOsStore(selectTranslations);

  const isDark = variant === 'dark';

  return (
    <div className={`relative inline-flex items-center ${className}`}>
      <Globe
        className={`pointer-events-none absolute left-2 h-3 w-3 ${
          isDark ? 'text-slate-400' : 'text-slate-500'
        }`}
        aria-hidden="true"
      />
      <select
        value={appLocale}
        onChange={(e) => setAppLocale(e.target.value as AppLocale)}
        aria-label={t.language.switchLanguageAria}
        className={`appearance-none rounded-[3px] border py-1 pr-6 pl-6.5 text-[11px] font-medium transition-colors outline-none cursor-pointer ${
          isDark
            ? 'border-[#323742] bg-[#262b35] text-slate-200 hover:border-[#434a58] focus:border-[#4ca3dd]'
            : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 focus:border-[#0067c0]'
        }`}
      >
        {APP_LOCALES.map((loc) => (
          <option key={loc.code} value={loc.code}>
            {loc.nativeName}
          </option>
        ))}
      </select>
      <ChevronDown
        className={`pointer-events-none absolute right-1.5 h-3 w-3 ${
          isDark ? 'text-slate-400' : 'text-slate-500'
        }`}
        aria-hidden="true"
      />
    </div>
  );
}
