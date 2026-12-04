import { type FormEvent, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ChevronDown,
  Clock,
  Eye,
  EyeOff,
  Globe,
  Layers,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  Monitor,
  Play,
  RotateCcw,
  User,
} from 'lucide-react';
import {
  formatLanguageName,
  formatLanguageNativeName,
  selectAppLocale,
  selectTranslations,
} from '../../engine/i18n';
import { resolveScenarioVariant } from '../../engine/scenarioLoader';
import { normalizePlayerPrompt } from '../../engine/templateVars';
import type { ScenarioLocale } from '../../types/scenario';
import { getSavedScenarioMeta, useOsStore } from '../../store/useOsStore';
import { LanguageSwitcher } from '../shared/LanguageSwitcher';

export function LoginScreen() {
  const appPhase = useOsStore((s) => s.appPhase);
  const authEnabled = useOsStore((s) => s.authEnabled);
  const authError = useOsStore((s) => s.authError);
  const isLoading = useOsStore((s) => s.isLoading);
  const loadError = useOsStore((s) => s.loadError);
  const availableScenarios = useOsStore((s) => s.availableScenarios);
  const pendingScenarioId = useOsStore((s) => s.pendingScenarioId);
  const pendingScenarioLocale = useOsStore((s) => s.pendingScenarioLocale);
  const appLocale = useOsStore(selectAppLocale);
  const t = useOsStore(selectTranslations);

  const initApp = useOsStore((s) => s.initApp);
  const login = useOsStore((s) => s.login);
  const logout = useOsStore((s) => s.logout);
  const openStartScreen = useOsStore((s) => s.openStartScreen);
  const beginScenario = useOsStore((s) => s.beginScenario);
  const loadScenario = useOsStore((s) => s.loadScenario);
  const clearScenarioProgress = useOsStore((s) => s.clearScenarioProgress);
  useOsStore((s) => s.savedProgressVersion);

  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submittingAuth, setSubmittingAuth] = useState(false);

  const [selectedId, setSelectedId] = useState<string>(
    pendingScenarioId || availableScenarios[0]?.id || ''
  );
  const [selectedLocale, setSelectedLocale] = useState<ScenarioLocale>(
    pendingScenarioLocale || appLocale
  );
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    document.title = 'DossierOS';
  }, []);

  useEffect(() => {
    if (
      pendingScenarioId &&
      availableScenarios.some((sc) => sc.id === pendingScenarioId)
    ) {
      setSelectedId(pendingScenarioId);
    } else if (
      availableScenarios.length > 0 &&
      !availableScenarios.some((sc) => sc.id === selectedId)
    ) {
      setSelectedId(availableScenarios[0].id);
    }
  }, [pendingScenarioId, availableScenarios, selectedId]);

  const selectedScenario =
    availableScenarios.find((sc) => sc.id === selectedId) ??
    availableScenarios[0] ??
    null;

  // Keep selectedLocale aligned with the active scenario's available locales
  useEffect(() => {
    if (!selectedScenario) return;
    if (
      selectedScenario.id === pendingScenarioId &&
      pendingScenarioLocale &&
      selectedScenario.availableLocales.includes(pendingScenarioLocale)
    ) {
      setSelectedLocale(pendingScenarioLocale);
      return;
    }
    const preferred = resolveScenarioVariant(selectedScenario, appLocale);
    setSelectedLocale(preferred.locale);
  }, [
    selectedScenario,
    pendingScenarioId,
    pendingScenarioLocale,
    appLocale,
  ]);

  const activeVariant = selectedScenario
    ? resolveScenarioVariant(selectedScenario, selectedLocale)
    : null;
  const activePrompt = normalizePlayerPrompt(
    activeVariant?.playerPrompt,
    appLocale
  );
  const savedMeta =
    selectedScenario && activeVariant
      ? getSavedScenarioMeta(
          selectedScenario.id,
          activeVariant.locale,
          selectedScenario.defaultLocale,
          activePrompt?.variableName ?? 'player_name'
        )
      : null;

  useEffect(() => {
    setConfirmReset(false);
  }, [selectedScenario?.id, activeVariant?.locale]);

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submittingAuth) return;
    setSubmittingAuth(true);
    try {
      const res = await login(password);
      if (res.ok) {
        setPassword('');
      }
    } finally {
      setSubmittingAuth(false);
    }
  };

  return (
    <div className="dossier-wallpaper relative flex h-screen w-screen items-center justify-center overflow-auto p-4 text-slate-900">
      {appPhase === 'booting' && (
        <div className="flex items-center gap-3 rounded-[2px] border border-slate-300 bg-white px-5 py-3.5 text-sm text-slate-800 shadow-xl">
          <Loader2 className="h-4 w-4 animate-spin text-[#0067c0]" />
          {t.selector.initializing}
        </div>
      )}

      {appPhase === 'login' && (
        <div className="w-full max-w-sm overflow-hidden rounded-[3px] border border-[#2b3b55] bg-white text-slate-900 shadow-[0_10px_30px_rgba(0,0,0,0.42)]">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-white px-5 py-3.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[3px] bg-[#0067c0] text-white shadow-2xs">
                <Lock className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-sm font-semibold text-slate-900">
                  {t.selector.workstationTitle}
                </h1>
                <p className="truncate text-[11px] text-slate-500">
                  {t.selector.accessRestricted}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <LanguageSwitcher variant="light" />
              <span className="rounded border border-slate-200 bg-[#f8f9fa] px-1.5 py-0.5 font-mono text-[10px] text-slate-500">
                AUTH
              </span>
            </div>
          </div>

          <form onSubmit={(e) => void handleLoginSubmit(e)} className="p-5 space-y-4 bg-white">
            <p className="text-xs leading-relaxed text-slate-600">
              {t.selector.enterPasswordPrompt}
            </p>

            <div>
              <label
                htmlFor="dossier-password"
                className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-600"
              >
                {t.selector.accessPassword}
              </label>
              <div className="relative flex items-center">
                <input
                  id="dossier-password"
                  type={showPassword ? 'text' : 'password'}
                  autoFocus
                  autoComplete="current-password"
                  disabled={submittingAuth}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t.selector.enterPasswordPlaceholder}
                  className="w-full rounded-[3px] border border-slate-300 bg-white py-2 pr-9 pl-3 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:border-[#0067c0] disabled:bg-slate-50 disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={
                    showPassword ? t.selector.hidePassword : t.selector.showPassword
                  }
                  className="absolute right-2.5 text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-3.5 w-3.5" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>

            {authError && (
              <div className="flex items-start gap-2 rounded-[3px] border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submittingAuth || password.length === 0}
              className="flex w-full items-center justify-center gap-2 rounded-[3px] bg-[#0067c0] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#005aa8] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              {submittingAuth ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  {t.selector.verifying}
                </>
              ) : (
                <>
                  <LogIn className="h-3.5 w-3.5" />
                  {t.selector.unlockWorkstation}
                </>
              )}
            </button>
          </form>
        </div>
      )}

      {appPhase === 'select_scenario' && (
        <div className="w-full max-w-3xl overflow-hidden rounded-[3px] border border-[#2b3b55] bg-white text-slate-900 shadow-[0_10px_30px_rgba(0,0,0,0.42)]">
          {/* Header */}
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-5 py-3.5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[3px] bg-[#0067c0] text-white shadow-2xs">
                <Monitor className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <h1 className="text-sm font-semibold text-slate-900">DossierOS</h1>
                <p className="truncate text-[11px] text-slate-500">
                  {t.selector.selectScenarioPrompt}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openStartScreen()}
                className="inline-flex items-center gap-1.5 rounded-[3px] border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition hover:bg-slate-100 cursor-pointer"
              >
                <ArrowLeft className="h-3 w-3 text-slate-500" />
                {t.selector.backToStart}
              </button>
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded border border-slate-200 bg-[#f8f9fa] px-2 py-1 font-mono text-[10px] text-slate-600">
                <Layers className="h-3 w-3 text-[#0067c0]" />
                {t.selector.scenarioCount(availableScenarios.length)}
              </span>

              <LanguageSwitcher variant="light" />

              {authEnabled && (
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="inline-flex items-center gap-1.5 rounded-[3px] border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition hover:bg-slate-100 cursor-pointer"
                >
                  <LogOut className="h-3 w-3 text-slate-500" />
                  {t.selector.signOut}
                </button>
              )}
            </div>
          </header>

          {loadError && (
            <div className="flex items-center justify-between gap-3 border-b border-rose-200 bg-rose-50 px-5 py-2.5 text-xs text-rose-700">
              <span className="flex items-center gap-2 min-w-0">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                <span className="truncate">{loadError}</span>
              </span>
              <button
                type="button"
                onClick={() => void initApp()}
                className="shrink-0 rounded-[3px] border border-rose-300 bg-white px-2.5 py-1 text-[11px] font-medium text-rose-700 hover:bg-rose-100 cursor-pointer"
              >
                {t.selector.retry}
              </button>
            </div>
          )}

          {availableScenarios.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500">
              {t.selector.noScenariosFound}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-5">
              {/* Left Column: Scenario List */}
              <aside className="border-b border-slate-200 bg-[#f8f9fa] md:col-span-2 md:border-r md:border-b-0">
                <div className="border-b border-slate-200 px-4 py-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  {t.selector.availableScenarios}
                </div>
                <div className="max-h-[380px] overflow-y-auto divide-y divide-slate-200/80">
                  {availableScenarios.map((sc) => {
                    const isSelected = selectedScenario?.id === sc.id;
                    const rowVariant = resolveScenarioVariant(
                      sc,
                      isSelected ? selectedLocale : appLocale
                    );
                    const hasAnySaved = sc.availableLocales.some((loc) => {
                      const v = resolveScenarioVariant(sc, loc);
                      const vPrompt = normalizePlayerPrompt(v.playerPrompt, appLocale);
                      return Boolean(
                        getSavedScenarioMeta(
                          sc.id,
                          v.locale,
                          sc.defaultLocale,
                          vPrompt?.variableName ?? 'player_name'
                        )
                      );
                    });

                    return (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => {
                          setSelectedId(sc.id);
                          const preferred = resolveScenarioVariant(sc, appLocale);
                          setSelectedLocale(preferred.locale);
                        }}
                        className={`flex w-full flex-col gap-1 border-l-[3px] px-4 py-3 text-left transition-colors cursor-pointer ${
                          isSelected
                            ? 'border-l-[#0067c0] bg-[#e5f1fb] text-slate-950'
                            : 'border-l-transparent text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="text-xs font-semibold leading-snug text-slate-900">
                            {rowVariant.title}
                          </div>
                          {(sc.availableLocales.length > 1 ||
                            sc.defaultLocale !== appLocale) && (
                            <span className="shrink-0 rounded border border-slate-200 bg-white/90 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase text-slate-600">
                              {sc.availableLocales.join(' · ')}
                            </span>
                          )}
                        </div>
                        {rowVariant.subtitle && (
                          <div className="truncate text-[11px] text-slate-500">
                            {rowVariant.subtitle}
                          </div>
                        )}
                        {hasAnySaved && (
                          <div className="mt-1 flex items-center">
                            <span className="inline-flex items-center gap-1 rounded bg-[#e5f1fb] px-1.5 py-0.5 text-[10px] font-semibold text-[#005aa8] ring-1 ring-[#cde0f5]">
                              <Clock className="h-2.5 w-2.5" />
                              {t.selector.inProgress}
                            </span>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </aside>

              {/* Right Column: Launch Panel */}
              <section className="relative flex flex-col justify-between bg-white p-5 md:col-span-3">
                {selectedScenario && activeVariant && (
                  <div className="space-y-4">
                    <div>
                      <div className="text-base font-semibold leading-snug text-slate-900">
                        {activeVariant.title}
                      </div>
                      {activeVariant.subtitle && (
                        <div className="mt-0.5 text-xs font-medium text-[#0067c0]">
                          {activeVariant.subtitle}
                        </div>
                      )}
                      {activeVariant.description && (
                        <p className="mt-3 text-xs leading-relaxed text-slate-600">
                          {activeVariant.description}
                        </p>
                      )}
                    </div>

                    {/* Scenario Language Selector */}
                    <div className="rounded-[3px] border border-slate-200 bg-[#f8f9fa] px-3 py-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                          <Globe className="h-3.5 w-3.5 text-[#0067c0]" />
                          {t.language.scenarioLanguageLabel}
                        </span>

                        {selectedScenario.availableLocales.length === 1 ? (
                          <span className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700">
                            {formatLanguageName(activeVariant.locale, appLocale)}
                          </span>
                        ) : (
                          <div className="relative inline-flex items-center">
                            <select
                              value={activeVariant.locale}
                              onChange={(e) => setSelectedLocale(e.target.value)}
                              aria-label={t.language.scenarioLanguageLabel}
                              className="appearance-none rounded-[3px] border border-slate-300 bg-white py-1 pr-7 pl-2.5 text-xs font-medium text-slate-800 transition-colors outline-none hover:bg-slate-50 focus:border-[#0067c0] cursor-pointer"
                            >
                              {selectedScenario.availableLocales.map((loc) => {
                                const locVariant = resolveScenarioVariant(
                                  selectedScenario,
                                  loc
                                );
                                const locPrompt = normalizePlayerPrompt(
                                  locVariant.playerPrompt,
                                  appLocale
                                );
                                const hasLocSaved = Boolean(
                                  getSavedScenarioMeta(
                                    selectedScenario.id,
                                    loc,
                                    selectedScenario.defaultLocale,
                                    locPrompt?.variableName ?? 'player_name'
                                  )
                                );
                                const nativeName = formatLanguageNativeName(loc);
                                return (
                                  <option key={loc} value={loc}>
                                    {hasLocSaved
                                      ? `${nativeName} (${t.selector.inProgress})`
                                      : nativeName}
                                  </option>
                                );
                              })}
                            </select>
                            <ChevronDown
                              className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-slate-500"
                              aria-hidden="true"
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    {savedMeta ? (
                      <div className="space-y-3 pt-1">
                        <div className="rounded-[3px] border border-[#cde0f5] bg-[#f4f8fd] p-3.5 space-y-1.5">
                          <div className="text-[10px] font-semibold uppercase tracking-wider text-[#005aa8]">
                            {t.selector.savedSessionAvailable}
                          </div>
                          <div className="font-mono text-xs text-slate-800">
                            {savedMeta.clockStr} · {savedMeta.dayLabel}
                          </div>
                          {savedMeta.playerName && (
                            <div className="flex items-center gap-1.5 text-[11px] text-slate-700">
                              <User className="h-3 w-3 text-[#0067c0]" />
                              {t.selector.signedInAsPrefix}{' '}
                              <span className="font-semibold text-slate-900">
                                {savedMeta.playerName}
                              </span>
                            </div>
                          )}
                        </div>

                        {!confirmReset ? (
                          <div className="flex flex-wrap items-center gap-2.5">
                            <button
                              type="button"
                              disabled={isLoading}
                              onClick={() =>
                                void loadScenario(selectedScenario.id, {
                                  locale: activeVariant.locale,
                                })
                              }
                              className="inline-flex flex-1 items-center justify-center gap-2 rounded-[3px] bg-[#0067c0] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#005aa8] disabled:opacity-50 cursor-pointer"
                            >
                              {isLoading ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Play className="h-3.5 w-3.5" />
                              )}
                              {t.selector.resumeSession}
                            </button>
                            <button
                              type="button"
                              disabled={isLoading}
                              onClick={() => setConfirmReset(true)}
                              className="inline-flex items-center justify-center gap-1.5 rounded-[3px] border border-rose-200 bg-white px-3.5 py-2 text-xs font-medium text-rose-700 transition hover:border-rose-300 hover:bg-rose-50 disabled:opacity-50 cursor-pointer"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              {t.selector.resetProgress}
                            </button>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-[3px] border border-rose-300 bg-rose-50 px-3.5 py-2.5">
                            <span className="text-xs font-medium text-rose-800">
                              {t.selector.resetConfirmPrompt}
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setConfirmReset(false)}
                                className="rounded-[3px] border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                              >
                                {t.selector.cancel}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  clearScenarioProgress(
                                    selectedScenario.id,
                                    activeVariant.locale
                                  );
                                  setConfirmReset(false);
                                }}
                                className="rounded-[3px] bg-[#d93025] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#c5221f] cursor-pointer"
                              >
                                {t.selector.reset}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="pt-1">
                        <div className="flex flex-wrap items-center gap-3">
                          <button
                            type="button"
                            disabled={isLoading || !selectedScenario}
                            onClick={() =>
                              selectedScenario &&
                              beginScenario(
                                selectedScenario.id,
                                activeVariant.locale
                              )
                            }
                            className="inline-flex flex-1 items-center justify-center gap-2 rounded-[3px] bg-[#0067c0] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#005aa8] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                          >
                            {isLoading ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                {t.selector.launching}
                              </>
                            ) : (
                              <>
                                <Play className="h-3.5 w-3.5" />
                                {t.selector.startScenario}
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {isLoading && (
                  <div className="absolute inset-0 flex items-center justify-center bg-white/80">
                    <div className="flex items-center gap-2.5 rounded-[3px] border border-slate-300 bg-white px-4 py-2.5 text-xs text-slate-800 shadow-lg">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0067c0]" />
                      {t.selector.loadingScenario}
                    </div>
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
