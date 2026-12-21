import type { CaptureResult } from "posthog-js";
import { matchPath } from "react-router";

/** Screens without private data: clicks are collected and the full path is reported. */
const publicRoutes = [
  "/",
  "/oferty",
  "/oferty/:slug",
  "/firmy/:slug",
  "/metodologia",
  "/polityka-prywatnosci",
  "/app",
  "/app/zapisane",
  "/app/case",
];
/** Screens with private data: no clicks, and only this pattern is reported as the address. */
const privateRoutes = [
  "/auth/:mode",
  "/aplikuj/:slug",
  "/app/onboarding",
  "/app/profil",
  "/app/profil/podglad",
  "/app/aplikacje",
  "/app/aplikacje/:id",
  "/app/aplikacje/:id/wyslano",
  "/app/oferty",
  "/app/oferty/:id",
  "/app/organizacja",
  "/app/kandydaci",
  "/app/kandydaci/:id",
  "/app/settings",
];

/** A route missing from publicRoutes counts as private, so a new screen is not collected by accident. */
export function isPrivateRoute(pathname: string) {
  return !publicRoutes.some((route) => matchPath(route, pathname));
}

/** Offers created in the app have their record ID in the slug: oferta-<id>. */
const uuid = /[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/gi;

function safeRoute(route: string) {
  const pathname = route.replace(/[?#].*$/, "");
  if (!isPrivateRoute(pathname)) return pathname.replace(uuid, ":id");
  return privateRoutes.find((pattern) => matchPath(pattern, pathname)) ?? "/:nieznany";
}

/** Removes query strings (search text, filters, record IDs) and record IDs from hash routes. */
function sanitizeString(value: string) {
  if (/^https?:\/\//i.test(value)) {
    try {
      const url = new URL(value);
      let route = "";
      if (url.hash.startsWith("#/")) route = `#${safeRoute(url.hash.slice(1))}`;
      // The site root and "#/" are the same home page; report one address for both.
      else if (url.origin === globalThis.location?.origin) route = "#/";
      return `${url.origin}${url.pathname}${route}`;
    } catch {
      return "";
    }
  }
  // Link addresses inside Autocapture element descriptions, e.g. href="#/oferty?query=…".
  return value.replace(/#(\/[^\s"]*)/g, (_, route: string) => `#${safeRoute(route)}`);
}

function sanitize<T>(value: T): T {
  if (typeof value === "string") return sanitizeString(value) as T;
  if (Array.isArray(value)) return value.map(sanitize) as T;
  if (value && Object.getPrototypeOf(value) === Object.prototype)
    return Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [key, sanitize(entry)]),
    ) as T;
  return value;
}

/** Last step before sending: lets through only the two agreed event types, with safe addresses. */
export function sanitizeEvent(event: CaptureResult | null): CaptureResult | null {
  if (!event || !["$pageview", "$autocapture"].includes(event.event)) return null;
  return {
    ...event,
    properties: sanitize(event.properties),
    $set: sanitize(event.$set),
    $set_once: sanitize(event.$set_once),
  };
}
