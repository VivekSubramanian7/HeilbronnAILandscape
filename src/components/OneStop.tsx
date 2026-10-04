"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ExternalLink, Info, List, Map as MapIcon, RotateCcw, Search, Sparkles, TriangleAlert } from "lucide-react";
import { offers, providers, type Audience, type Format, type Region, type Topic } from "@/data/catalog";
import { emptyFilters, search, type Filters, type Hit } from "@/lib/search";
import { dict, type Dict, type Lang } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import events from "@/data/events.json";
import { cn } from "@/lib/utils";

const MapView = dynamic(() => import("./MapView"), { ssr: false, loading: () => <Skeleton className="h-[460px] rounded-xl" /> });

const ANY = "any";

// The classic form holds one value per field; "any" means no filter.
type Form = { keyword: string; audience: string; topic: string; level: string; format: string; region: string; cost: string };
const emptyForm: Form = { keyword: "", audience: ANY, topic: ANY, level: ANY, format: ANY, region: ANY, cost: ANY };

function formToFilters(f: Form): Filters {
  return {
    ...emptyFilters(),
    keywords: f.keyword.trim() ? f.keyword.trim().split(/\s+/) : [],
    audiences: f.audience === ANY ? [] : [f.audience as Audience],
    topics: f.topic === ANY ? [] : [f.topic as Topic],
    maxLevel: f.level === ANY ? null : Number(f.level),
    format: f.format === ANY ? null : (f.format as Format),
    region: f.region === ANY ? null : (f.region as Region),
    cost: f.cost === ANY ? null : "kostenlos",
  };
}

function filtersToForm(f: Filters): Form {
  return {
    keyword: "",
    audience: f.audiences[0] ?? ANY,
    topic: f.topics[0] ?? ANY,
    level: f.maxLevel === null ? ANY : String(f.maxLevel),
    format: f.format ?? ANY,
    region: f.region ?? ANY,
    cost: f.cost ? "kostenlos" : ANY,
  };
}

// What the AI understood, as plain labels (shown above the results).
function describe(f: Filters, t: Dict): string[] {
  return [
    ...f.audiences.map((a) => t.AUDIENCES[a]),
    ...f.topics.map((x) => t.TOPICS[x]),
    ...(f.maxLevel !== null ? [t.upTo(t.LEVELS[f.maxLevel])] : []),
    ...(f.format ? [t.FORMATS[f.format]] : []),
    ...(f.region ? [t.REGIONS[f.region]] : []),
    ...(f.cost ? [t.free] : []),
    ...f.keywords.map((k) => `“${k}”`),
  ];
}

type Result = { hits: Hit[]; via: "filters" | "ai"; filters?: Filters; aiMode?: "ai" | "local" };

export default function OneStop() {
  const [lang, setLang] = useState<Lang>("de");
  const [form, setForm] = useState<Form>(emptyForm);
  const [prompt, setPrompt] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [view, setView] = useState<"list" | "map">("list");
  const resultsRef = useRef<HTMLElement>(null);
  const aiAbort = useRef<AbortController | null>(null);
  const t = dict(lang);

  // Remember the visitor's language (per browser only); German is the default.
  useEffect(() => {
    try { if (localStorage.getItem("lang") === "en") setLang("en"); } catch {}
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    try { localStorage.setItem("lang", lang); } catch {}
  }, [lang]);

  const set = (k: keyof Form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));
  // Typing a new keyword after an AI search starts fresh instead of keeping the AI's filters.
  const setKeyword = (v: string) => setForm((f) => (result?.via === "ai" ? { ...emptyForm, keyword: v } : { ...f, keyword: v }));

  function show(r: Result) {
    setResult(r);
    setView("list");
    requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  function searchFilters() {
    show({ hits: search(formToFilters(form)), via: "filters" });
  }

  async function searchAI() {
    if (!prompt.trim()) return;
    aiAbort.current?.abort();
    const ctrl = (aiAbort.current = new AbortController());
    setAiLoading(true);
    setAiError(false);
    try {
      const res = await fetch("/api/interpret", { method: "POST", body: JSON.stringify({ query: prompt }), signal: ctrl.signal });
      if (!res.ok) { setAiError(true); return; }
      const data = await res.json();
      let filters: Filters = { ...emptyFilters(), ...data.filters };
      let hits = search(filters);
      // AI keywords are guesses; if they rule everything out, fall back to the other filters.
      if (!hits.length && filters.keywords.length) hits = search((filters = { ...filters, keywords: [] }));
      setForm(filtersToForm(filters)); // so the user can adjust and re-run a classic search
      show({ hits, via: "ai", filters, aiMode: data.mode });
    } catch (e) {
      if (!ctrl.signal.aborted) throw e;
    } finally {
      if (aiAbort.current === ctrl) setAiLoading(false);
    }
  }

  function reset() {
    aiAbort.current?.abort();
    setAiLoading(false);
    setAiError(false);
    setAiOpen(false);
    setForm(emptyForm);
    setPrompt("");
    setResult(null);
  }

  const providerCount = result ? new Set(result.hits.map((h) => h.provider.id)).size : 0;
  const understood = result?.filters ? describe(result.filters, t) : [];

  return (
    <>
      <header className="border-b">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-3 px-4 sm:px-6">
          <p className="flex items-baseline gap-2">
            <span className="font-semibold">{t.brand}</span>
            <span className="text-sm text-muted-foreground">Heilbronn-Franken</span>
          </p>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground">Pilot</span>
            <Button variant="outline" className="press h-9 px-3" lang={lang === "de" ? "en" : "de"} aria-label={t.switchLabel}
              onClick={() => setLang(lang === "de" ? "en" : "de")}>
              {t.switchTo}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pb-16 sm:px-6">
        <section className="pt-10 pb-6 sm:pt-14">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t.title}</h1>
          <p className="mt-2 text-lg text-muted-foreground">{t.intro(offers.length, providers.length)}</p>
          {lang === "de" && <p className="mt-1 text-sm text-muted-foreground">{t.contentNote}</p>}
        </section>

        {/* Classic search */}
        <form onSubmit={(e) => { e.preventDefault(); searchFilters(); }} className="space-y-5" aria-label={t.searchFilters}>
          <div>
            <Label htmlFor="keyword" className="mb-1.5 text-base">{t.keyword}</Label>
            <Input id="keyword" value={form.keyword} onChange={(e) => setKeyword(e.target.value)}
              placeholder={t.keywordHint} className="h-11 text-base" />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field id="audience" label={t.audience} any={t.any} value={form.audience} onChange={set("audience")}
              options={Object.entries(t.AUDIENCES)} />
            <Field id="topic" label={t.topic} any={t.any} value={form.topic} onChange={set("topic")} options={Object.entries(t.TOPICS)} />
            <Field id="level" label={t.level} any={t.any} value={form.level} onChange={set("level")}
              options={t.LEVELS.map((l, i) => [String(i), i === 0 ? l : t.upTo(l)])} />
            <Field id="format" label={t.format} any={t.any} value={form.format} onChange={set("format")} options={Object.entries(t.FORMATS)} />
            <Field id="region" label={t.region} any={t.any} value={form.region} onChange={set("region")}
              options={(["heilbronn", "hohenlohe", "stuttgart"] as const).map((r) => [r, t.andOnline(t.REGIONS[r])])} />
            <Field id="cost" label={t.cost} any={t.any} value={form.cost} onChange={set("cost")} options={[["kostenlos", t.freeOption]]} />
          </div>

          <div className="flex flex-wrap gap-2">
            <Button type="submit" className="press h-11 gap-2 px-6 text-base">
              <Search className="size-4" aria-hidden /> {t.search}
            </Button>
            <Button type="button" variant="outline" className="press h-11 gap-2 px-4 text-base" onClick={reset}>
              <RotateCcw className="size-4" aria-hidden /> {t.reset}
            </Button>
            <Button type="button" variant="outline" onClick={() => setAiOpen(!aiOpen)} aria-expanded={aiOpen} aria-controls="ai-panel"
              className={cn("press h-11 w-full gap-2 rounded-full border-highlight/60 sm:ml-auto sm:w-auto px-5 text-base hover:bg-highlight/10", aiOpen && "bg-highlight/15")}>
              <Sparkles className="size-4 text-highlight" aria-hidden /> {aiOpen ? t.aiClose : t.aiOpen}
            </Button>
          </div>
        </form>

        {/* AI search: hidden until asked for, only runs on its own button */}
        {aiOpen && (
          <section id="ai-panel" aria-labelledby="ai-title" className="mt-5 rounded-xl border border-highlight/40 bg-highlight/5 p-4 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-2 sm:p-5">
            <h2 id="ai-title" className="flex items-center gap-2 font-semibold"><Sparkles className="size-4 text-highlight" aria-hidden /> {t.aiTitle}</h2>
            <p className="mt-0.5 text-muted-foreground">{t.aiIntro}</p>
            {/* EU AI Act Art. 50: tell people they are dealing with AI. */}
            <p className="mt-2 flex gap-1.5 text-sm text-muted-foreground">
              <Info className="mt-0.5 size-4 shrink-0" aria-hidden /> <span>{t.aiNotice}</span>
            </p>
            <AISearch t={t} prompt={prompt} setPrompt={setPrompt} onSubmit={searchAI} loading={aiLoading} />
            {aiError && <p role="alert" className="mt-3 text-sm text-warn">{t.aiBusy}</p>}
          </section>
        )}


        {/* Results */}
        {(result || aiLoading) && (
          <section ref={resultsRef} aria-labelledby="results" aria-live="polite" className="mt-12 scroll-mt-4">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b pb-4">
              <div>
                <h2 id="results" className="text-xl font-semibold">
                  {aiLoading ? t.searching : t.offers(result!.hits.length)}
                  {!aiLoading && <span className="font-normal text-muted-foreground"> · {t.providers(providerCount)}</span>}
                </h2>
                {result?.via === "ai" && !aiLoading && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    {result.aiMode === "ai" ? t.aiUnderstood : t.localUnderstood}:{" "}
                    <span className="text-foreground">{understood.length ? understood.join(" · ") : t.noFilters}</span>
                  </p>
                )}
              </div>
              {result && result.hits.length > 0 && !aiLoading && (
                <Button variant="outline" className="press h-11 gap-2 px-4 text-base" onClick={() => setView(view === "list" ? "map" : "list")}>
                  {view === "list" ? <><MapIcon className="size-4" aria-hidden /> {t.mapView}</> : <><List className="size-4" aria-hidden /> {t.listView}</>}
                </Button>
              )}
            </div>

            {aiLoading ? (
              <div className="divide-y">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="space-y-2 py-6"><Skeleton className="h-4 w-40" /><Skeleton className="h-6 w-3/4" /><Skeleton className="h-4 w-full" /></div>
                ))}
              </div>
            ) : result!.hits.length === 0 ? (
              <div className="py-14 text-center">
                <p className="text-lg font-medium">{t.noneTitle}</p>
                <p className="mt-1 text-muted-foreground">{t.noneHint}</p>
              </div>
            ) : view === "map" ? (
              <div className="pt-6"><MapView hits={result!.hits} unmappedLabel={t.unmapped} /></div>
            ) : (
              <ul className="divide-y">
                {result!.hits.map((h, i) => (
                  <OfferRow key={h.offer.id} t={t} hit={h} showEvents={result!.hits.findIndex((x) => x.provider.id === h.provider.id) === i} />
                ))}
              </ul>
            )}
          </section>
        )}
      </main>

      <footer className="border-t">
        <nav className="mx-auto flex max-w-3xl gap-6 px-4 py-6 text-sm sm:px-6" aria-label={t.imprint}>
          <Link href="/impressum" className="underline underline-offset-4 hover:text-primary">{t.imprint}</Link>
          <Link href="/datenschutz" className="underline underline-offset-4 hover:text-primary">{t.privacy}</Link>
        </nav>
      </footer>
    </>
  );
}

// ---------------------------------------------------------------------------

function Field({ id, label, any, value, onChange, options }: {
  id: string; label: string; any: string; value: string; onChange: (v: string) => void; options: (readonly [string, string])[];
}) {
  return (
    <div>
      <Label htmlFor={id} className="mb-1.5 text-base">{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} className={cn("h-11 w-full text-base data-[size=default]:h-11", value !== ANY && "border-primary")}><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value={ANY}>{any}</SelectItem>
          {options.map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );
}

function AISearch({ t, prompt, setPrompt, onSubmit, loading }: { t: Dict; prompt: string; setPrompt: (s: string) => void; onSubmit: () => void; loading: boolean }) {
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit(); }} className="mt-4" aria-label={t.aiSearch}>
      <Label htmlFor="prompt" className="sr-only">{t.aiTitle}</Label>
      <textarea id="prompt" autoFocus value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={3}
        placeholder={t.aiHint}
        className="block w-full resize-none rounded-lg border border-input bg-background px-3 py-2.5 text-base outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-ring/20" />
      <div className="mt-3">
        <Button type="submit" disabled={loading || !prompt.trim()} className="press h-11 gap-2 bg-highlight px-5 text-base text-highlight-foreground hover:bg-highlight/90">
          <Sparkles className="size-4" aria-hidden /> {loading ? t.searching : t.aiSearch}
        </Button>
      </div>
    </form>
  );
}

// Makes emails, phone numbers and URLs in a free-text contact tappable (the last step of the journey).
function Contact({ text, pageLabel }: { text: string; pageLabel: string }) {
  const link = "underline underline-offset-4 hover:text-foreground";
  return text.split(/(\S+@\S+\.\w+|https?:\/\/\S+|\+[\d ()-]{6,}\d)/).map((part, i) =>
    i % 2 === 0 ? part
      : part.includes("@") ? <a key={i} href={`mailto:${part}`} className={link}>{part}</a>
      : part.startsWith("http") ? <a key={i} href={part} target="_blank" rel="noopener noreferrer" className={link}>{pageLabel}</a>
      : <a key={i} href={`tel:${part.replace(/[^\d+]/g, "")}`} className={link}>{part}</a>,
  );
}

// Dates scraped from the provider's own events page (npm run events), shown once per provider.
function UpcomingEvents({ t, providerId }: { t: Dict; providerId: string }) {
  const src = (events as Record<string, { source: string; checked: string; events: { title: string; date: string; time: string | null; url: string }[] }>)[providerId];
  const today = new Date().toISOString().slice(0, 10);
  const next = src?.events.filter((e) => e.date >= today) ?? [];
  if (!next.length) return null;
  const day = (d: string) => new Date(d + "T12:00:00").toLocaleDateString(t.locale, { weekday: "short", day: "numeric", month: "short" });
  return (
    <div className="mt-4 rounded-lg bg-secondary/50 px-4 py-3">
      <p className="text-sm font-medium">{t.upcoming}</p>
      <ul className="mt-1.5 space-y-1">
        {next.slice(0, 3).map((e) => (
          <li key={e.date + e.title} className="text-sm">
            <span className="inline-block min-w-24 text-muted-foreground tabular-nums">{day(e.date)}{e.time ? `, ${e.time}` : ""}</span>{" "}
            <a href={e.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-primary">{e.title}</a>
          </li>
        ))}
      </ul>
      <p className="mt-1.5 text-xs text-muted-foreground">
        {next.length > 3 && <><a href={src.source} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{t.moreDates(next.length - 3)}</a> · </>}
        {t.checked(day(src.checked))}
      </p>
    </div>
  );
}

function OfferRow({ t, hit, showEvents }: { t: Dict; hit: Hit; showEvents: boolean }) {
  const { offer: o, provider: p } = hit;
  const issues = [...(o.issues ?? []), ...p.issues];
  const region = o.format === "online" ? "online" : (o.region ?? p.region);
  const meta = [t.COSTS[o.cost], t.LEVELS[o.level], o.format === "online" ? t.online : t.inPerson(t.REGIONS[region]), o.prerequisite && t.requires(o.prerequisite)].filter(Boolean);
  const contact = o.contact ?? p.contact;

  return (
    <li className="py-6">
      <p className="text-sm text-muted-foreground">{p.name}</p>
      <h3 className="mt-0.5 text-lg leading-snug font-semibold" lang="en">{o.title}</h3>
      <p className="mt-1 max-w-[65ch]" lang="en">{o.description}</p>
      <p className="mt-2 text-sm text-muted-foreground">
        <span className={cn(o.cost === "kostenlos" && "font-medium text-primary")}>{meta[0]}</span>
        {meta.slice(1).map((m) => <span key={m as string}> · {m}</span>)}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button asChild variant="outline" className="press h-11 gap-2 px-4 text-base">
          <a href={o.url ?? p.url} target="_blank" rel="noopener noreferrer">
            {t.viewOffer} <ExternalLink className="size-4" aria-hidden /><span className="sr-only">{t.newWindow}</span>
          </a>
        </Button>
        <span className="text-sm text-muted-foreground">
          {contact ? <Contact text={contact} pageLabel={t.contactPage} /> : t.viaWebsite}{p.address ? ` · ${p.address}` : ""}
        </span>
      </div>
      {showEvents && <UpcomingEvents t={t} providerId={p.id} />}
      {issues.length > 0 && (
        <p className="mt-2 flex gap-1.5 text-sm text-warn">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>{t.toCheck}: <span lang="en">{issues.join("; ")}</span></span>
        </p>
      )}
    </li>
  );
}
