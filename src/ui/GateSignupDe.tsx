"use client";
// Немецкая регистрация: почта + пароль, необязательное согласие на письма (по умолчанию выключено), ссылка на Datenschutz.
// Подписку на WhatsApp-канал проверить нельзя, поэтому вход — по почте (аккаунт игры, прогресс сохраняется на сервере).

import { useState } from "react";

const ERR: Record<string, string> = {
  badEmail: "Bitte gib eine gültige E-Mail-Adresse ein.",
  shortPassword: "Das Passwort braucht mindestens 8 Zeichen.",
  taken: "Diese E-Mail ist schon registriert. Melde dich unten an.",
  wrongLogin: "E-Mail oder Passwort stimmt nicht.",
  tooMany: "Zu viele Versuche. Warte bitte 15 Minuten.",
  badCode: "Der Spielcode stimmt nicht. Den aktuellen Code findest du im WhatsApp-Kanal von TAKT AI.",
  network: "Keine Verbindung zum Server. Versuch es gleich nochmal.",
};

const CHANNEL = "https://whatsapp.com/channel/0029VbEd03h7oQhjTIt2r81E";

export function GateSignupDe({ source }: { source: string }) {
  const [mode, setMode] = useState<"register" | "login">("register");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    try {
      const body = mode === "register" ? { email, password, lang: "de", source, consent, code } : { email, password };
      const r = await fetch(`/api/auth/${mode}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      if (r.ok) {
        window.location.href = "/";
        return;
      }
      const j = (await r.json().catch(() => ({}))) as { error?: string };
      setErr(ERR[String(j.error)] ?? "Das hat nicht geklappt. Lade die Seite neu und versuch es nochmal.");
    } catch {
      setErr(ERR.network ?? null);
    }
    setBusy(false);
  }

  const input = "min-h-12 rounded-xl border border-white/15 bg-black/30 px-3 text-base";
  return (
    <form id="signup" onSubmit={submit} className="mx-auto grid w-full max-w-md scroll-mt-6 gap-3 rounded-3xl border border-ai/40 bg-surface/90 p-5 text-left">
      <p className="text-lg font-bold">{mode === "register" ? "Kostenlos spielen" : "Weiterspielen"}</p>
      <p className="-mt-2 text-sm text-muted">
        {mode === "register"
          ? "Mit E-Mail anmelden: Dein Fortschritt wird gespeichert und du spielst auf jedem Gerät weiter."
          : "Melde dich mit deiner E-Mail an – dein Fortschritt ist noch da."}
      </p>
      <input type="email" required autoComplete="email" placeholder="E-Mail" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
      <input
        type="password"
        required
        minLength={mode === "register" ? 8 : undefined}
        autoComplete={mode === "register" ? "new-password" : "current-password"}
        placeholder={mode === "register" ? "Passwort (mind. 8 Zeichen)" : "Passwort"}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className={input}
      />
      {mode === "register" && (
        <div className="grid gap-1">
          <input
            type="text"
            required
            autoComplete="off"
            autoCapitalize="characters"
            placeholder="Spielcode der Woche, z. B. KI-1234"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className={input}
          />
          <p className="text-xs text-muted">
            Den Code findest du jede Woche im{" "}
            <a href={CHANNEL} target="_blank" rel="noopener noreferrer" className="font-semibold text-ai underline">
              WhatsApp-Kanal von TAKT AI
            </a>
            . Kostenlos abonnieren, Code kopieren, losspielen.
          </p>
        </div>
      )}
      {mode === "register" && (
        <label className="flex items-start gap-3 text-sm leading-snug">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#8b3dff]" />
          <span>
            Ja, ich möchte gelegentlich KI-Tipps und Angebote von TAKT AI per E-Mail erhalten. <span className="text-muted">(Freiwillig – das Spiel funktioniert auch ohne. Abmeldung jederzeit.)</span>
          </span>
        </label>
      )}
      {err && <p role="alert" className="text-sm text-bad">{err}</p>}
      <button type="submit" disabled={busy} className="min-h-12 rounded-2xl bg-ai px-4 font-bold text-white transition hover:brightness-110 disabled:opacity-60">
        {busy ? "Einen Moment…" : mode === "register" ? "Konto anlegen und losspielen" : "Anmelden"}
      </button>
      <p className="text-xs text-muted">
        {mode === "register" ? "Mit der Anmeldung gelten unsere " : "Infos zu deinen Daten: "}
        <a href="/datenschutz" className="underline">Datenschutzhinweise</a>.
      </p>
      <button type="button" onClick={() => { setMode(mode === "register" ? "login" : "register"); setErr(null); }} className="text-sm font-semibold text-ai underline-offset-2 hover:underline">
        {mode === "register" ? "Schon ein Konto? Hier anmelden" : "Noch kein Konto? Kostenlos registrieren"}
      </button>
    </form>
  );
}
