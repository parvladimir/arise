import { describe, expect, it } from "vitest";
import { checkWeekCode, codeForWeek, isoWeekBerlin } from "./weekCode";

const KEY = "test-secret-1234567890";

describe("Spielcode der Woche", () => {
  it("неделя ISO считается по Берлину и меняется в понедельник 00:00", () => {
    expect(isoWeekBerlin(new Date("2026-11-25T12:00:00Z"))).toBe("2026-W48");
    // воскресенье 23:30 по Берлину (22:30 UTC) — ещё прошлая неделя, понедельник 00:30 (23:30 UTC воскресенья) — уже новая
    expect(isoWeekBerlin(new Date("2026-11-29T22:30:00Z"))).toBe("2026-W48");
    expect(isoWeekBerlin(new Date("2026-11-29T23:30:00Z"))).toBe("2026-W49");
    expect(isoWeekBerlin(new Date("2027-01-01T12:00:00Z"))).toBe("2026-W53");
  });

  it("код вида KI-#### и одинаковый для одной недели", () => {
    expect(codeForWeek("2026-W48", KEY)).toMatch(/^KI-\d{4}$/);
    expect(codeForWeek("2026-W48", KEY)).toBe(codeForWeek("2026-W48", KEY));
    expect(codeForWeek("2026-W48", KEY)).not.toBe(codeForWeek("2026-W48", "other-secret-123456"));
  });

  it("принимает код этой и прошлой недели, без учёта регистра и дефиса", () => {
    const now = new Date("2026-11-25T12:00:00Z");
    const cur = codeForWeek("2026-W48", KEY);
    const prev = codeForWeek("2026-W47", KEY);
    const old = codeForWeek("2026-W46", KEY);
    expect(checkWeekCode(cur, now, KEY)).toBe(true);
    expect(checkWeekCode(cur.toLowerCase().replace("-", " "), now, KEY)).toBe(true);
    expect(checkWeekCode(prev, now, KEY)).toBe(true);
    expect(checkWeekCode(old === cur || old === prev ? "KI-XXXX" : old, now, KEY)).toBe(false);
    expect(checkWeekCode("", now, KEY)).toBe(false);
    expect(checkWeekCode(cur, now, "")).toBe(false);
  });
});
