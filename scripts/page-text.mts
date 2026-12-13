// Reads a web page the way a visitor sees it: in a real browser, so calendars that load with JavaScript
// show their dates. Menus, page headers and footers are dropped and links stay inline as "(link: …)",
// so the model can cite them. Hidden text never counts.
import { chromium, type Browser, type Page } from "playwright";

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36 AngebotsfinderBot/1.0";
let browser: Promise<Browser> | undefined;
export const closeBrowser = async () => { await (await browser)?.close(); browser = undefined; };

// Runs inside the page. Lists often fade cards in while scrolling (hidden until seen) or load more on the
// way down, so scroll to the end first and then show what is merely waiting for its animation.
async function visibleText() {
  for (let y = 0, i = 0; y < document.body.scrollHeight && i < 40; y += innerHeight, i++) {
    scrollTo(0, y);
    await new Promise((r) => setTimeout(r, 150));
  }
  const css = document.createElement("style");
  css.textContent = "*{animation:none!important;transition:none!important}[class*=animate],[class*=aos],[data-aos],[class*=wow],[class*=fade],[class*=reveal]{visibility:visible!important;opacity:1!important}";
  document.head.append(css);
  for (const el of document.querySelectorAll("script, noscript, template, iframe")) el.remove();
  for (const el of document.querySelectorAll("nav, header, footer, [role=navigation], [role=banner], [role=contentinfo]"))
    if (!el.parentElement?.closest("main, article, section, [role=main]")) el.remove();   // keep an event card's own header
  // Links become numbered markers, swapped for "(link: …)" after reading: innerText applies CSS such as
  // text-transform, which would otherwise turn a link into capitals.
  const links: string[] = [];
  for (const a of document.querySelectorAll<HTMLAnchorElement>("a[href]")) {
    const href = a.href.split("#")[0];
    if (/^https?:/.test(href) && href !== location.href.split("#")[0] && a.innerText.trim())
      a.append(` ⟦${links.push(href) - 1}⟧ `);
  }
  const text = document.body.innerText.replace(/\u00ad/g, "").replace(/⟦(\d+)⟧/g, (_, i) => `(link: ${links[+i]})`)
    .replace(/[ \t\u00a0]+/g, " ").replace(/ *\n[\s]*/g, "\n").trim();
  return { text, links };
}

// At most 4 pages at a time: kinder to the providers' sites and to the runner's memory.
let open = 0;
const waiting: (() => void)[] = [];
async function withPage<T>(run: (page: Page) => Promise<T>) {
  if (open >= 4) await new Promise<void>((r) => waiting.push(r));
  open++;
  try { return await openPage(run); } finally { open--; waiting.shift()?.(); }
}

async function openPage<T>(run: (page: Page) => Promise<T>) {
  const b = await (browser ??= chromium.launch());
  const ctx = await b.newContext({ userAgent: UA, locale: "de-DE", timezoneId: "Europe/Berlin" });
  try { return await run(await ctx.newPage()); } finally { await ctx.close(); }
}

// One retry after a pause: a provider's site often stumbles for a moment.
export async function readPage(url: string) {
  try { return await readOnce(url); } catch { await new Promise((r) => setTimeout(r, 5000)); return readOnce(url); }
}

function readOnce(url: string) {
  return withPage(async (page) => {
    const res = await page.goto(url, { waitUntil: "load", timeout: 45_000 });
    if (!res?.ok()) throw new Error(`HTTP ${res?.status() ?? "no answer"}`);
    await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => {});   // late calendars
    const { text, links } = await page.evaluate(visibleText);
    return { text, links: new Set(links) };
  });
}

// For tests: the same reading, of HTML given directly.
export const htmlText = (html: string) => withPage(async (page) => {
  await page.setContent(html);
  return (await page.evaluate(visibleText)).text.trim();
});
