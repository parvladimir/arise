// Язык игры: русский (как раньше) или немецкий. Выбор не зависит от IP — только от ссылки, сохранённого выбора и языка браузера.
// Порядок: ?lang= в ссылке > выбор игрока (кука) > язык браузера. Немецкий по языку браузера включается флагом
// DE_AUTO, когда перевод готов целиком; до этого немецкий открывается только явной ссылкой ?lang=de.

export type GameLocale = "ru" | "de";
export const GAME_LOCALES: GameLocale[] = ["ru", "de"];
export const LANG_COOKIE = "arise_lang";

export const isGameLocale = (v: unknown): v is GameLocale => v === "ru" || v === "de";

/** Язык из заголовка Accept-Language (или navigator.languages): de/de-AT/de-CH → de, всё остальное → ru. */
export function localeFromAcceptLanguage(header: string | null | undefined): GameLocale {
  const first = (header ?? "").split(",")[0]?.trim().toLowerCase() ?? "";
  return first.startsWith("de") ? "de" : "ru";
}

export function resolveLocale(opts: { query?: string | null; cookie?: string | null; acceptLanguage?: string | null; autoDe?: boolean }): GameLocale {
  if (isGameLocale(opts.query)) return opts.query;
  if (isGameLocale(opts.cookie)) return opts.cookie;
  if (opts.autoDe) return localeFromAcceptLanguage(opts.acceptLanguage);
  return "ru";
}
