// Pilot dataset: 20 providers from "KI_ÖKOSYSTEM EOY&UH" (CSV, as of 20 Aug 2026), translated to English.
// Values are normalised from the CSV only. Anything uncertain is listed in `issues`, never guessed.
// Internal keys stay German (stable ids); only display labels are English.

export const AUDIENCES = {
  oeffentlichkeit: "Everyone",
  kinder: "Children",
  jugendliche: "Teenagers",
  eltern: "Parents",
  paedagogen: "Teachers & educators",
  senioren: "Seniors",
  frauen: "Women",
  studierende: "Students",
  arbeitnehmer: "Employees & job seekers",
  fachkraefte: "Skilled professionals",
  fuehrungskraefte: "Managers",
  unternehmen: "Companies & SMEs",
  gruender: "Founders",
  verwaltung: "Public administration",
  forschende: "Researchers",
} as const;

export const LEVELS = ["No prior knowledge", "Basic knowledge", "Advanced knowledge", "Expert"] as const;

export const COSTS = {
  kostenlos: "Free",
  kostenpflichtig: "Paid",
  teils: "Partly free",
  unbekannt: "Cost unknown",
} as const;

export const FORMATS = { praesenz: "In person", online: "Online" } as const;

export const TOPICS = {
  "ki-grundlagen": "AI basics",
  "ki-anwendung": "AI at work & in business",
  programmierung: "Programming & coding",
  mint: "STEM & research",
  quanten: "Quantum computing",
  robotik: "Robotics",
  cybersicherheit: "Cybersecurity",
  transformation: "Transformation & automotive change",
  karriere: "Career & further training",
  gruendung: "Start-ups & innovation",
  foerderung: "Funding & grants",
  studium: "University studies",
  "digitale-kompetenz": "Basic digital skills",
} as const;

export const REGIONS = { heilbronn: "Heilbronn", hohenlohe: "Hohenlohe", stuttgart: "Stuttgart", online: "Online / nationwide" } as const;

export type Audience = keyof typeof AUDIENCES;
export type Cost = keyof typeof COSTS;
export type Format = keyof typeof FORMATS;
export type Topic = keyof typeof TOPICS;
export type Region = keyof typeof REGIONS;

export type Provider = {
  id: string;
  name: string;
  description: string;
  url: string;
  contact?: string;
  address?: string;
  lat?: number;
  lng?: number;
  region: Region;
  sponsor?: string;
  issues: string[];
};

export type Offer = {
  id: string;
  provider: string;
  title: string;
  description: string;
  url?: string;
  contact?: string;
  audiences: Audience[];
  level: 0 | 1 | 2 | 3;
  prerequisite?: string;
  cost: Cost;
  format: Format;
  region?: Region; // overrides provider region (e.g. online offers)
  topics: Topic[];
  tags: string[];
  issues?: string[];
};

export const SOURCE = "CSV “AI Ecosystem Heilbronn-Franken”, as of 20 Aug 2026";

export const providers: Provider[] = [
  {
    id: "vhs", name: "Volkshochschule Heilbronn (adult education centre)",
    description: "A wide range of further education for the whole population.",
    url: "https://vhs-heilbronn.de/", contact: "gilliar@vhs-heilbronn.de · +49 7131 9965-0",
    address: "Kirchbrunnenstraße 12, 74072 Heilbronn", lat: 49.14112, lng: 9.21811, region: "heilbronn", issues: [],
  },
  {
    id: "experimenta", name: "experimenta",
    description: "Hands-on science centre for all age groups.",
    url: "https://experimenta.science/", contact: "info@experimenta.science · +49 7131 88795-0",
    address: "Experimenta-Platz 1, 74072 Heilbronn", lat: 49.14451, lng: 9.21491, region: "heilbronn",
    sponsor: "Dieter Schwarz Foundation", issues: [],
  },
  {
    id: "stadtbibliothek", name: "Stadtbibliothek Heilbronn (city library)",
    description: "“Library of the Year Baden-Württemberg 2025” – media and events.",
    url: "https://stadtbibliothek.heilbronn.de/stadtbibliothek-heilbronn.html",
    contact: "https://stadtbibliothek.heilbronn.de/ueber-uns/kontakt.html",
    address: "Berliner Platz 12, 74076 Heilbronn", lat: 49.14603, lng: 9.22144, region: "heilbronn", issues: [],
  },
  {
    id: "uih", name: "Urban Innovation Hub (uih!)",
    description: "An open real-world lab in the heart of Heilbronn that makes research and practice tangible for everyone.",
    url: "https://urbaninnovationhub.de", contact: "hallo@urbaninnovationhub.de",
    address: "Sülmerstraße 21, 74072 Heilbronn", lat: 49.14335, lng: 9.22052, region: "heilbronn",
    sponsor: "Fraunhofer IAO & Wissensstadt Heilbronn, funded by the Dieter Schwarz Foundation", issues: [],
  },
  {
    id: "kicampus", name: "KI-Campus (incl. Baden-Württemberg hub)",
    description: "Learning platform with free online AI courses; regional hub for Baden-Württemberg in Heilbronn.",
    url: "https://ki-campus.org", contact: "community@ki-campus.org", region: "online",
    sponsor: "Stifterverband with partners; BW hub funded by the Dieter Schwarz Foundation",
    issues: [],
  },
  {
    id: "aim", name: "AIM Akademie",
    description: "Training for parents, educators and teachers – “Encourage learning, share knowledge, dare the future”.",
    url: "https://www.aim-akademie.org/", contact: "info@aim-akademie.org · +49 7131 39097-0",
    address: "Bildungscampus 7, 74076 Heilbronn", lat: 49.14802, lng: 9.2150, region: "heilbronn",
    sponsor: "Dieter Schwarz Foundation",
    issues: [],
  },
  {
    id: "hhn", name: "Heilbronn University (HHN)",
    description: "One of the largest universities of applied sciences in Baden-Württemberg – engineering, business and computer science.",
    url: "https://www.hs-heilbronn.de/de", contact: "info@hs-heilbronn.de · +49 7131 504-0",
    address: "Max-Planck-Str. 39, 74081 Heilbronn (main campus; also Künzelsau and Schwäbisch Hall)", lat: 49.12258, lng: 9.20993,
    region: "heilbronn", issues: [],
  },
  {
    id: "seniorenbuero", name: "Seniorenbüro Heilbronn (senior citizens' office)",
    description: "Run by the association “Senioren für Andere e.V.”; an AI learning venue in the AI & Ageing competence network.",
    url: "https://ki-und-alter.de/ki-lernort/seniorenbuero-heilbronn/",
    contact: "seniorenbuero@senhn.de · +49 7131 962831",
    address: "Charlottenstraße 11, 74074 Heilbronn", lat: 49.13062, lng: 9.21827, region: "heilbronn",
    issues: ["The source listed an email instead of a website; linked to the AI & Ageing learning venue page"],
  },
  {
    id: "hill", name: "HILL – Heilbronn Institute for Lifelong Learning",
    description: "The central further-education institute of Heilbronn University (non-profit).",
    url: "https://hill-weiterbildung.de/", contact: "info@hill-heilbronn.de · +49 7131 504-6777",
    address: "Max-Planck-Str. 39, 74081 Heilbronn", lat: 49.12258, lng: 9.20993, region: "heilbronn",
    issues: [],
  },
  {
    id: "tum", name: "TUM Campus Heilbronn",
    description: "Branch of the Technical University of Munich on the Bildungscampus, focused on the key transformation topics of the digital age.",
    url: "https://chn.tum.de/de/", contact: "info.hn@chn.tum.de",
    address: "Bildungscampus 2, 74076 Heilbronn", lat: 49.14669, lng: 9.21756, region: "heilbronn", issues: [],
  },
  {
    id: "appliedai", name: "appliedAI Institute for Europe",
    description: "Helps Europe build skills and infrastructure for the responsible use of AI (Munich & Heilbronn).",
    url: "https://www.appliedai-institute.de/", contact: "connect@appliedai-institute.de", region: "heilbronn",
    issues: ["Website lists only the Munich address"],
  },
  {
    id: "fraunhofer", name: "Fraunhofer Research and Innovation Centres Heilbronn (HNFIZ)",
    description: "Nine research and innovation centres on key technologies – including hybrid AI, future skills, robotics and quantum AI.",
    url: "https://www.hnfiz.fraunhofer.de/de/leistungen.html",
    address: "Berliner Platz 12, 74072 Heilbronn", lat: 49.14603, lng: 9.22144, region: "heilbronn", issues: [],
  },
  {
    id: "aitraqc", name: "AI TRAQC",
    description: "EU-funded (ERDF) flagship project making the whole Heilbronn-Franken region a hub for AI and digital transformation.",
    url: "https://ai-traqc.de", contact: "info@ai-traqc.de · +49 7131 505-1244 (Dr. Benedikt Vianden)", region: "heilbronn",
    sponsor: "European Regional Development Fund (ERDF)", issues: ["No address in the source"],
  },
  {
    id: "kito", name: "KITO – AI Transfer Office of the IHK Heilbronn-Franken",
    description: "The chamber of commerce's AI transfer office: advice, networking and funding for SMEs.",
    url: "https://www.ihk.de/heilbronn-franken/servicemarken/ki-und-digitale-transformation/ki-transfer-office-6624794",
    contact: "nino.mirza@heilbronn.ihk.de · +49 7131 9677-105",
    address: "IHK Heilbronn-Franken, Ferdinand-Braun-Straße 20, 74074 Heilbronn", lat: 49.11926, lng: 9.22112, region: "heilbronn", issues: [],
  },
  {
    id: "kinavigator", name: "KI-Navigator (Transformative project)",
    description: "Part of the Transformative project, which supports the transformation of the automotive sector.",
    url: "https://ki-navigator.zukunftslenker.com/", contact: "info@heilbronn-franken.com · +49 7131 3825-0",
    address: "WHF Wirtschaftsförderung Heilbronn-Franken, Koepffstraße 17, 74076 Heilbronn", lat: 49.15512, lng: 9.21497,
    region: "heilbronn", issues: [],
  },
  {
    id: "arbeitsagentur", name: "Agentur für Arbeit Heilbronn (employment agency)",
    description: "Events platform of the Federal Employment Agency – courses and further training.",
    url: "https://web.arbeitsagentur.de/vermittlung/vdb-ui/pc/veranstaltungen/uebersicht?art=SEMINAR&format=ONLINE",
    contact: "Heilbronn@arbeitsagentur.de · +49 7131 969-0",
    address: "Rosenbergstraße 50, 74074 Heilbronn", lat: 49.13457, lng: 9.21307, region: "online",
    issues: ["Link shows nationwide online seminars, not local Heilbronn offers"],
  },
  {
    id: "42hn", name: "42 Heilbronn",
    description: "Coding school with on-site peer-to-peer learning – project-based and open around the clock.",
    url: "https://www.42heilbronn.de/de/", contact: "hello@42heilbronn.de", region: "heilbronn", issues: ["No address on the website"],
  },
  {
    id: "startupcity", name: "StartupCity Heilbronn",
    description: "Central platform for starting a business in the Heilbronn economic area.",
    url: "https://startupcity-heilbronn.de/", contact: "startupcity@heilbronn.de · +49 7131 56-0",
    address: "Marktplatz 7, 74072 Heilbronn", lat: 49.14279, lng: 9.21839, region: "heilbronn", issues: [],
  },
  {
    id: "woment", name: "WoMent",
    description: "Equality and innovation, thought together – a joint project of HHN, DHBW Heilbronn and Wissensstadt Heilbronn.",
    url: "https://www.wissensstadt.hn/woment/", contact: "woment@wissensstadt.hn",
    address: "Wissensstadt Heilbronn, Bildungscampus 1, 74076 Heilbronn", lat: 49.14701, lng: 9.21686, region: "heilbronn", issues: [],
  },
  {
    id: "hohenlohe", name: "Innovationsregion Hohenlohe",
    description: "Industry network with active involvement of schools and nurseries – “Shaping the future together”.",
    url: "https://innovationsregion.de/", contact: "info@innovationsregion.de · +49 7941 9627830",
    address: "Poststraße 36, 74613 Öhringen", lat: 49.20109, lng: 9.50130, region: "hohenlohe", issues: [],
  },
];

export const offers: Offer[] = [
  // VHS
  { id: "vhs-ki-gespraeche", provider: "vhs", title: "Heilbronn AI Talks", description: "Event series at the VHS about artificial intelligence.", audiences: ["oeffentlichkeit"], level: 0, cost: "kostenpflichtig", format: "praesenz", topics: ["ki-grundlagen"], tags: ["Event"] },
  { id: "vhs-kurse", provider: "vhs", title: "VHS courses on site", description: "Course programme of the adult education centre for the whole population.", audiences: ["oeffentlichkeit"], level: 0, cost: "teils", format: "praesenz", topics: ["digitale-kompetenz", "ki-grundlagen", "karriere"], tags: ["Courses"], issues: ["Most courses are paid; language cafés are free"] },
  // experimenta
  { id: "exp-mitmachen", provider: "experimenta", title: "Hands-on activities at the science centre", description: "Research in the lab, dialogues, observatory, Science Dome and makerspace.", audiences: ["oeffentlichkeit", "kinder", "jugendliche"], level: 0, cost: "kostenpflichtig", format: "praesenz", topics: ["mint"], tags: ["Lab", "Observatory", "ScienceDome", "Makerspace"] },
  { id: "exp-kurse", provider: "experimenta", title: "Courses at the science centre", description: "On-site courses: research in the lab, makerspace and more.", audiences: ["oeffentlichkeit", "kinder", "jugendliche"], level: 0, cost: "kostenpflichtig", format: "praesenz", topics: ["mint"], tags: ["Courses", "Makerspace"] },
  { id: "exp-ki-pavillon", provider: "experimenta", title: "AI Pavilion (exhibition)", description: "Introduces the general public and school classes to artificial intelligence.", audiences: ["oeffentlichkeit", "jugendliche", "paedagogen"], level: 0, cost: "kostenlos", format: "praesenz", topics: ["ki-grundlagen"], tags: ["Exhibition", "School classes"] },
  { id: "exp-jfz-projekte", provider: "experimenta", title: "Youth Research Centre – projects", description: "Realise your own ideas, Jugend forscht and competitions.", url: "https://jfz.experimenta.science/", contact: "jfz@experimenta.science · +49 7131 88795-678", audiences: ["jugendliche"], level: 2, cost: "kostenlos", format: "praesenz", topics: ["mint", "programmierung"], tags: ["Jugend forscht", "Competitions"] },
  { id: "exp-jfz-kurse", provider: "experimenta", title: "Youth Research Centre – courses", description: "Courses in biology, chemistry, technology and computer science.", url: "https://jfz.experimenta.science/", audiences: ["kinder", "jugendliche"], level: 1, cost: "kostenlos", format: "praesenz", topics: ["mint", "programmierung"], tags: ["Biology", "Chemistry", "Technology", "Computer science"] },
  // City library
  { id: "stabi", provider: "stadtbibliothek", title: "Media & events", description: "Books, media and events at the city library.", audiences: ["oeffentlichkeit"], level: 0, cost: "kostenpflichtig", format: "praesenz", topics: ["digitale-kompetenz"], tags: ["Media", "Events"] },
  // UIH
  { id: "uih-workshops", provider: "uih", title: "Exhibition, talks & workshops", description: "Interactive formats on research and practice – including for retail, tourism and hospitality.", audiences: ["oeffentlichkeit", "unternehmen", "verwaltung"], level: 1, cost: "teils", format: "praesenz", topics: ["ki-anwendung", "transformation"], tags: ["Retail", "Tourism", "Hospitality"] },
  // KI-Campus
  { id: "kic-kurse", provider: "kicampus", title: "Free online AI courses", description: "Online courses, videos and podcasts to gain AI knowledge and skills.", audiences: ["oeffentlichkeit"], level: 0, cost: "kostenlos", format: "online", topics: ["ki-grundlagen"], tags: ["Video", "Podcast"] },
  { id: "kic-weiterbildung", provider: "kicampus", title: "Online AI further training", description: "In-depth online training on AI.", audiences: ["oeffentlichkeit", "fachkraefte"], level: 1, cost: "kostenlos", format: "online", topics: ["ki-grundlagen", "ki-anwendung", "karriere"], tags: ["Video", "Podcast"] },
  { id: "kic-hub-regional", provider: "kicampus", title: "BW hub – regional learning offers", description: "Regional AI learning offers focused on retail, food, schools and universities.", url: "https://ki-campus.org/ueber-uns/hubs/hub-bw", audiences: ["oeffentlichkeit"], level: 0, cost: "kostenlos", format: "online", topics: ["ki-grundlagen", "ki-anwendung"], tags: ["Retail", "Food", "School", "University"] },
  { id: "kic-hub-unternehmen", provider: "kicampus", title: "BW hub – AI for companies", description: "Online training on AI for companies.", url: "https://ki-campus.org/ueber-uns/hubs/hub-bw", audiences: ["unternehmen", "fachkraefte"], level: 1, cost: "kostenlos", format: "online", topics: ["ki-anwendung"], tags: [] },
  { id: "kic-hub-verwaltung", provider: "kicampus", title: "BW hub – AI for public administration", description: "Online training on AI for the public sector.", url: "https://ki-campus.org/ueber-uns/hubs/hub-bw", audiences: ["verwaltung"], level: 1, cost: "kostenlos", format: "online", topics: ["ki-anwendung"], tags: [] },
  { id: "kic-hub-hochschule", provider: "kicampus", title: "BW hub – AI for universities", description: "Online training on AI for universities.", url: "https://ki-campus.org/ueber-uns/hubs/hub-bw", audiences: ["studierende", "forschende"], level: 1, cost: "kostenlos", format: "online", topics: ["ki-anwendung"], tags: [] },
  // AIM
  { id: "aim-paedagogen", provider: "aim", title: "Training for educators", description: "Training for educators and teachers.", audiences: ["paedagogen"], level: 0, cost: "kostenlos", format: "praesenz", topics: ["digitale-kompetenz", "ki-grundlagen"], tags: [] },
  { id: "aim-kinder", provider: "aim", title: "Courses for children & teenagers", description: "Python, coding, gaming, AI, digital skills, cultures and languages.", audiences: ["kinder", "jugendliche"], level: 0, cost: "kostenlos", format: "praesenz", topics: ["programmierung", "ki-grundlagen", "digitale-kompetenz"], tags: ["Python", "Coding", "Gaming", "AI", "Languages"] },
  { id: "aim-eltern", provider: "aim", title: "AI & education for parents and volunteers", description: "Training on education and AI.", audiences: ["eltern", "oeffentlichkeit"], level: 0, cost: "kostenlos", format: "praesenz", topics: ["ki-grundlagen"], tags: ["Education", "AI", "Volunteering"] },
  // HHN
  { id: "hhn-studium", provider: "hhn", title: "Bachelor's and master's programmes", description: "Studies in engineering, business and computer science at the Heilbronn, Sontheim, Künzelsau and Schwäbisch Hall campuses.", audiences: ["studierende"], level: 1, prerequisite: "university entrance qualification", cost: "kostenpflichtig", format: "praesenz", topics: ["studium", "programmierung"], tags: ["Bachelor", "Master"] },
  { id: "hhn-win", provider: "hhn", title: "WiN network – science and young talent", description: "Information and exchange platform for research, doctorate and start-up topics.", url: "https://www.hs-heilbronn.de/de/de/netzwerk-win-wissenschaft-und-nachwuchs", audiences: ["studierende", "forschende", "gruender"], level: 2, prerequisite: "university entrance qualification", cost: "kostenlos", format: "praesenz", topics: ["gruendung", "karriere"], tags: ["Doctorate", "Start-up"] },
  { id: "hhn-jugend", provider: "hhn", title: "STEM and IT activities from age 8", description: "The university's STEM and IT activities for children and teenagers aged 8 and up.", url: "https://www.hs-heilbronn.de/de/jugendliche-und-eltern", audiences: ["kinder", "jugendliche", "eltern"], level: 0, cost: "teils", format: "praesenz", topics: ["mint", "programmierung"], tags: [], issues: ["Several activities are free; others don’t state a price"] },
  { id: "hhn-schulen", provider: "hhn", title: "Offers for schools and education providers", description: "University projects for schools and education providers.", url: "https://www.hs-heilbronn.de/de/schulen-und-bildungstraeger", audiences: ["paedagogen"], level: 0, cost: "unbekannt", format: "praesenz", topics: ["mint"], tags: ["Schools"], issues: ["Source: “free?” – unclear"] },
  // Senior citizens' office
  { id: "senioren-weiterbildung", provider: "seniorenbuero", title: "AI and digital training for seniors", description: "Training at the senior citizens' office as an AI learning venue.", audiences: ["senioren"], level: 0, cost: "kostenlos", format: "praesenz", topics: ["ki-grundlagen", "digitale-kompetenz"], tags: ["AI & Ageing"] },
  { id: "senioren-beratung", provider: "seniorenbuero", title: "One-to-one advice for seniors", description: "Personal one-to-one advice on digital topics.", audiences: ["senioren"], level: 1, cost: "kostenpflichtig", format: "praesenz", topics: ["digitale-kompetenz"], tags: ["One-to-one advice"] },
  // HILL
  { id: "hill-studium", provider: "hill", title: "Part-time bachelor's and master's programmes", description: "Further education and part-time study at Heilbronn University.", audiences: ["fachkraefte", "fuehrungskraefte", "arbeitnehmer"], level: 2, cost: "kostenpflichtig", format: "praesenz", topics: ["studium", "karriere"], tags: ["Part-time", "Course fees"] },
  // TUM
  { id: "tum-studium", provider: "tum", title: "Study & research (bachelor, master, doctorate)", description: "Degree programmes on the key transformation topics of the digital age.", url: "https://chn.tum.de/de/studiengaenge/ueberblick", audiences: ["studierende", "forschende"], level: 2, prerequisite: "university entrance or degree", cost: "unbekannt", format: "praesenz", topics: ["studium", "transformation"], tags: [] },
  { id: "tum-weiterbildung", provider: "tum", title: "Further training: AI, AI agents, AI as a colleague", description: "Training on AI, AI agents, “AI as a colleague” and digital transformation.", url: "https://chn.tum.de/de/weiterbildungen/ueber-uns", audiences: ["fachkraefte", "fuehrungskraefte"], level: 2, cost: "kostenpflichtig", format: "praesenz", topics: ["ki-anwendung", "transformation", "karriere"], tags: ["AI agents"] },
  { id: "tum-events", provider: "tum", title: "Events on AI", description: "Public events on AI and related topics.", url: "https://chn.tum.de/de/events", audiences: ["oeffentlichkeit"], level: 0, cost: "teils", format: "praesenz", topics: ["ki-grundlagen"], tags: ["Events"] },
  { id: "tum-ai-pioneers", provider: "tum", title: "AI Pioneers – free AI talent programme", description: "Relevant knowledge, networking and career opportunities for curious minds.", url: "https://ai-pioneers.io/", audiences: ["fachkraefte", "fuehrungskraefte", "oeffentlichkeit"], level: 1, cost: "kostenlos", format: "online", region: "online", topics: ["ki-anwendung", "karriere"], tags: ["Talent programme"] },
  // appliedAI
  { id: "aai-online", provider: "appliedai", title: "Online training: applying AI & the EU AI Act", description: "Videos, tools, publications and white papers – including on legislation and the EU AI Act.", audiences: ["oeffentlichkeit", "unternehmen", "verwaltung"], level: 0, cost: "kostenlos", format: "online", region: "online", topics: ["ki-anwendung"], tags: ["EU AI Act", "White paper"] },
  { id: "aai-praesenz", provider: "appliedai", title: "On-site training", description: "In-person training on the responsible use of AI.", audiences: ["oeffentlichkeit", "unternehmen"], level: 0, cost: "kostenlos", format: "praesenz", topics: ["ki-anwendung"], tags: [] },
  { id: "aai-meetup", provider: "appliedai", title: "AI Developer MeetUp", description: "Exchange for AI developers.", audiences: ["fachkraefte"], level: 3, cost: "kostenlos", format: "praesenz", topics: ["programmierung", "ki-anwendung"], tags: ["Community"] },
  // Fraunhofer
  { id: "fh-hybride-ki", provider: "fraunhofer", title: "Hybrid artificial intelligence", description: "Projects and events on intelligent agents, generative AI and self-learning systems.", url: "https://www.hnfiz.fraunhofer.de/de/leistungen/fiz-hybride-kuenstliche-intelligenz.html", contact: "Prof. Dr. Dirk Hecker (IAIS) +49 2241 14-2131 · Dr. Thomas Renner (IAO) +49 711 970-2417", audiences: ["unternehmen", "oeffentlichkeit"], level: 2, cost: "teils", format: "praesenz", topics: ["ki-anwendung"], tags: ["Generative AI", "Agents"] },
  { id: "fh-ki-schulung", provider: "fraunhofer", title: "AI training (incl. AI IceBreaker, AI4Retail)", description: "Fraunhofer IAO training on AI agents and AI in retail.", url: "https://www.digital.iao.fraunhofer.de/de/leistungen/KI/Schulungsangebote_KI.html", contact: "Dr.-Ing. Maximilien Kintz +49 711 970-2182", audiences: ["unternehmen", "fachkraefte"], level: 2, cost: "teils", format: "praesenz", region: "stuttgart", topics: ["ki-anwendung", "karriere"], tags: ["AI agents", "AI4Retail"], issues: ["Venue is in Stuttgart (Nobelstr. 12)"] },
  { id: "fh-future-skills", provider: "fraunhofer", title: "Future skills", description: "Research, events and training on future skills in the world of work.", url: "https://www.hnfiz.fraunhofer.de/de/leistungen/fiz-future-skills.html", contact: "Bernd Dworschak (IAO) +49 711 970-2042", audiences: ["unternehmen", "fachkraefte"], level: 2, cost: "teils", format: "praesenz", topics: ["karriere", "transformation"], tags: [] },
  { id: "fh-robotik", provider: "fraunhofer", title: "AI-based robotics", description: "Research, events and training on AI-based robotics.", url: "https://www.hnfiz.fraunhofer.de/de/leistungen/fiz-ki-basierte-robotik.html", audiences: ["unternehmen", "fachkraefte"], level: 2, cost: "teils", format: "praesenz", topics: ["robotik", "ki-anwendung"], tags: [] },
  { id: "fh-quanten", provider: "fraunhofer", title: "Applied quantum AI", description: "Research, events and training on quantum computing and AI.", url: "https://www.hnfiz.fraunhofer.de/de/leistungen/fiz-angewandte-quanten-ki.html", contact: "Dr. Christian Tutschku +49 711 970-5115", audiences: ["unternehmen", "forschende"], level: 3, cost: "teils", format: "praesenz", topics: ["quanten"], tags: ["Quantum computing"] },
  { id: "fh-cyber", provider: "fraunhofer", title: "Cybersecurity", description: "Research, events and training on cybersecurity.", url: "https://www.hnfiz.fraunhofer.de/de/leistungen/fiz-innovationszentrum-cybersicherheit.html", contact: "Roy Razon (SIT) +49 6151 869150", audiences: ["unternehmen"], level: 2, cost: "teils", format: "praesenz", topics: ["cybersicherheit"], tags: [] },
  { id: "fh-kira", provider: "fraunhofer", title: "KIRA – AI needs vs. skills in your company", description: "Assessment tool: what AI does your company need, and which skills are missing?", url: "https://www.kodis.iao.fraunhofer.de/de/projekte/KIRA.html", audiences: ["unternehmen", "arbeitnehmer"], level: 2, cost: "kostenpflichtig", format: "praesenz", topics: ["ki-anwendung", "transformation"], tags: ["KIRA"] },
  // AI TRAQC
  { id: "aitraqc", provider: "aitraqc", title: "“Smart lunch break”, training & AI advice for SMEs", description: "Hands-on platform for AI research and innovation across the whole region.", audiences: ["unternehmen", "arbeitnehmer", "oeffentlichkeit"], level: 2, cost: "kostenlos", format: "praesenz", topics: ["ki-anwendung", "transformation"], tags: ["Smart lunch break", "Schlaue Mittagspause", "SME advice"] },
  // KITO
  { id: "kito", provider: "kito", title: "AI advice, networking & funding", description: "AI transfer for SMEs and start-ups in the region.", audiences: ["unternehmen", "gruender"], level: 2, cost: "teils", format: "praesenz", topics: ["ki-anwendung", "foerderung"], tags: ["Co-creation"] },
  // KI-Navigator
  { id: "kinavigator", provider: "kinavigator", title: "AI Navigator for the automotive sector", description: "Network and co-creation in the Transformative project for the transformation of the automotive industry.", audiences: ["unternehmen", "fachkraefte"], level: 2, cost: "teils", format: "praesenz", topics: ["transformation", "ki-anwendung"], tags: ["Automotive", "Suppliers", "Co-creation"] },
  // Employment agency
  { id: "ba-seminare", provider: "arbeitsagentur", title: "Seminars & further training from the employment agency", description: "Events platform with courses and further training for employees.", audiences: ["arbeitnehmer"], level: 1, cost: "kostenlos", format: "online", topics: ["karriere", "foerderung", "transformation"], tags: ["Further training", "Courses"] },
  // 42
  { id: "42", provider: "42hn", title: "Coding education (peer-to-peer)", description: "Free, project-based programming education – no prior knowledge needed.", audiences: ["oeffentlichkeit", "arbeitnehmer"], level: 0, cost: "kostenlos", format: "praesenz", topics: ["programmierung", "karriere"], tags: ["Coding"] },
  // StartupCity
  { id: "startupcity", provider: "startupcity", title: "Start-up advice & network", description: "Contacts, advice, events and online courses on starting a business.", audiences: ["gruender"], level: 2, cost: "kostenlos", format: "praesenz", topics: ["gruendung"], tags: ["Advice", "Events", "Online courses"] },
  // WoMent
  { id: "woment", provider: "woment", title: "Cross-mentoring & career advice for women", description: "Cross-mentoring, career advice and FutureFemHub.", audiences: ["frauen"], level: 2, cost: "kostenlos", format: "praesenz", topics: ["karriere"], tags: ["Mentoring", "FutureFemHub"] },
  // Hohenlohe
  { id: "hoh-kinder", provider: "hohenlohe", title: "STEM courses for nurseries, schools and children", description: "STEM activities with nurseries, schools and companies in the region.", audiences: ["kinder", "jugendliche"], level: 0, cost: "kostenlos", format: "praesenz", topics: ["mint"], tags: ["Nursery", "School"] },
  { id: "hoh-ausbildung", provider: "hohenlohe", title: "Full-time education (technical high school, MINTec vocational school)", description: "Technical high school, technology & management, technical upper school, MINTec vocational school.", audiences: ["jugendliche", "arbeitnehmer"], level: 1, cost: "kostenlos", format: "praesenz", topics: ["mint", "karriere"], tags: ["Vocational training"] },
  { id: "hoh-weiterbildung", provider: "hohenlohe", title: "Part-time further training for skilled workers", description: "Machine and plant operators, industrial electricians – alongside your job.", audiences: ["arbeitnehmer", "fachkraefte"], level: 2, cost: "kostenlos", format: "praesenz", topics: ["karriere", "transformation"], tags: ["Industry"] },
  { id: "hoh-gruendung", provider: "hohenlohe", title: "Start-ups & innovation (hfcon, makerspace)", description: "Support for founders and entrepreneurs, including a makerspace.", audiences: ["gruender", "unternehmen"], level: 2, cost: "teils", format: "praesenz", topics: ["gruendung"], tags: ["Makerspace"] },
];

export const providerById = Object.fromEntries(providers.map((p) => [p.id, p]));
