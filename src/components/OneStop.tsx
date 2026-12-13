"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import posthog from "posthog-js";
import { ExternalLink, Info, List, Map as MapIcon, Moon, RotateCcw, Search, Sparkles, Sun, TriangleAlert } from "lucide-react";
import { search, type Filters, type Hit } from "@/lib/search";
import { ANY, emptyForm, filtersToForm, formToFilters, searchInterpreted, type Form } from "@/lib/form";
import { dict, type Dict, type Lang } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import events from "@/data/events.json";
import { cn } from "@/lib/utils";

const MapView = dynamic(() => import("./MapView"), { ssr: false, loading: () => <Skeleton className="h-[460px] rounded-xl" /> });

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

  // The theme lives on <html data-theme> (set before paint in layout.tsx); the button's icon and label follow it via dark: classes.
  function toggleTheme() {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch {}
    posthog.capture("theme_toggled", { theme: next });
  }

  // Footer opt-out from recording (read by instrumentation-client.ts on the next visit).
  const recordingOff = useSyncExternalStore(noop, () => readOptOut(), () => false);
  const [, rerender] = useState(0);
  function stopRecording() {
    posthog.capture("recording_opted_out");
    posthog.opt_out_capturing();
    posthog.stopSessionRecording();
    try { localStorage.setItem("noRecording", "1"); } catch {}
    rerender((n) => n + 1);
  }

  const set = (k: keyof Form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  function show(r: Result) {
    if (!r.hits.length) posthog.capture("no_results", { via: r.via });
    setResult(r);
    setView("list");
    requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  function searchFilters() {
    const hits = search(formToFilters(form));
    posthog.capture("search_submitted", { ...form, result_count: hits.length });
    show({ hits, via: "filters" });
  }

  async function searchAI() {
    if (!prompt.trim()) return;
    aiAbort.current?.abort();
    const ctrl = (aiAbort.current = new AbortController());
    setAiLoading(true);
    setAiError(false);
    const started = performance.now();
    try {
      const res = await fetch("/api/interpret", { method: "POST", body: JSON.stringify({ query: prompt }), signal: ctrl.signal });
      if (!res.ok) { setAiError(true); posthog.capture("ai_search_failed", { status: res.status }); return; }
      const data = await res.json();
      const { filters, hits } = searchInterpreted(data.filters);
      // Only the understood filters are sent – never the typed text. Keywords are words copied from that text
      // (they can be a name or a health detail), so only their number goes out.
      const { keywords, ...understood } = filters;
      posthog.capture("ai_search_completed", {
        mode: data.mode, ...understood, keyword_count: keywords.length,
        keywords_dropped: keywords.length < (data.filters.keywords?.length ?? 0),
        result_count: hits.length, duration_ms: Math.round(performance.now() - started),
      });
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
      <div className="h-1 bg-brand-gradient" aria-hidden />
      <header className="border-b">
        <div className="mx-auto flex min-h-14 max-w-3xl py-2 items-center justify-between gap-3 px-4 sm:px-6">
          <p className="leading-tight font-bold">{t.brand}</p>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground">Pilot</span>
            <Button variant="outline" className="press size-9 p-0" onClick={toggleTheme}>
              <Moon className="size-4 dark:hidden" aria-hidden /><Sun className="hidden size-4 dark:block" aria-hidden />
              <span className="sr-only dark:hidden">{t.toDark}</span><span className="hidden dark:sr-only dark:block">{t.toLight}</span>
            </Button>
            <Button variant="outline" className="press h-9 px-3" lang={lang === "de" ? "en" : "de"} aria-label={t.switchLabel}
              onClick={() => { posthog.capture("language_switched", { to: lang === "de" ? "en" : "de" }); setLang(lang === "de" ? "en" : "de"); }}>
              {t.switchTo}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pb-16 sm:px-6">
        <section className="pt-8 pb-6 sm:pt-10">
          <div className="rounded-2xl bg-hero-gradient px-6 py-7 text-white sm:px-8 sm:py-9">
            <p className="text-xs font-semibold tracking-[0.2em] uppercase">{t.eyebrow}</p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">{t.title}</h1>
            <p className="mt-3 text-lg font-bold">{t.pillars}</p>
            <p className="mt-2 text-lg">{t.intro}</p>
          </div>
          {lang === "de" && <p className="mt-3 text-sm text-muted-foreground">{t.contentNote}</p>}
          {/* Uli's Angebotsfinder is a static page (public/finder), so a plain link, not next/link */}
          <a href="/finder" className="mt-3 inline-block py-2.5 font-semibold text-primary underline underline-offset-4 hover:no-underline"
            onClick={() => posthog.capture("finder_opened")}>
            {t.finder} <span aria-hidden>→</span>
          </a>
        </section>

        {/* Classic search */}
        <form onSubmit={(e) => { e.preventDefault(); searchFilters(); }} className="space-y-5" aria-label={t.searchFilters}>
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
                <Button variant="outline" className="press h-11 gap-2 px-4 text-base" onClick={() => { posthog.capture("view_toggled", { view: view === "list" ? "map" : "list" }); setView(view === "list" ? "map" : "list"); }}>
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
              <ul className="mt-6 space-y-4">
                {result!.hits.map((h, i) => (
                  <OfferRow key={h.offer.id} t={t} hit={h} index={i} via={result!.via} />
                ))}
              </ul>
            )}
          </section>
        )}
      </main>

      <footer className="border-t">
        <nav className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-6 text-sm sm:px-6" aria-label={t.imprint}>
          <Link href="/impressum" className="underline underline-offset-4 hover:text-primary">{t.imprint}</Link>
          <Link href="/datenschutz" className="underline underline-offset-4 hover:text-primary">{t.privacy}</Link>
          {recordingOff ? <span className="text-muted-foreground">{t.recordingOff}</span>
            : <button type="button" onClick={stopRecording} className="underline underline-offset-4 hover:text-primary">{t.stopRecording}</button>}
          <Link href="/quellen" className="group -my-3 ml-auto inline-flex min-h-11 items-center">
            <span className="rounded-md border px-2.5 py-1 text-xs font-medium group-hover:text-primary">{t.sources}</span>
          </Link>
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


// Dates scraped from the offer's own pages (npm run events).
// Listicle: calendar tile in the card's stream colour, then title and time · place. First 3 shown, more fold out in place.
type ScrapedEvent = { title: string; date: string; time: string | null; location: string | null; url: string };
const SHOWN = 3, MAX_INLINE = 10;

function UpcomingEvents({ t, offerId, color }: { t: Dict; offerId: string; color: string }) {
  const src = (events as Record<string, { source: string; checked: string; events: ScrapedEvent[] }>)[offerId];
  const today = new Date().toISOString().slice(0, 10);
  const next = src?.events.filter((e) => e.date >= today) ?? [];
  if (!next.length) return null;
  const fmt = (d: string, o: Intl.DateTimeFormatOptions) => new Date(d + "T12:00:00").toLocaleDateString(t.locale, o);

  const row = (e: ScrapedEvent) => (
    <li key={e.date + e.title} className="flex gap-3 py-3">
      <time dateTime={e.date} className="flex w-14 shrink-0 flex-col items-center self-start rounded-lg py-1.5 leading-tight text-white" style={{ backgroundColor: color }}>
        <span className="text-[0.7rem] font-semibold uppercase">{fmt(e.date, { weekday: "short" })}</span>
        <span className="text-xl font-extrabold tabular-nums">{fmt(e.date, { day: "numeric" })}</span>
        <span className="text-[0.7rem] font-semibold uppercase">{fmt(e.date, { month: "short" })}</span>
      </time>
      <div className="min-w-0 self-center">
        <a href={e.url} target="_blank" rel="noopener noreferrer" onClick={() => posthog.capture("event_date_clicked", { offer_id: offerId, date: e.date })} className="font-semibold leading-snug underline-offset-4 hover:text-primary hover:underline">
          {e.title}<span className="sr-only"> {t.newWindow}</span>
        </a>
        {(e.time || e.location) && (
          <p className="mt-0.5 text-sm text-muted-foreground">{[e.time, e.location].filter(Boolean).join(" · ")}</p>
        )}
      </div>
    </li>
  );

  return (
    <div className="mt-5 rounded-xl bg-secondary/50 px-4 pt-3 pb-2">
      <h4 className="text-sm font-bold">{t.upcoming}</h4>
      <ul className="divide-y">{next.slice(0, SHOWN).map(row)}</ul>
      {next.length > SHOWN && (
        <details className="group" onToggle={(ev) => ev.currentTarget.open && posthog.capture("more_dates_opened", { offer_id: offerId })}>
          <summary className="flex min-h-11 cursor-pointer list-none items-center border-t text-sm font-semibold text-primary [&::-webkit-details-marker]:hidden">
            <span className="group-open:hidden">{t.moreDates(next.length - SHOWN)}</span>
            <span className="hidden group-open:inline">{t.fewerDates}</span>
          </summary>
          <ul className="divide-y border-t">{next.slice(SHOWN, MAX_INLINE).map(row)}</ul>
          {next.length > MAX_INLINE && (
            <a href={src.source} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center border-t text-sm font-semibold text-primary underline-offset-4 hover:underline">
              {t.allDates(next.length)} <ExternalLink className="ml-1.5 size-3.5" aria-hidden /><span className="sr-only">{t.newWindow}</span>
            </a>
          )}
        </details>
      )}
      <p className="border-t py-2 text-xs text-muted-foreground">{t.checked(fmt(src.checked, { weekday: "short", day: "numeric", month: "short" }))}</p>
    </div>
  );
}

// Card like the flyer's numbered sections: header bar takes the next step of the colour stream.
function OfferRow({ t, hit, index, via }: { t: Dict; hit: Hit; index: number; via: Result["via"] }) {
  const { offer: o, provider: p } = hit;
  const issues = [...(o.issues ?? []), ...p.issues];
  const region = o.format === "online" ? "online" : (o.region ?? p.region);
  const meta = [t.COSTS[o.cost], t.LEVELS[o.level], o.format === "online" ? t.online : t.inPerson(t.REGIONS[region]), o.prerequisite && t.requires(o.prerequisite)].filter(Boolean);
  const stream = `var(--stream-${(index % 7) + 1})`;

  return (
    <li className="overflow-hidden rounded-xl border bg-card">
      <div className="flex items-center gap-3 px-4 py-2.5 text-white sm:px-5" style={{ backgroundColor: stream }}>
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-white text-sm font-bold tabular-nums" style={{ color: stream }} aria-hidden>{index + 1}</span>
        <p className="text-sm font-semibold">{p.name}</p>
      </div>
      <div className="p-4 sm:p-5">
        <h3 className="text-lg leading-snug font-bold" lang="en">{o.title}</h3>
        <p className="mt-1 max-w-[65ch]" lang="en">{o.description}</p>
        <p className="mt-2 text-sm text-muted-foreground">
          <span className={cn(o.cost === "kostenlos" && "font-medium text-primary")}>{meta[0]}</span>
          {meta.slice(1).map((m) => <span key={m as string}> · {m}</span>)}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <Button asChild variant="outline" className="press h-11 gap-2 px-4 text-base">
            <a href={o.url ?? p.url} target="_blank" rel="noopener noreferrer"
              onClick={() => posthog.capture("offer_clicked", { offer_id: o.id, provider_id: p.id, rank: index + 1, via })}>
              {t.viewOffer} <ExternalLink className="size-4" aria-hidden /><span className="sr-only">{t.newWindow}</span>
            </a>
          </Button>
          {/* Email and phone hidden for now; the catalog still holds them (offer.contact / provider.contact). */}
          {p.address && <span className="text-sm text-muted-foreground">{p.address}</span>}
        </div>
        <UpcomingEvents t={t} offerId={o.id} color={stream} />
        {issues.length > 0 && (
          <p className="mt-2 flex gap-1.5 text-sm text-warn">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>{t.toCheck}: <span lang="en">{issues.join("; ")}</span></span>
          </p>
        )}
      </div>
    </li>
  );
}

const noop = () => () => {};
function readOptOut() {
  try { return localStorage.getItem("noRecording") === "1"; } catch { return false; }
}
