import { afterEach, describe, expect, it, vi } from "vitest";
import type { CaptureResult } from "posthog-js";
import { isPrivateRoute, sanitizeEvent } from "./privacy";

const event = (name: string, properties: Record<string, unknown>) =>
  ({ uuid: "1", event: name, properties }) as CaptureResult;
const url = (route: string) =>
  sanitizeEvent(event("$pageview", { $current_url: `https://x.test/${route}` }))?.properties
    .$current_url;

describe("private routes", () => {
  it.each(["/", "/oferty", "/oferty/ai-product-manager", "/app"])("collects clicks on %s", (path) =>
    expect(isPrivateRoute(path)).toBe(false),
  );
  it.each([
    "/aplikuj/ai-product-manager",
    "/auth/sign-in",
    "/app/profil",
    "/app/aplikacje/1",
    "/app/kandydaci",
    "/APP/Kandydaci/",
    "/app/kandydaci/1",
    "/app/oferty",
    "/app/oferty/nowa",
    "/app/settings",
    "/app/nowy-ekran",
  ])("skips clicks on %s", (path) => expect(isPrivateRoute(path)).toBe(true));
});

describe("sanitizeEvent", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("reports the home page under one address", () => {
    vi.stubGlobal("location", { origin: "https://x.test" });
    expect(url("")).toBe("https://x.test/#/");
    expect(url("#/")).toBe("https://x.test/#/");
  });
  it("masks the record ID of an offer created in the app", () => {
    expect(url("#/oferty/oferta-0cea7fd5-1111-4222-8333-444455556666")).toBe(
      "https://x.test/#/oferty/oferta-:id",
    );
  });
  it("does not depend on newer browser functions and never sends an unreadable address", () => {
    expect(
      sanitizeEvent(event("$pageview", { $referrer: "https://[Anna" }))?.properties.$referrer,
    ).toBe("");
  });
  it("keeps public addresses without their query", () => {
    expect(url("#/")).toBe("https://x.test/#/");
    expect(url("#/oferty/ai-product-manager#role")).toBe(
      "https://x.test/#/oferty/ai-product-manager",
    );
    expect(url("?email=a@b.pl#/oferty?query=Anna")).toBe("https://x.test/#/oferty");
  });
  it("replaces record IDs and unknown addresses", () => {
    expect(url("#/app/kandydaci/abc-123?etap=wszyscy")).toBe("https://x.test/#/app/kandydaci/:id");
    expect(url("#/auth/sign-in?next=%2Faplikuj%2Fx")).toBe("https://x.test/#/auth/:mode");
    expect(url("#/Anna-Kowalska")).toBe("https://x.test/#/:nieznany");
  });
  it("cleans links in clicked elements and keeps the button text", () => {
    const result = sanitizeEvent(
      event("$autocapture", {
        $el_text: "Zobacz oferty",
        $elements_chain: 'a:attr__href="#/oferty?query=Anna"href="#/app/aplikacje/7"text="Lista"',
        $elements: [{ attr__href: "#/app/kandydaci?oferta=7" }],
      }),
    );
    expect(result?.properties).toEqual({
      $el_text: "Zobacz oferty",
      $elements_chain: 'a:attr__href="#/oferty"href="#/app/aplikacje/:id"text="Lista"',
      $elements: [{ attr__href: "#/app/kandydaci" }],
    });
  });
  it("drops every other event type", () => {
    expect(sanitizeEvent(event("$snapshot", {}))).toBeNull();
    expect(sanitizeEvent(event("$exception", {}))).toBeNull();
  });
});
