import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = { title: "Datenschutz – WissenKompass" };

export default function Datenschutz() {
  return (
    <LegalPage title="Datenschutzerklärung">
      <h2>1. Verantwortlicher</h2>
      <p>[Name der Organisation, Anschrift, E-Mail] – siehe Impressum.<br />Datenschutzbeauftragte:r: [Name, Kontakt, falls bestellt]</p>

      <h2>2. Keine Anmeldung, keine Cookies, keine Analyse</h2>
      <p>
        Sie können den WissenKompass ohne Anmeldung nutzen. Wir setzen keine Cookies, keine Analyse- oder Werbedienste ein.
        Ihre Anzeigeeinstellungen (z. B. ob Termine eingeblendet werden) werden nur lokal in Ihrem Browser gespeichert
        (localStorage) und nicht an uns übertragen.
      </p>

      <h2>3. Hosting</h2>
      <p>
        Die Website wird bei der IONOS SE, Elgendorfer Str. 57, 56410 Montabaur, gehostet ([Rechenzentrum in Deutschland, Auftragsverarbeitungsvertrag prüfen]). Beim Aufruf werden technisch
        notwendige Daten (z. B. IP-Adresse, Zeitpunkt, aufgerufene Seite) verarbeitet, um die Seite auszuliefern und vor Missbrauch
        zu schützen (Art. 6 Abs. 1 lit. f DSGVO). [Speicherdauer der Server-Logs]
      </p>

      <h2>4. Datenbank</h2>
      <p>
        Die Angebote und Termine liegen in einer Datenbank bei Supabase ([Supabase Inc., USA; Serverstandort Frankfurt am Main –
        Auftragsverarbeitungsvertrag prüfen]). Beim Suchen ruft Ihr Browser die Angebote direkt dort ab; dabei werden technisch
        notwendige Daten wie Ihre IP-Adresse verarbeitet (Art. 6 Abs. 1 lit. f DSGVO). Ihre Suchangaben werden nicht gespeichert.
      </p>
      <p>
        Für die Pflege der Angebote melden sich berechtigte Redakteurinnen und Redakteure mit E-Mail-Adresse und Passwort an.
        Ihre Anmeldung wird für die Dauer der Sitzung im Browser gespeichert (sessionStorage).
      </p>

      <h2>5. Links zu Anbietern</h2>
      <p>Wenn Sie einem Link zu einem Anbieter folgen, gilt dort dessen Datenschutzerklärung.</p>

      <h2>6. Ihre Rechte</h2>
      <p>Sie haben das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit und Widerspruch
        (Art. 15–21 DSGVO). Sie können sich außerdem bei einer Aufsichtsbehörde beschweren, z. B. beim Landesbeauftragten für den
        Datenschutz und die Informationsfreiheit Baden-Württemberg.</p>

      <p className="text-sm text-gray-500">Stand: [Datum]</p>
    </LegalPage>
  );
}
