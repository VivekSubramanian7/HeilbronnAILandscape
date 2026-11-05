"use client";

import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { SourcesOverview } from "@/lib/sources-overview";

type Failure = "wrong-password" | "rate-limited" | "not-configured" | "failed";
const MESSAGES: Record<Failure, string> = {
  "wrong-password": "Das Passwort stimmt nicht.",
  "rate-limited": "Zu viele Versuche. Bitte versuchen Sie es in 10 Minuten noch einmal.",
  "not-configured": "Diese Seite ist hier noch nicht eingerichtet: SOURCES_PASSWORD fehlt auf dem Server.",
  failed: "Das hat nicht geklappt. Bitte versuchen Sie es noch einmal.",
};

// Password form, then the overview. The password is only held while typing and the overview only until the page is left.
export default function SourcesView() {
  const [password, setPassword] = useState("");
  const [providers, setProviders] = useState<SourcesOverview | null>(null);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [loading, setLoading] = useState(false);

  async function unlock(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setFailure(null);
    try {
      const res = await fetch("/api/sources", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (res.ok) {
        setProviders(data.providers);
        setPassword("");
      } else {
        setFailure(data.error in MESSAGES ? data.error : "failed");
      }
    } catch {
      setFailure("failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Link href="/" className="text-sm underline underline-offset-4 hover:text-primary">← Heilbronner Wissenskompass</Link>
      <h1 className="mt-6 text-3xl font-semibold tracking-tight">Quellen</h1>
      {providers ? <Overview providers={providers} /> : (
        <form onSubmit={unlock} className="mt-6 max-w-sm space-y-3">
          <p className="text-muted-foreground">Welche Webseiten und Tags der Kompass nutzt. Dieser Bereich ist mit einem Passwort geschützt.</p>
          <div className="space-y-1.5">
            <Label htmlFor="sources-password">Passwort</Label>
            <Input id="sources-password" type="password" autoComplete="current-password" required className="h-11"
              value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={failure === "wrong-password"} />
          </div>
          {failure && <p role="alert" className="text-sm text-warn">{MESSAGES[failure]}</p>}
          <Button type="submit" disabled={loading} className="press h-11 px-5 text-base">
            {loading ? "Wird geprüft …" : "Quellen anzeigen"}
          </Button>
        </form>
      )}
    </main>
  );
}

function Overview({ providers }: { providers: SourcesOverview }) {
  const offers = providers.flatMap((p) => p.offers);
  const read = offers.filter((o) => o.eventPages.length > 0);
  const pages = new Set(read.flatMap((o) => o.eventPages));
  return (
    <>
      <p className="mt-2 max-w-[65ch] text-muted-foreground">
        {offers.length} Angebote von {providers.length} Anbietern. Für {read.length} Angebote liest der Kompass {pages.size} Webseiten nach Terminen.
      </p>
      <ul className="mt-6 space-y-5">
        {providers.map((p, i) => (
          <li key={p.id} className="overflow-hidden rounded-xl border bg-card">
            <div className="px-4 py-2.5 text-white sm:px-5" style={{ backgroundColor: `var(--stream-${(i % 7) + 1})` }}>
              <h2 className="text-sm font-semibold">{p.name}</h2>
              <a href={p.url} target="_blank" rel="noopener noreferrer" className="text-sm break-all underline underline-offset-4">
                {p.url}<span className="sr-only"> (öffnet in neuem Fenster)</span>
              </a>
            </div>
            <ul className="divide-y">
              {p.offers.map((o) => <OfferRow key={o.id} offer={o} />)}
            </ul>
          </li>
        ))}
      </ul>
    </>
  );
}

function OfferRow({ offer: o }: { offer: SourcesOverview[number]["offers"][number] }) {
  const checked = o.checked && new Date(o.checked + "T12:00:00").toLocaleDateString("de-DE");
  return (
    <li className="p-4 sm:p-5">
      <h3 className="leading-snug font-bold" lang="en">{o.title}</h3>
      <dl className="mt-2 grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[8rem_1fr]">
        <Row label="Tags"><Chips items={o.tags} lang="en" /></Row>
        <Row label="Themen"><Chips items={o.topics} /></Row>
        <Row label="Zielgruppen"><Chips items={o.audiences} /></Row>
        <Row label="Link"><Source url={o.url} /></Row>
        <Row label="Terminseiten">
          {o.eventPages.length > 0 ? (
            <>
              <ul className="space-y-1">{o.eventPages.map((url) => <li key={url}><Source url={url} /></li>)}</ul>
              <p className="mt-1 text-muted-foreground">
                {checked && `Geprüft am ${checked} · `}{o.upcoming === 1 ? "1 kommender Termin" : `${o.upcoming} kommende Termine`}
              </p>
            </>
          ) : <span className="text-muted-foreground">Keine Terminseite hinterlegt</span>}
        </Row>
      </dl>
    </li>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0">{children}</dd>
    </>
  );
}

function Chips({ items, lang }: { items: string[]; lang?: string }) {
  if (!items.length) return <span className="text-muted-foreground">–</span>;
  return (
    <ul className="flex flex-wrap gap-1.5" lang={lang}>
      {items.map((x) => <li key={x} className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground">{x}</li>)}
    </ul>
  );
}

function Source({ url }: { url: string }) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="break-all underline underline-offset-4 hover:text-primary">
      {url}<span className="sr-only"> (öffnet in neuem Fenster)</span>
    </a>
  );
}
