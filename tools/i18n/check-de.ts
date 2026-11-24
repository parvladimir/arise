// Проверка немецкого перевода: те же ключи, те же {переменные}, те же формы {g:…|…|…}, нет кириллицы.
// Запуск: npx tsx tools/i18n/check-de.ts [часть]   (часть: ui | story1 | … ; без аргумента — всё)
import { ru } from "../../src/content/locales/ru";
import { de } from "../../src/content/locales/de";

const vars = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");
const gforms = (s: string) => [...s.matchAll(/\{g:([^}]*)\}/g)].map((m) => (m[1] ?? "").split("|").length).join(",");
const missing = Object.keys(ru).filter((k) => !(k in de));
const extra = Object.keys(de).filter((k) => !(k in ru));
const bad: string[] = [];
for (const k of Object.keys(de)) {
  if (!(k in ru)) continue;
  const r = ru[k] ?? "", d = de[k] ?? "";
  if (vars(r) !== vars(d)) bad.push(`${k}: переменные ${vars(r)} ≠ ${vars(d)}`);
  if (gforms(r) !== gforms(d)) bad.push(`${k}: формы {g:} ${gforms(r)} ≠ ${gforms(d)}`);
  if (/[А-Яа-яЁё]/.test(d)) bad.push(`${k}: кириллица в немецком тексте`);
  if (!d.trim() && r.trim()) bad.push(`${k}: пусто`);
}
const only = process.argv[2];
console.log(`ru: ${Object.keys(ru).length}, de: ${Object.keys(de).length}, нет перевода: ${missing.length}, лишние: ${extra.length}, ошибки: ${bad.length}`);
if (extra.length) console.log("Лишние ключи:", extra.slice(0, 50).join(" "));
if (bad.length) console.log(bad.slice(0, 80).join("\n"));
if (only === "--missing") console.log(missing.join("\n"));
