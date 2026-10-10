// PostHog: usage analytics and session recording. Runs before the app is interactive (Next.js instrumentation-client).
// Privacy choices (see Datenschutz page): nothing in cookies or localStorage, all typed input masked in recordings,
// the AI search text is never sent as an event, and visitors can opt out via the footer link.
import posthog from "posthog-js";

const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
let optedOut = false;
try { optedOut = localStorage.getItem("noRecording") === "1"; } catch {}

if (token && !optedOut) {
  posthog.init(token, {
    api_host: "/ingest", // proxied to PostHog US Cloud via next.config.ts rewrites
    ui_host: "https://us.posthog.com",
    defaults: "2026-08-30",
    persistence: "memory", // no cookies, no localStorage: a visit is one session
    session_recording: { maskAllInputs: true }, // typed text (incl. the AI search box) never appears in recordings
  });
}
