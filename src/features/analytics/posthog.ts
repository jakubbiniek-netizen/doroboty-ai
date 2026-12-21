import posthog from "posthog-js";
import { sanitizeEvent } from "./privacy";

/** Starts PostHog only when both variables were set at build time; otherwise nothing is sent. */
export function startAnalytics() {
  const token = import.meta.env.VITE_PUBLIC_POSTHOG_TOKEN;
  const host = import.meta.env.VITE_PUBLIC_POSTHOG_HOST;
  if (!token || !host) return;
  posthog.init(token, {
    api_host: host,
    // Nothing is kept in cookies or browser storage; each page load counts as a new anonymous visitor.
    persistence: "memory",
    autocapture: true,
    rageclick: false,
    // Sent from the Shell instead: PostHog's own tracking would also count every filter change.
    capture_pageview: false,
    // The hash holds the route (HashRouter); sanitizeEvent removes its private parts.
    disable_capture_url_hashes: false,
    disable_session_recording: true,
    // No remote config, flags or extra scripts, so project settings cannot switch on other collection.
    advanced_disable_flags: true,
    disable_external_dependency_loading: true,
    before_send: sanitizeEvent,
  });
}

let lastPath: string | undefined;

/** Called on each route change. A redirect changes the route twice but ends on one address. */
export function capturePageview() {
  if (!posthog.__loaded) return;
  const path = window.location.hash.replace(/^#/, "").replace(/[?#].*$/, "") || "/";
  if (path === lastPath) return;
  lastPath = path;
  posthog.capture("$pageview");
}
