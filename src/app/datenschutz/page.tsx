import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = { title: "Datenschutz – Heilbronner Wissenskompass" };

export default function Datenschutz() {
  return (
    <LegalPage title="Datenschutzerklärung">
      <h2>1. Verantwortlicher</h2>
      <p>[Name der Organisation, Anschrift, E-Mail] – siehe Impressum.<br />Datenschutzbeauftragte:r: [Name, Kontakt, falls bestellt]</p>

      <h2>2. Keine Anmeldung, keine Cookies, kein Tracking</h2>
      <p>
        Sie können den Heilbronner Wissenskompass ohne Anmeldung nutzen. Wir setzen keine Cookies und keine Analyse- oder Werbedienste ein.
        Ihre Sprachwahl (Deutsch/Englisch) wird nur lokal in Ihrem Browser gespeichert (localStorage) und nicht an uns übertragen.
      </p>

      <h2>3. Hosting</h2>
      <p>
        Die Website wird bei [Vercel Inc., USA – Region / Auftragsverarbeitungsvertrag prüfen] gehostet. Beim Aufruf werden technisch
        notwendige Daten (z. B. IP-Adresse, Zeitpunkt, aufgerufene Seite) verarbeitet, um die Seite auszuliefern und vor Missbrauch
        zu schützen (Art. 6 Abs. 1 lit. f DSGVO). [Speicherdauer der Server-Logs]
      </p>

      <h2>4. KI-Suche</h2>
      <p>
        Die Funktion „Der KI beschreiben“ ist freiwillig. Nur wenn Sie sie nutzen, wird Ihr eingegebener Text an OpenAI
        ([OpenAI Ireland Ltd. / OpenAI L.L.C., USA – Vertragspartner und Auftragsverarbeitungsvertrag prüfen]) übermittelt.
        Die KI wandelt den Text in Suchfilter um; sie erzeugt keine Angebote. Wir speichern Ihren Text nicht.
        Bitte geben Sie keine persönlichen Daten wie Namen oder Gesundheitsangaben ein.
      </p>
      <p>
        Rechtsgrundlage: [Art. 6 Abs. 1 lit. f DSGVO – berechtigtes Interesse an einer verständlichen Suche]. Übermittlung in die USA:
        [EU-US Data Privacy Framework / Standardvertragsklauseln]. Zum Schutz vor Missbrauch wird Ihre IP-Adresse kurzzeitig
        (höchstens 10 Minuten, nur im Arbeitsspeicher) zur Begrenzung der Anfragen genutzt.
      </p>

      <h2>5. Kartendarstellung</h2>
      <p>
        Die Kartenansicht lädt Kartenkacheln von OpenStreetMap (OpenStreetMap Foundation, Vereinigtes Königreich). Dabei wird Ihre
        IP-Adresse an OpenStreetMap übertragen. Die Karte wird erst geladen, wenn Sie „Auf der Karte zeigen“ wählen.
      </p>

      <h2>6. Links zu Anbietern</h2>
      <p>Wenn Sie einem Link zu einem Anbieter folgen, gilt dort dessen Datenschutzerklärung.</p>

      <h2>7. Ihre Rechte</h2>
      <p>Sie haben das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit und Widerspruch
        (Art. 15–21 DSGVO). Sie können sich außerdem bei einer Aufsichtsbehörde beschweren, z. B. beim Landesbeauftragten für den
        Datenschutz und die Informationsfreiheit Baden-Württemberg.</p>

      <p className="text-sm text-muted-foreground">Stand: [Datum]</p>
    </LegalPage>
  );
}
