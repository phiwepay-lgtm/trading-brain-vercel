import { test, expect } from "@playwright/test";

test("account explains missing configuration instead of implying cloud sync", async ({
  page,
}) => {
  test.skip(
    !!process.env.NEXT_PUBLIC_SUPABASE_URL,
    "Setup-screen test applies to unconfigured builds.",
  );
  await page.goto("/account");
  await expect(
    page.getByRole("heading", { name: "Cloud setup pending" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Send sign-in code" }),
  ).toHaveCount(0);
  await page
    .getByRole("link", { name: "Continue with the browser library" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Your indicator library." }),
  ).toBeVisible();
});

test("guest mode stays explicit and source validation rejects unsupported files", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("region", { name: "Library connection" }),
  ).toContainText("Browser-only library");
  await page
    .getByRole("button", { name: "Add indicator", exact: true })
    .click();
  await page.getByLabel("Indicator name").fill("Invalid upload");
  await page
    .locator("input[type=file]")
    .setInputFiles({
      name: "bad.html",
      mimeType: "text/html",
      buffer: Buffer.from("<script>alert(1)</script>"),
    });
  await page
    .getByRole("button", { name: "Save indicator", exact: true })
    .click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "Choose a Pine",
  );
  await expect(page.locator(".indicator-card")).toHaveCount(6);
});

test("guest files are not automatically marked as cloud files", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Add indicator", exact: true })
    .click();
  await page.getByLabel("Indicator name").fill("Local source");
  await page
    .locator("input[type=file]")
    .setInputFiles({
      name: "local.pine",
      mimeType: "text/plain",
      buffer: Buffer.from('//@version=6\nindicator("Local")'),
    });
  await page
    .getByRole("button", { name: "Save indicator", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("status")).toContainText("this browser only");
  await page.reload();
  await expect(
    page.getByRole("link", { name: "Local source", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => JSON.parse(localStorage.getItem("tb-library")!).custom[0].file,
    ),
  ).toMatch(/^data:text\/plain/);
});
