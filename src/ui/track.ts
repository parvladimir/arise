// Счётчики промо-страницы: каждый шаг отправляем один раз за загрузку страницы.

const sent = new Set<string>();

export function trackPromo(event: "demo_start" | "demo_done" | "cta_demo" | "cta_main", source: string, lang: "ru" | "de" = "ru") {
  if (sent.has(event)) return;
  sent.add(event);
  try {
    void fetch("/api/stats/event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event, source, lang }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // статистика не должна мешать игроку
  }
}
