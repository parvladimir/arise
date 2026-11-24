import { describe, expect, it } from "vitest";
import { hasKey, makeTranslator } from "./i18n";
import { ru } from "./locales/ru";
import { de } from "./locales/de";

const vars = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");
const gforms = (s: string) => [...s.matchAll(/\{g:([^}]*)\}/g)].map((m) => (m[1] ?? "").split("|").length).join(",");

describe("немецкий перевод", () => {
  it("есть для каждого русского ключа и без лишних ключей", () => {
    expect(Object.keys(ru).filter((k) => !(k in de))).toEqual([]);
    expect(Object.keys(de).filter((k) => !(k in ru))).toEqual([]);
  });

  it("те же переменные и формы обращения, ни одной русской буквы", () => {
    const bad = Object.keys(de).filter((k) => {
      const r = ru[k] ?? "", d = de[k] ?? "";
      return vars(r) !== vars(d) || gforms(r) !== gforms(d) || /[А-Яа-яЁё]/.test(d) || (r.trim() !== "" && d.trim() === "");
    });
    expect(bad).toEqual([]);
  });

  it("переводчик выбирает язык и подставляет формы", () => {
    expect(makeTranslator("de", "she")("ui.newGame")).toBe(de["ui.newGame"]);
    expect(makeTranslator("ru", "she")("ui.newGame")).toBe("Новая игра");
    expect(hasKey("ui.newGame", "de")).toBe(true);
  });
});
