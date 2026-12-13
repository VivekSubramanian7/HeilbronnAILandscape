import { AUDIENCES, COSTS, FORMATS, LEVELS, REGIONS, TOPICS } from "@/data/catalog";

export type Lang = "de" | "en";

// Filter labels per language. English comes from the catalog; offer texts themselves are not translated yet.
const LABELS = {
  en: { AUDIENCES, TOPICS, LEVELS, COSTS, FORMATS, REGIONS },
  de: {
    AUDIENCES: {
      oeffentlichkeit: "Alle", kinder: "Kinder", jugendliche: "Jugendliche", eltern: "Eltern",
      paedagogen: "Lehrkräfte & Pädagog:innen", senioren: "Senior:innen", frauen: "Frauen", studierende: "Studierende",
      arbeitnehmer: "Beschäftigte & Arbeitsuchende", fachkraefte: "Fachkräfte", fuehrungskraefte: "Führungskräfte",
      unternehmen: "Unternehmen & KMU", gruender: "Gründer:innen", verwaltung: "Öffentliche Verwaltung", forschende: "Forschende",
    },
    TOPICS: {
      "ki-grundlagen": "KI-Grundlagen", "ki-anwendung": "KI im Beruf & Unternehmen", programmierung: "Programmieren & Coding",
      mint: "MINT & Forschung", quanten: "Quantencomputing", robotik: "Robotik", cybersicherheit: "Cybersicherheit",
      transformation: "Transformation & Wandel in der Autoindustrie", karriere: "Karriere & Weiterbildung",
      gruendung: "Gründung & Innovation", foerderung: "Förderung & Stipendien", studium: "Studium",
      "digitale-kompetenz": "Digitale Grundkenntnisse",
    },
    LEVELS: ["Keine Vorkenntnisse", "Grundkenntnisse", "Fortgeschrittene Kenntnisse", "Expertenwissen"],
    COSTS: { kostenlos: "Kostenlos", kostenpflichtig: "Kostenpflichtig", teils: "Teilweise kostenlos", unbekannt: "Kosten unbekannt" },
    FORMATS: { praesenz: "Vor Ort", online: "Online" },
    REGIONS: { heilbronn: "Heilbronn", hohenlohe: "Hohenlohe", stuttgart: "Stuttgart", online: "Online / bundesweit" },
  },
};

const TEXT = {
  en: {
    brand: "Heilbronn Knowledge Compass", switchTo: "Deutsch", switchLabel: "Auf Deutsch wechseln",
    toDark: "Switch to dark mode", toLight: "Switch to light mode",
    eyebrow: "AI & quantum ecosystem Heilbronn-Franken",
    title: "Discover your future in the AI and quantum ecosystem",
    pillars: "Discover. Learn. Upskill. Start up. Make it happen.",
    intro: "Learning, further training, events, start-ups and research, all in one place.",
    audience: "Who is it for?", topic: "Topic", level: "Prior knowledge", format: "Format", region: "Where", cost: "Cost",
    any: "Any", upTo: (l: string) => `Up to: ${l.toLowerCase()}`, andOnline: (r: string) => `${r} and online`,
    freeOption: "Free (or partly free)", free: "Free",
    search: "Search", reset: "Reset", searchFilters: "Search with filters",
    aiOpen: "Describe it to AI", aiClose: "Close AI search",
    aiTitle: "Describe what you need", aiIntro: "In your own words, English or German. The AI fills in the filters above for you. It never invents offers.",
    aiNotice: "This search uses AI (OpenAI, USA). Your text is sent there to be interpreted. Please don't enter personal details such as names or health information.",
    aiHint: "e.g. My mother (75) wants to understand ChatGPT – or: Our company is looking for funding for an AI project", aiSearch: "Search with AI", searching: "Searching …",
    offers: (n: number) => `${n} ${n === 1 ? "offer" : "offers"}`, providers: (n: number) => `${n} ${n === 1 ? "provider" : "providers"}`,
    aiUnderstood: "AI understood", localUnderstood: "Recognised (keyword matching, AI not configured)", noFilters: "no filters – showing everything",
    aiBusy: "Too many AI searches right now. Please wait a moment or use the filters above.",
    mapView: "View on map", listView: "View as list",
    noneTitle: "No offers match.", noneHint: "Set one or two filters back to “Any”.",
    upcoming: "Upcoming dates", moreDates: (n: number) => `Show ${n} more ${n === 1 ? "date" : "dates"}`, fewerDates: "Show fewer dates",
    allDates: (n: number) => `All ${n} dates on the provider’s website`,
    checked: (d: string) => `From the provider’s website, checked ${d}`,
    viewOffer: "View offer", newWindow: "(opens in a new window)",
    toCheck: "Details to check", online: "Online", inPerson: (r: string) => `In person in ${r}`, requires: (x: string) => `Requires ${x}`,
    unmapped: "Online or without an address, so not on the map", imprint: "Imprint", privacy: "Privacy", sources: "Sources",
    finder: "Search every offer and date in detail in the Angebotsfinder (in German)",
    stopRecording: "Turn off recording", recordingOff: "Recording is turned off",
    contentNote: "Offer descriptions are currently only available in English.",
  },
  de: {
    brand: "Heilbronner Wissenskompass", switchTo: "English", switchLabel: "Switch to English",
    toDark: "Zum dunklen Modus wechseln", toLight: "Zum hellen Modus wechseln",
    eyebrow: "KI- & Quanten-Ökosystem Heilbronn-Franken",
    title: "Entdecken Sie Ihre Zukunft im KI- und Quanten-Ökosystem",
    pillars: "Kennenlernen. Lernen. Weiterbilden. Gründen. Machen.",
    intro: "Lernen, Weiterbildung, Veranstaltungen, Gründung und Forschung an einem Ort.",
    audience: "Für wen?", topic: "Thema", level: "Vorkenntnisse", format: "Format", region: "Wo", cost: "Kosten",
    any: "Egal", upTo: (l: string) => `Bis: ${l}`, andOnline: (r: string) => `${r} und online`,
    freeOption: "Kostenlos (oder teilweise)", free: "Kostenlos",
    search: "Suchen", reset: "Zurücksetzen", searchFilters: "Mit Filtern suchen",
    aiOpen: "Der KI beschreiben", aiClose: "KI-Suche schließen",
    aiTitle: "Beschreiben Sie, was Sie suchen", aiIntro: "In eigenen Worten, auf Deutsch oder Englisch. Die KI setzt die Filter oben für Sie. Sie erfindet keine Angebote.",
    aiNotice: "Diese Suche nutzt KI (OpenAI, USA). Ihr Text wird dorthin übermittelt, um ihn auszuwerten. Bitte geben Sie keine persönlichen Daten wie Namen oder Gesundheitsangaben ein.",
    aiHint: "z. B. Meine Mutter (75) möchte ChatGPT verstehen – oder: Unser Betrieb sucht Förderung für ein KI-Projekt", aiSearch: "Mit KI suchen", searching: "Suche läuft …",
    offers: (n: number) => `${n} ${n === 1 ? "Angebot" : "Angebote"}`, providers: (n: number) => `${n} ${n === 1 ? "Anbieter" : "Anbieter"}`,
    aiUnderstood: "Die KI hat verstanden", localUnderstood: "Erkannt (Stichwortsuche, KI nicht eingerichtet)", noFilters: "keine Filter – alles wird angezeigt",
    aiBusy: "Gerade zu viele KI-Suchen. Bitte kurz warten oder die Filter oben nutzen.",
    mapView: "Auf der Karte zeigen", listView: "Als Liste zeigen",
    noneTitle: "Keine passenden Angebote.", noneHint: "Setzen Sie ein, zwei Filter auf „Egal“.",
    upcoming: "Nächste Termine", moreDates: (n: number) => `${n} weitere ${n === 1 ? "Termin" : "Termine"} anzeigen`, fewerDates: "Weniger Termine anzeigen",
    allDates: (n: number) => `Alle ${n} Termine auf der Website des Anbieters`,
    checked: (d: string) => `Von der Website des Anbieters, geprüft am ${d}`,
    viewOffer: "Zum Angebot", newWindow: "(öffnet in neuem Fenster)",
    toCheck: "Noch zu prüfen", online: "Online", inPerson: (r: string) => `Vor Ort in ${r}`, requires: (x: string) => `Voraussetzung: ${x}`,
    unmapped: "Online oder ohne Adresse, daher nicht auf der Karte", imprint: "Impressum", privacy: "Datenschutz", sources: "Quellen",
    finder: "Alle Angebote und Termine im Detail durchsuchen: zum Angebotsfinder",
    stopRecording: "Aufzeichnung deaktivieren", recordingOff: "Aufzeichnung ist deaktiviert",
    contentNote: "Die Angebotsbeschreibungen gibt es derzeit nur auf Englisch.",
  },
} satisfies Record<Lang, Record<string, string | ((...a: never[]) => string)>>;

export const dict = (lang: Lang) => ({ ...TEXT[lang], ...LABELS[lang], locale: lang === "de" ? "de-DE" : "en-GB" });
export type Dict = ReturnType<typeof dict>;
