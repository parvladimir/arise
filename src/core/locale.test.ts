import { describe, expect, it } from "vitest";
import { localeFromAcceptLanguage, resolveLocale } from "./locale";

describe("язык игры", () => {
  it("ссылка ?lang= важнее выбора и браузера", () => {
    expect(resolveLocale({ query: "de", cookie: "ru", acceptLanguage: "ru-RU" })).toBe("de");
    expect(resolveLocale({ query: "ru", cookie: "de", acceptLanguage: "de-DE", autoDe: true })).toBe("ru");
  });
  it("сохранённый выбор важнее браузера", () => {
    expect(resolveLocale({ cookie: "de", acceptLanguage: "ru" })).toBe("de");
    expect(resolveLocale({ cookie: "ru", acceptLanguage: "de-DE", autoDe: true })).toBe("ru");
  });
  it("браузер на немецком — немецкий, только когда немецкая версия открыта (DE_AUTO)", () => {
    expect(resolveLocale({ acceptLanguage: "de-DE,de;q=0.9" })).toBe("ru");
    expect(resolveLocale({ acceptLanguage: "de-AT,en;q=0.8", autoDe: true })).toBe("de");
    expect(resolveLocale({ acceptLanguage: "en-US,de;q=0.5", autoDe: true })).toBe("ru");
    expect(resolveLocale({ query: "fr", acceptLanguage: "uk", autoDe: true })).toBe("ru");
    expect(localeFromAcceptLanguage("de-CH")).toBe("de");
  });
});
