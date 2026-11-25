import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { openDb, setDb, getDb } from "./db";
import { resetAttempts } from "./auth";
import { currentWeekCode } from "./weekCode";
import { POST } from "@/app/api/auth/register/route";

const req = (body: object, cookie = "") =>
  new NextRequest("https://game.taktai.de/api/auth/register", {
    method: "POST",
    headers: { "content-type": "application/json", origin: "https://game.taktai.de", host: "game.taktai.de", ...(cookie ? { cookie } : {}) },
    body: JSON.stringify(body),
  });

describe("регистрация немецких игроков по коду недели", () => {
  beforeEach(() => {
    setDb(openDb(":memory:"));
    resetAttempts();
    process.env.GAME_BOT_USERNAME = "test_bot";
    process.env.WEEK_CODE_SECRET = "test-secret-1234567890";
  });
  afterEach(() => {
    setDb(null);
    delete process.env.GAME_BOT_USERNAME;
    delete process.env.WEEK_CODE_SECRET;
  });

  it("без кода или с неверным кодом — отказ, с кодом недели — аккаунт с согласием", async () => {
    expect((await POST(req({ email: "a@x.de", password: "password1", lang: "de" }))).status).toBe(403);
    expect((await POST(req({ email: "a@x.de", password: "password1", lang: "de", code: "KI-0000x" }))).status).toBe(403);
    const ok = await POST(req({ email: "a@x.de", password: "password1", lang: "de", source: "wa", consent: true, code: currentWeekCode().toLowerCase() }));
    expect(ok.status).toBe(200);
    expect(getDb().prepare("SELECT lang, source, consent FROM users WHERE email = 'a@x.de'").get()).toEqual({ lang: "de", source: "wa", consent: 1 });
    const stats = getDb().prepare("SELECT metric, n FROM funnel_daily ORDER BY metric").all();
    expect(stats).toEqual([{ metric: "code_bad", n: 2 }, { metric: "code_ok", n: 1 }]);
  });

  it("без секрета (локальная разработка) код не нужен", async () => {
    delete process.env.WEEK_CODE_SECRET;
    expect((await POST(req({ email: "b@x.de", password: "password1" }))).status).toBe(200);
  });
});
