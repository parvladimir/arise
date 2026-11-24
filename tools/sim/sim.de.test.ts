import { afterAll, describe, expect, it } from "vitest";
import { content } from "../../src/content";
import { resetSim, setSimLocale, simulate, type Profile } from "./sim";

// Немецкие тексты длиннее русских: проверяем, что все типы игроков всё равно проходят игру.
const stagesOf = (id: string) => {
  const q = content.quests.find((x) => x.id === id);
  return q?.kind === "prompt" ? q.stages.length : 1;
};

describe("симуляция на немецком", () => {
  afterAll(() => setSimLocale("ru"));
  for (const seed of [1, 42]) {
    it(`все типы игроков проходят игру на немецком (seed ${seed})`, () => {
      setSimLocale("de");
      for (const p of ["careful", "average", "hasty"] as Profile[]) {
        resetSim();
        const r = simulate(p, seed);
        expect(r.finished, p).toBe(true);
        for (const [q, n] of Object.entries(r.attempts)) expect(n, `${p} ${q}`).toBeLessThanOrEqual(8 * stagesOf(q));
      }
    });
  }
});
