// Немецкая промо-страница игры (?lang=de): демо-заказ без входа и регистрация по почте. Telegram не нужен.

import { TaktLogo } from "./Mascot";
import { GateDemo } from "./GateDemo";
import { GateSignupDe } from "./GateSignupDe";
import { LangSwitch } from "./locale";

const POINTS = [
  { icon: "✦", title: "Prompts an echten Aufträgen", text: "Mail an den Vermieter, SMS für die Autowerkstatt, Werbung fürs Café. Jeder Auftrag zeigt dir, wie die KI dich beim ersten Mal versteht." },
  { icon: "◆", title: "So funktioniert KI", text: "Kurze Lektionen in der TAKT-Schule: Tokens, Kontext, Halluzinationen, Rollen – mit Beispielen und direkt zum Ausprobieren." },
  { icon: "▲", title: "Vom ersten Job zum eigenen Studio", text: "Nimm Aufträge an, verdien Geld, kauf dir Technik, E-Scooter, Auto – und bau dein eigenes KI-Studio auf." },
  { icon: "●", title: "Ein Skill, der zählt", text: "Danach schreibst du Prompts bewusst: Rolle, Kontext, Format, Grenzen. Genau dafür wird heute bezahlt." },
];

const CHANNEL = "https://whatsapp.com/channel/0029VbEd03h7oQhjTIt2r81E";
const STEPS = ["WhatsApp-Kanal „TAKT AI – KI einfach erklärt“ abonnieren", "Den angepinnten „Spielcode der Woche“ kopieren", "Hier mit E-Mail und Code anmelden – fertig"];

export function GateDe({ source }: { source: string }) {
  return (
    <main className="menu-bg relative min-h-dvh overflow-hidden px-4 pb-16 pt-4 sm:px-8">
      <header className="mx-auto flex max-w-5xl items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <TaktLogo className="h-7" />
          <span className="text-[11px] font-semibold uppercase tracking-[0.25em] text-muted">TAKT AI</span>
        </div>
        <div className="flex items-center gap-2">
          <LangSwitch />
          <a href="#signup" className="rounded-full border border-white/15 px-3 py-1.5 text-sm font-semibold transition hover:border-white/30">
            Anmelden →
          </a>
        </div>
      </header>

      <div className="mx-auto mt-6 flex max-w-5xl flex-col items-center gap-8 lg:flex-row lg:items-start lg:gap-14">
        <section className="w-full max-w-xl text-center lg:pt-6 lg:text-left">
          <h1 className="menu-title text-5xl font-black leading-[0.95] tracking-tight sm:text-7xl">
            <span className="block">AI</span>
            <span className="menu-title-rise block">RISE</span>
          </h1>
          <p className="mx-auto mt-4 max-w-md text-lg lg:mx-0">
            Dein Nachbar schafft mit KI in einer Minute, wofür du drei Stunden brauchst. <b>Lern das auch</b> – und bau dein eigenes KI-Studio auf.
          </p>
          <p className="mt-3 text-sm text-muted">Kostenlos · auf Deutsch · im Browser, ohne App</p>
          <p className="mt-5 hidden text-sm text-muted lg:block">Rechts dein erster Auftrag. Spiel ihn direkt hier, ohne Anmeldung →</p>
        </section>
        <section className="w-full max-w-md">
          <GateDemo botUrl="#signup" locale="de" source={source} />
        </section>
      </div>

      <section className="mx-auto mt-12 flex max-w-5xl flex-col items-center gap-8 lg:flex-row lg:items-start lg:gap-14">
        <div className="w-full max-w-xl text-center lg:text-left">
          <h2 className="text-2xl font-bold">So kommst du ins Spiel</h2>
          <p className="mt-2 text-sm text-muted">Kostenlos. Du brauchst nur den Spielcode der Woche aus unserem WhatsApp-Kanal.</p>
          <ol className="mx-auto mt-4 grid max-w-md gap-2 text-left lg:mx-0">
            {STEPS.map((s, i) => (
              <li key={s} className="flex items-center gap-3 rounded-xl border border-white/10 bg-surface/70 px-4 py-3 text-sm">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ai/20 font-bold text-ai">{i + 1}</span>
                {s}
              </li>
            ))}
          </ol>
          <a
            href={CHANNEL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-[#25d366] px-6 py-3 text-base font-bold text-[#04210f] transition hover:brightness-110"
          >
            💬 WhatsApp-Kanal öffnen
          </a>
        </div>
        <GateSignupDe source={source} />
      </section>

      <section className="mx-auto mt-14 grid max-w-5xl gap-3 sm:grid-cols-2">
        {POINTS.map((p) => (
          <article key={p.title} className="rounded-2xl border border-white/10 bg-surface/70 p-5">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <span className="text-ai">{p.icon}</span>
              {p.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{p.text}</p>
          </article>
        ))}
      </section>

      <footer className="mx-auto mt-10 max-w-5xl text-center text-xs text-muted">
        Ein Spiel von TAKT AI – KI einfach erklärt ·{" "}
        <a href={CHANNEL} className="underline">WhatsApp-Kanal</a> ·{" "}
        <a href="/datenschutz" className="underline">Datenschutz</a>
      </footer>
    </main>
  );
}
