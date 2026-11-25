// «Spielcode der Woche» для немецкой версии: код публикуется в WhatsApp-канале TAKT AI, по нему открывается регистрация.
// Подписку на WhatsApp-канал проверить нельзя, поэтому код — мягкие ворота: кто читает канал, тот знает код.
// Код детерминированный: HMAC(WEEK_CODE_SECRET, «2026-W48») → KI-####. Тот же расчёт делает станция ТАКТ DE
// (takt/week_code.py), поэтому секрет общий. Неделя считается по времени Берлина, смена — в понедельник 00:00.
// Принимаем код текущей и прошлой недели, чтобы не отсекать тех, кто прочитал пост в воскресенье вечером.

import { createHmac } from "node:crypto";

/** Неделя ISO по дате в Берлине: «2026-W48». */
export function isoWeekBerlin(now: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const d = new Date(Date.UTC(get("year"), get("month") - 1, get("day")));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);   // четверг этой недели определяет год ISO
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

export function codeForWeek(week: string, secret: string): string {
  const hex = createHmac("sha256", secret).update(week).digest("hex");
  return `KI-${String(parseInt(hex.slice(0, 8), 16) % 10000).padStart(4, "0")}`;
}

const secret = () => process.env.WEEK_CODE_SECRET ?? "";
/** Код включён, только когда на сервере задан секрет. */
export const weekCodeEnabled = () => secret().length >= 16;

export function currentWeekCode(now = new Date()): string {
  return codeForWeek(isoWeekBerlin(now), secret());
}

const norm = (s: unknown) => (typeof s === "string" ? s.toUpperCase().replace(/[^A-Z0-9]/g, "") : "");

/** Подходит код этой или прошлой недели; регистр, пробелы и дефисы не важны («ki 1234» = «KI-1234»). */
export function checkWeekCode(input: unknown, now = new Date(), key = secret()): boolean {
  const got = norm(input);
  if (!got || !key) return false;
  const weeks = [isoWeekBerlin(now), isoWeekBerlin(new Date(now.getTime() - 7 * 86400000))];
  return weeks.some((w) => norm(codeForWeek(w, key)) === got);
}
