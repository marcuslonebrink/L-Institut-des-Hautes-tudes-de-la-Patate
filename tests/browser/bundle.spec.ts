import { expect, test } from "@playwright/test";

test("production bundle validates the expanded bank and all local images", async ({ page }) => {
  const unexpected: string[] = [];
  const pageErrors: string[] = [];
  const images: string[] = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  page.on("response", response => {
    if (response.ok() && /\/[^/]+\.(png|webp)$/.test(response.url())) images.push(response.url());
  });
  await page.route("**/*", async route => {
    if (new URL(route.request().url()).origin !== "http://127.0.0.1:4173") {
      unexpected.push(route.request().url());
      await route.abort();
    } else await route.continue();
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Välkommen till köket." })).toBeVisible();
  await expect(page.getByText("Det lokala kunskapspaketet är tekniskt validerat.")).toBeVisible();
  await expect(page.getByText("218", { exact: true })).toBeVisible();
  await expect(page.getByText("52", { exact: true })).toBeVisible();
  await expect(page.getByText("Beständig studielagring kräver Androidversionen. Webbversionen tillkommer senare.")).toBeVisible();
  await expect(page.getByRole("button", { name: /Börja träna|Fortsätt träna/ })).toHaveCount(0);
  expect([...new Set(images)].length).toBe(18);
  expect(unexpected).toEqual([]);
  expect(pageErrors).toEqual([]);
});

test("production bundle fails closed if a packaged illustration is corrupt", async ({ page }) => {
  await page.route("**/tempeh-*.webp", route => route.fulfill({
    status: 200, contentType: "image/webp", body: Buffer.from("synthetically corrupted illustration"),
  }));
  await page.goto("/");
  await expect(page.getByRole("alert")).toHaveText("Kunskapspaketet kunde inte verifieras. Studier kan inte startas.");
  await expect(page.getByText("Det lokala kunskapspaketet är tekniskt validerat.")).toHaveCount(0);
});
