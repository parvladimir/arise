import { describe, expect, it } from "vitest";
import { content } from "@/content";
import { makeTranslator } from "@/content/i18n";
import { deMatch } from "@/content/locales/de.match";
import { ruMatch } from "@/content/locales/ru.match";
import { analyzeFreeform } from "./freeform";
import { runPrompt } from "./promptSim";
import type { PromptStage, QuestDef, SlotId } from "./types";

const t = makeTranslator("de", "they");
const ALL: SlotId[] = ["role", "goal", "recipient", "audience", "tone", "data", "limits", "format", "examples"];
const slotOf = (id: string) => content.cards.find((c) => c.id === id)?.slot;
const stage = (q: string, i = 0) => (content.quests.find((x) => x.id === q) as Extract<QuestDef, { kind: "prompt" }>).stages[i]!;
const read = (text: string, st: PromptStage, unlocked = ALL) => analyzeFreeform(text, st, slotOf, deMatch, unlocked);
const run = (text: string, q: string, i = 0, prev = {}) => runPrompt(stage(q, i), read(text, stage(q, i)), t, prev);

describe("Prompt in eigenen Worten (Deutsch)", () => {
  it("jede Karte hat Merkmale, dieselben Karten wie im Russischen", () => {
    const used = new Set(content.quests.flatMap((q) => (q.kind === "prompt" ? q.stages.flatMap((s) => s.cards) : [])));
    expect([...used].filter((id) => !deMatch[id])).toEqual([]);
    expect(Object.keys(deMatch).sort()).toEqual(Object.keys(ruMatch).sort());
  });

  it("Q2: „Schreib was über den Wasserhahn“ – nur das Thema, ohne Bitte und Empfänger", () => {
    expect(read("Schreib was über den Wasserhahn", stage("q2"))).toEqual({ goal: "g.tap.about" });
  });

  it("Q2: konkrete Bitte an den Vermieter in warmem Ton schafft beide Stufen", () => {
    const text = "Schreib eine Nachricht an meinen Vermieter Herrn Krüger: Der Wasserhahn tropft seit einer Woche, bitte ihn, ihn bis Freitag reparieren zu lassen. Ton warm und freundlich.";
    expect(run(text, "q2").passed).toBe(true);
    expect(run(text, "q2", 1).passed).toBe(true);
  });

  it("Verneinung schaltet die Karte nicht ein: „nicht scharf“ ist kein empörter Ton", () => {
    expect(read("Antworte höflich auf die Bewertung, nicht scharf", stage("q6")).tone).toBe("t.warm");
  });

  it("Q3: ohne Daten erfindet TAKT AI, mit Preisen und Erfindeverbot – bestanden", () => {
    expect(run("Ankündigung der neuen Karte für Studierende, verspielt", "q3").passed).toBe(false);
    const good = "Lade Studierende ein, die neue Karte vom Café zu probieren. Ton warm, verspielt. Daten: Ingwer-Latte 190, Apfelkuchen, Preise, 10 % Rabatt bis 12:00. Bis 300 Zeichen, nichts erfinden.";
    expect(run(good, "q3").passed).toBe(true);
  });

  it("Q5: SMS bis 160 Zeichen mit Telefon und Aktionsfrist besteht", () => {
    const text = "Schreib eine SMS bis 160 Zeichen über den Wechsel auf Winterreifen. Telefon 555-12-34, Aktion bis 30. November.";
    expect(run(text, "q5").passed).toBe(true);
  });

  it("Q6: sich verteidigen – durchgefallen, entschuldigen und Kaffee spendieren – bestanden", () => {
    expect(run("Antworte auf die Bewertung und erklär dem Gast, dass er falschliegt", "q6").passed).toBe(false);
    expect(run("Antworte höflich auf die Bewertung, entschuldige dich. Wir laden den Gast auf einen Kaffee aufs Haus ein. Versprich sonst nichts.", "q6").passed).toBe(true);
  });

  it("Q8: Tabelle aus dem Chat mit Verschiebungen besteht", () => {
    expect(run("Mach aus dem Chatverlauf einen Wochenplan als Tabelle: Tag, Uhrzeit, Kurs, Trainerin. Berücksichtige Verschiebungen und Absagen.", "q8").passed).toBe(true);
  });

  it("Q9: Enkel ohne Fachbegriffe – bestanden, Professor – nicht", () => {
    expect(run("Du bist ein geduldiger Enkel. Erklär Oma mit einem Beispiel aus dem Alltag, was eine Cloud ist, ohne Fachbegriffe.", "q9").passed).toBe(true);
    expect(run("Du bist Professor. Erklär, was eine Cloud ist.", "q9").passed).toBe(false);
  });

  it("Q13: SMS mit den Preisen vom letzten Jahr nach dem Post mit aktuellen besteht nicht", () => {
    const post = read("Social-Media-Post fürs Café: Kürbis-Latte 190 ₵, Kuchen 150 ₵, −15 % bis 12:00, bis 30. November. Warm.", stage("q13"));
    expect(post).toMatchObject({ format: "f.post", data: "d.camp.oct" });
    const sms = read("SMS bis 160 Zeichen: Latte 160 ₵, Kuchen 120 ₵", stage("q13", 1));
    expect(sms).toMatchObject({ format: "f.sms", data: "d.camp.old" });
    expect(runPrompt(stage("q13", 1), sms, t, { 0: post }).passed).toBe(false);
  });

  it("gesperrte Slots werden nicht erkannt: ohne Spickzettel zählt das Beispiel nicht", () => {
    const unlocked: SlotId[] = ["goal", "data", "format", "tone"];
    expect(read("SMS über Winterreifen, zum Beispiel: „Radwerk“: Zeit für Winterreifen!", stage("q5"), unlocked).examples).toBeUndefined();
  });
});
