// Datenschutzhinweise für die deutsche Version (Anmeldung per E-Mail). Kontakt — из CONTACT_EMAIL на сервере.

export const dynamic = "force-dynamic";
export const metadata = { title: "Datenschutz · AI RISE" };

export default function Datenschutz() {
  const contact = process.env.CONTACT_EMAIL || "";
  return (
    <main lang="de" className="mx-auto max-w-2xl px-4 py-10 leading-relaxed">
      <h1 className="text-3xl font-black">Datenschutzhinweise</h1>
      <p className="mt-2 text-sm text-muted">AI RISE – ein Lernspiel von TAKT AI · Stand: November 2026</p>

      <h2 className="mt-8 text-xl font-bold">Was wir speichern</h2>
      <ul className="mt-2 list-disc space-y-1 pl-6">
        <li>deine E-Mail-Adresse und dein Passwort (nur als verschlüsselter Hash, nie im Klartext),</li>
        <li>deinen Spielstand (Fortschritt, Name und Avatar im Spiel),</li>
        <li>ob du freiwillig E-Mails mit KI-Tipps und Angeboten erhalten möchtest, und wann du zugestimmt hast,</li>
        <li>die Sprache und über welchen Link du gekommen bist (z. B. WhatsApp-Kanal), ohne Bezug zu anderen Daten,</li>
        <li>ein Sitzungs-Cookie, damit du angemeldet bleibst, und ein Cookie mit deiner Spracheinstellung.</li>
      </ul>

      <h2 className="mt-8 text-xl font-bold">Wofür</h2>
      <p className="mt-2">Damit du spielen und auf jedem Gerät weiterspielen kannst. E-Mails mit Tipps und Angeboten bekommst du nur, wenn du das Häkchen gesetzt hast. Abmeldung ist jederzeit möglich.</p>

      <h2 className="mt-8 text-xl font-bold">Wo</h2>
      <p className="mt-2">Auf einem Server von Hetzner in Deutschland (Nürnberg). Wir geben deine Daten nicht weiter und verkaufen sie nicht. Es gibt keine Werbe-Tracker.</p>

      <h2 className="mt-8 text-xl font-bold">Löschen und Auskunft</h2>
      <p className="mt-2">
        Du kannst jederzeit Auskunft verlangen oder dein Konto samt Spielstand löschen lassen.
        {contact ? (
          <>
            {" "}Schreib dazu an <a className="underline" href={`mailto:${contact}`}>{contact}</a>.
          </>
        ) : (
          <> Schreib uns dazu über den WhatsApp-Kanal von TAKT AI.</>
        )}
      </p>

      <p className="mt-10"><a href="/?lang=de" className="font-semibold text-ai underline">← Zurück zum Spiel</a></p>
    </main>
  );
}
