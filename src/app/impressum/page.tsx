import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";

export const metadata: Metadata = { title: "Impressum – Heilbronner Wissenskompass" };

export default function Impressum() {
  return (
    <LegalPage title="Impressum">
      <h2>Angaben gemäß § 5 DDG</h2>
      <p>[Name der Organisation / des Vereins]<br />[Straße, Hausnummer]<br />[PLZ Ort]</p>
      <p>Vertreten durch: [Vorstand / Geschäftsführung]<br />Registereintrag: [Vereins- oder Handelsregister, Nummer, Gericht]</p>
      <h2>Kontakt</h2>
      <p>E-Mail: [E-Mail-Adresse]<br />Telefon: [Telefonnummer]</p>
      <h2>Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV</h2>
      <p>[Name, Anschrift]</p>
      <h2>Hinweis zu den Angeboten</h2>
      <p>
        Der Heilbronner Wissenskompass verweist auf Angebote externer Anbieter. Für deren Inhalte, Termine und Preise sind die jeweiligen
        Anbieter verantwortlich. Wir prüfen die Angaben sorgfältig, übernehmen aber keine Gewähr für Vollständigkeit und Aktualität.
      </p>
    </LegalPage>
  );
}
