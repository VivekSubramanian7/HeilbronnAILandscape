// The one list of pages the event scraper reads (scripts/scrape-events.mts). The /quellen page shows this same list.
// Keep it out of client code: visitors only see it after the password check in /api/sources.

// Offer id → pages to read. First link per offer comes from LernKompass_Daten_20261007.ods (institute + link per offer);
// later links are the providers' dedicated event pages, kept from the earlier per-provider list.
// Not in the sheet's list on purpose: KI-Campus hub for companies/administration ("always the same page"),
// Kursnet and appliedAI consulting (no matching offer in the catalog).
export const SOURCES: Record<string, string[]> = {
  "vhs-ki-gespraeche": ["https://www.vhs-heilbronn.de/heilbronner-ki-gespraeche/"],
  "vhs-kurse": ["https://www.vhs-heilbronn.de/programm/edv-internet-digitale-medien-2/", "https://www.vhs-heilbronn.de/kurssuche/"],
  "exp-mitmachen": ["https://www.experimenta.science/", "https://www.experimenta.science/besuchen/veranstaltungen/"],
  "exp-ki-pavillon": ["https://www.experimenta.science/ki/"],
  "exp-jfz-kurse": ["https://jfz.experimenta.science/"],
  stabi: ["https://stadtbibliothek.heilbronn.de/stadtbibliothek-heilbronn.html", "https://stadtbibliothek.heilbronn.de/stadtbibliothek-heilbronn/veranstaltungen.html"],
  "kic-kurse": ["https://ki-campus.org/"],
  "kic-weiterbildung": ["https://ki-campus.org/zielgruppen/unternehmen"],
  "kic-hub-regional": ["https://ki-campus.org/ueber-uns/hubs/hub-bw"],
  "aim-paedagogen": [
    "https://www.aim-akademie.org/kurse?kathaupt=18&suchesetzen=false&kfs_sonderrubrik=1272",
    "https://www.aim-akademie.org/kurse?kathaupt=18&suchesetzen=false&kfs_sonderrubrik=1263",
  ],
  "aim-kinder": ["https://www.aim-akademie.org/"],
  "aim-eltern": ["https://www.aim-akademie.org/"],
  "hhn-studium": ["https://www.hs-heilbronn.de/de", "https://www.hs-heilbronn.de/de/veranstaltungskalender"],
  "hhn-jugend": ["https://www.hs-heilbronn.de/de/jugendliche-und-eltern"],
  "hhn-schulen": ["https://www.hs-heilbronn.de/de/schulen-und-bildungstraeger"],
  "senioren-weiterbildung": ["https://ki-und-alter.de/ki-lernort/seniorenbuero-heilbronn/"],
  "senioren-beratung": ["https://senioren-fuer-andere.de/"],
  "tum-events": ["https://chn.tum.de/de/events"],
  "tum-ai-pioneers": ["https://ai-pioneers.io/"],
  "aai-online": ["https://www.appliedai-institute.de/", "https://www.appliedai-institute.de/community"],
  "aai-praesenz": ["https://www.appliedai-institute.de/community/aai-studio-heilbronn/", "https://www.appliedai-institute.de/community/events/"],
  "aai-meetup": ["https://share-eu1.hsforms.com/1EPFsVkYiSYOIk-zDEiCvRw2d7pp1"],
  "fh-quanten": ["https://www.hnfiz.fraunhofer.de/de/leistungen/fiz-angewandte-quanten-ki.html"],
  "ba-seminare": ["https://web.arbeitsagentur.de/vermittlung/vdb-ui/pc/veranstaltungen/uebersicht?art=SEMINAR"],
  "42": ["https://www.42heilbronn.de/de/"],
  "uih-workshops": ["https://urbaninnovationhub.de/", "https://urbaninnovationhub.de/termine/"],
  "hoh-kinder": ["https://innovationsregion.de/"],
  "hoh-weiterbildung": ["https://innovationsregion.de/projektekurse/kurse/"],
  // Providers not in the sheet: their event pages from the earlier list.
  aitraqc: ["https://ai-traqc.de/events"],
  startupcity: ["https://startupcity-heilbronn.de/events/"],
  woment: ["https://www.cosmos-hn.de/veranstaltungen/"],
};
