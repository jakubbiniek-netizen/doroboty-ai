import { test, expect, type Page } from "@playwright/test";
import { gunzipSync } from "node:zlib";

const site = "http://127.0.0.1:3109";
const SECRET = "SEKRETNY-TEKST";
type Event = { event: string; properties: Record<string, unknown> };

/** Collects what would be sent to PostHog; no request leaves the test. */
async function collect(page: Page) {
  const events: Event[] = [];
  // PostHog ignores automated browsers, so hide the automation markers.
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, "webdriver", { get: () => false });
    Object.defineProperty(Navigator.prototype, "userAgentData", { get: () => undefined });
  });
  await page.route(`${site}/ph/**`, async (route) => {
    const body = route.request().postDataBuffer();
    if (body) {
      const json = JSON.parse((body[0] === 0x1f ? gunzipSync(body) : body).toString());
      events.push(...(Array.isArray(json) ? json : (json.batch ?? [json])));
    }
    await route.fulfill({ json: { status: 1 } });
  });
  return {
    pageviews: () =>
      events
        .filter((x) => x.event === "$pageview")
        .map((x) => String(x.properties.$current_url).replace(site, "")),
    clicks: () => events.filter((x) => x.event === "$autocapture").map((x) => x.properties),
    text: () => JSON.stringify(events),
  };
}
async function choose(page: Page, name: string) {
  await page.goto(`${site}/#/auth/sign-in`);
  await page.getByRole("button", { name: `Wejdź jako ${name}`, exact: true }).click();
}

test("PostHog gets the home click and one pageview per screen", async ({ page }) => {
  const sent = await collect(page);
  await page.goto(`${site}/?email=${SECRET}`);
  await page.getByRole("link", { name: "Zobacz oferty", exact: true }).click();
  await page.getByLabel("Szukaj ofert").fill(SECRET);
  await page.getByRole("button", { name: "Szukaj", exact: true }).click();
  await page.getByRole("button", { name: `Usuń filtr: ${SECRET}` }).click();
  await page.getByRole("link", { name: /strona główna/ }).click();
  await expect.poll(sent.pageviews, { timeout: 10_000 }).toEqual(["/#/", "/#/oferty", "/#/"]);
  expect(sent.clicks()[0].$el_text).toBe("Zobacz oferty");
  // PostHog keeps its anonymous ID in memory only.
  expect(await page.context().cookies()).toEqual([]);
  const keys = await page.evaluate(() => [
    ...Object.keys(localStorage),
    ...Object.keys(sessionStorage),
  ]);
  expect(keys.filter((key) => /^ph_|posthog/i.test(key))).toEqual([]);
  expect(sent.text()).not.toContain(SECRET);
});

test("a redirect counts as one pageview", async ({ page }) => {
  const sent = await collect(page);
  await choose(page, "Anna Kowalska");
  await expect(page).toHaveURL(/#\/app$/);
  await page.goto(`${site}/#/app/onboarding`);
  await expect(page).toHaveURL(/#\/app\/profil$/);
  await page.goto(`${site}/#/metodologia`);
  await expect
    .poll(sent.pageviews, { timeout: 10_000 })
    .toEqual(["/#/auth/:mode", "/#/app", "/#/app/profil", "/#/metodologia"]);
});

test("private screens, dialogs and the data export send no clicks", async ({ page }) => {
  const sent = await collect(page);
  await choose(page, "Anna Kowalska");
  await page.goto(`${site}/#/aplikuj/ai-product-manager`);
  await page.getByLabel("Dlaczego pasujesz do tej roli?").fill(`${SECRET} `.repeat(12));
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Wyślij aplikację", exact: true }).click();
  await expect(page).toHaveURL(/#\/app\/aplikacje/);
  await choose(page, "Karolina Wiśniewska");
  await expect(page).toHaveURL(/#\/app\/oferty$/);
  await page.goto(`${site}/#/app/kandydaci/application-example`);
  await page.getByLabel(/^Notatka rekrutacyjna/).fill(SECRET);
  await page.getByRole("button", { name: "W przeglądzie", exact: true }).click();
  await page.goto(`${site}/#/app/oferty`);
  await page
    .getByRole("link", { name: /^Porównaj kandydatów/ })
    .first()
    .click();
  await page
    .getByRole("checkbox", { name: /^Zaznacz:/ })
    .first()
    .click();
  await page.getByRole("button", { name: /^Zaproś na rozmowę/ }).click();
  const dialog = page.getByRole("alertdialog");
  await dialog.getByRole("textbox").fill(SECRET);
  await dialog.getByRole("button", { name: "Zaproś", exact: true }).click();
  await expect(dialog).toBeHidden();
  await page.goto(`${site}/#/app/settings`);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Eksportuj dane", exact: true }).click();
  await download;
  await page.getByRole("button", { name: "Resetuj scenariusz", exact: true }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Resetuj" }).click();
  // A public click sent last proves that collection was running the whole time.
  await page.goto(`${site}/#/`);
  await page.getByRole("link", { name: "Zobacz oferty", exact: true }).click();
  await expect
    .poll(() => sent.clicks().map((x) => x.$el_text), { timeout: 10_000 })
    .toEqual(["Zobacz oferty"]);
  expect(sent.text()).not.toMatch(new RegExp(`${SECRET}|Kowalska|Nowak|Wiśniewska`));
});
