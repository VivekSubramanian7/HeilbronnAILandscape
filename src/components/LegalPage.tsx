import Link from "next/link";

// Draft legal pages. Text in [brackets] must be filled in by the operator and checked by a lawyer before going public.
export default function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-semibold [&_p]:mt-2 [&_p]:max-w-[70ch] [&_ul]:mt-2 [&_ul]:list-disc [&_ul]:pl-5">
      <Link href="/" className="text-sm underline underline-offset-4 hover:text-primary">← Lernkompass / Learning Compass</Link>
      <h1 className="mt-6 text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="rounded-lg border border-warn/50 px-4 py-3 text-sm text-warn">
        Entwurf – Angaben in [eckigen Klammern] fehlen noch; vor der Veröffentlichung rechtlich prüfen lassen.
      </p>
      {children}
    </main>
  );
}
