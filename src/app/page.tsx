import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { Game } from "@/ui/Game";
import { Gate } from "@/ui/Gate";
import { GateDe } from "@/ui/GateDe";
import { LocaleProvider } from "@/ui/locale";
import { botUrl, bump, gateEnabled, hasAccess, playersCount } from "@/server/access";
import { LANG_COOKIE, resolveLocale } from "@/core/locale";

export const dynamic = "force-dynamic";

// Вход в игру — по личной ссылке из Telegram-бота ТАКТ AI (подписка на канал). Без неё — промо-страница.
// Немецкая версия (?lang=de или выбор игрока): вход по почте, без Telegram (подписку на WhatsApp-канал проверить нельзя).
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams;
  if (typeof q.k === "string") redirect(`/api/access?k=${encodeURIComponent(q.k)}`);
  const jar = await cookies();
  const hdr = await headers();
  const queryLang = typeof q.lang === "string" ? q.lang : null;
  const locale = resolveLocale({
    query: queryLang,
    cookie: jar.get(LANG_COOKIE)?.value,
    acceptLanguage: hdr.get("accept-language"),
    autoDe: process.env.DE_AUTO === "on",
  });
  const remember = queryLang === locale;
  const game = (
    <LocaleProvider locale={locale} remember={remember} showSwitch={process.env.DE_AUTO === "on"}>
      <Game />
    </LocaleProvider>
  );
  if (!gateEnabled()) return game;
  if (hasAccess((name) => jar.get(name)?.value)) return game;
  const from = typeof q.from === "string" ? q.from.replace(/[^\w-]/g, "").slice(0, 32) : "";
  // Превью ссылок (Telegram, Instagram, поисковики) и служебные проверки в статистику не считаем.
  const ua = hdr.get("user-agent") ?? "";
  const human = ua && !/bot|crawl|spider|preview|facebookexternalhit|meta-external|whatsapp|curl|wget|python|httpx|headless|playwright|node-fetch/i.test(ua);
  if (locale === "de") {
    if (human) bump("view_de", from || "direct");
    return (
      <LocaleProvider locale="de" remember={remember}>
        <GateDe source={from || "direct"} />
      </LocaleProvider>
    );
  }
  if (human) bump("view", from || "direct");
  return (
    <Gate
      botUrl={botUrl(from || "site")}
      demoUrl={botUrl(from ? `demo_${from}`.slice(0, 32) : "demo")}
      players={playersCount()}
      igUrl={process.env.IG_URL || undefined}
      bad={q.access === "bad"}
    />
  );
}
