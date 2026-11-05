// HTML codes used on the providers' pages. Number codes need no list, they are decoded directly.
const ENTITIES: Record<string, string> = {
  nbsp: " ", amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", shy: "",
  auml: "ä", ouml: "ö", uuml: "ü", Auml: "Ä", Ouml: "Ö", Uuml: "Ü", szlig: "ß", eacute: "é",
  ndash: "–", mdash: "—", hellip: "…", bdquo: "„", ldquo: "“", rdquo: "”", sbquo: "‚", lsquo: "‘", rsquo: "’",
  times: "×", reg: "®", copy: "©", euro: "€",
};

// One pass, so "&amp;uuml;" stays the text "&uuml;". Unknown codes are left as they are.
const decode = (s: string) => s.replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (code, dec, hex, name) =>
  dec || hex ? String.fromCodePoint(dec ? +dec : parseInt(hex, 16)) : ENTITIES[name] ?? code);

// Page text with links kept inline, so the model can cite them.
// Soft hyphens are invisible and must go: "Bera­tung" would otherwise not match the title "Beratung".
export function pageText(html: string, base: string) {
  const links = new Set<string>();
  const markupFree = html
    .replace(/<(script|style|noscript|svg|head)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<a\b[^>]*href="([^"#][^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, (_, href, inner) => {
      try { const u = new URL(href.replace(/&amp;/g, "&"), base).href; links.add(u); return ` ${inner} (link: ${u}) `; } catch { return inner; }
    })
    .replace(/<[^>]+>/g, " ");
  const text = decode(markupFree).replace(/­/g, "").replace(/\s+/g, " ");
  return { text, links };
}
