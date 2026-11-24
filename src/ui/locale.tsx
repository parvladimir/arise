"use client";
// Язык игры в интерфейсе: приходит с сервера (src/core/locale.ts), меняется переключателем RU/DE.

import { createContext, useContext, useEffect } from "react";
import { LANG_COOKIE, type GameLocale } from "@/core/locale";

const LocaleContext = createContext<GameLocale>("ru");
/** Показывать переключатель языка: немецкая версия открыта (DE_AUTO) или игрок уже в немецкой версии. */
const SwitchContext = createContext(false);

export function LocaleProvider({ locale, remember, showSwitch = false, children }: { locale: GameLocale; remember?: boolean; showSwitch?: boolean; children: React.ReactNode }) {
  useEffect(() => {
    document.documentElement.lang = locale;
    // язык из ссылки (?lang=de) запоминаем, чтобы он остался после перехода и перезагрузки
    if (remember) document.cookie = `${LANG_COOKIE}=${locale}; path=/; max-age=${400 * 86400}; samesite=lax`;
  }, [locale, remember]);
  return (
    <LocaleContext.Provider value={locale}>
      <SwitchContext.Provider value={showSwitch || locale !== "ru"}>{children}</SwitchContext.Provider>
    </LocaleContext.Provider>
  );
}

export const useLocale = () => useContext(LocaleContext);

/** Сменить язык: запоминаем выбор и перезагружаем страницу без ?lang. */
export function switchLocale(next: GameLocale) {
  document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=${400 * 86400}; samesite=lax`;
  const url = new URL(window.location.href);
  url.searchParams.delete("lang");
  window.location.href = url.pathname + url.search + url.hash;
}

/** Переключатель RU / DE. */
export function LangSwitch({ className = "" }: { className?: string }) {
  const locale = useLocale();
  const show = useContext(SwitchContext);
  if (!show) return null;
  return (
    <div className={className}>
    <div className="inline-flex overflow-hidden rounded-full border border-white/15 text-xs font-bold" role="group" aria-label="Sprache / Язык">
      {(["ru", "de"] as GameLocale[]).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => l !== locale && switchLocale(l)}
          aria-pressed={l === locale}
          className={`px-3 py-1.5 transition ${l === locale ? "bg-ai text-white" : "text-muted hover:text-ink"}`}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </div>
    </div>
  );
}

/** Короткие подписи прямо в компоненте: L("Русский", "Deutsch"). Для больших текстов — словари content/locales. */
export function useL() {
  const locale = useLocale();
  return (ru: string, de: string) => (locale === "de" ? de : ru);
}
