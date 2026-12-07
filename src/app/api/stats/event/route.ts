import type { NextRequest } from "next/server";
import { bump, isHumanUa, isPromoEvent } from "@/server/access";
import { tooManyAttempts } from "@/server/auth";
import { clientIp, json, readJson, sameOrigin } from "@/server/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Шаги промо-страницы: начал демо, закончил демо, нажал кнопку в Telegram. Только счётчики по дням, без данных о человеке.
export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const body = await readJson(req);
  if (!body || !isPromoEvent(body.event)) return json({ error: "badRequest" }, 400);
  if (!isHumanUa(req.headers.get("user-agent"))) return json({ ok: true });
  if (tooManyAttempts(`promo:${clientIp(req)}`)) return json({ ok: true });
  const source = typeof body.source === "string" ? body.source : null;
  bump(body.lang === "de" ? `${body.event}_de` : body.event, source);
  return json({ ok: true });
}
