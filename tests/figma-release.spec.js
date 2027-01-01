import { expect, test } from "@playwright/test";
import {
  api,
  first,
  user,
  otherId,
  sessionFor,
  fixtures,
} from "./support/sidequest-fixture.js";

test("new Figma screens use live fields, local assets, and two desktop columns", async ({
  page,
}) => {
  await fixtures(page);
  await page.setViewportSize({ width: 1330, height: 1000 });
  await page.goto("/");
  await expect(
    page.getByText("FIND PEOPLE AT NORTHWESTERN", { exact: true }),
  ).toBeVisible();
  await expect(page.locator(".person-card")).toHaveCount(2);
  const boxes = await page.locator(".person-card").evaluateAll((items) =>
    items.map((item) => ({
      x: item.getBoundingClientRect().x,
      y: item.getBoundingClientRect().y,
    })),
  );
  expect(boxes[0].y).toBe(boxes[1].y);
  expect(boxes[1].x).toBeGreaterThan(boxes[0].x);
  await page.getByLabel("Interest", { exact: true }).selectOption("Coffee");
  await expect(page.locator(".person-card")).toHaveCount(1);
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await page.screenshot({
    path: "test-results/release-discover.png",
    fullPage: true,
  });
  await page.getByRole("link", { name: "Saved 0", exact: true }).click();
  for (const img of await page.locator(".campus-photos img").all()) {
    await img.evaluate((element) => element.decode());
    const bounds = await img.boundingBox();
    expect(bounds.height).toBeCloseTo(200, 0);
    expect(await img.getAttribute("alt")).toBeTruthy();
  }
  await page.screenshot({
    path: "test-results/release-saved.png",
    fullPage: true,
  });
  await page.getByRole("link", { name: "My profile", exact: true }).click();
  await expect(page.getByLabel("First name", { exact: true })).toHaveValue(
    "Maya",
  );
  await expect(
    page.getByRole("heading", { name: "Sophia Jia", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "My profile", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await expect(
    page.getByRole("link", { name: "Discover", exact: true }),
  ).not.toHaveAttribute("aria-current");
  await page.screenshot({
    path: "test-results/release-my-profile.png",
    fullPage: true,
  });
});

test("profile appearance persists for its account without adding fields to API writes", async ({
  page,
}) => {
  const { writes, switchAccount } = await fixtures(page);
  await page.route(`${api}/users/me`, (route) =>
    route.fulfill({
      json: {
        ...first,
        user_profiles: {
          ...first.user_profiles,
          interests: ["coffee", "outdoors"],
        },
      },
    }),
  );
  await page.goto("/my-profile");
  await expect(page.getByLabel("First name", { exact: true })).toHaveValue(
    "Maya",
  );
  await expect(
    page.getByRole("button", { name: "Coffee", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page
    .getByLabel("Change photo", { exact: true })
    .setInputFiles("public/images/lakefill.jpg");
  await page.getByLabel("Weekday evenings", { exact: true }).check();
  await page.getByRole("button", { name: "Games", exact: true }).click();
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(page).toHaveURL(/\/students\/1$/);
  expect(writes).toHaveLength(1);
  expect(writes[0].data.interests).toContain("Games");
  expect(writes[0].data.photo).toBeUndefined();
  expect(writes[0].data.availability).toBeUndefined();
  await expect(
    page.getByRole("img", { name: "Maya Chen profile photo", exact: true }),
  ).toHaveAttribute("src", /^data:image\/jpeg;base64,/);
  await page.reload();
  await page.getByRole("link", { name: "My profile", exact: true }).click();
  await expect(
    page.getByLabel("Weekday evenings", { exact: true }),
  ).toBeChecked();
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  switchAccount(
    sessionFor({ ...user, id: otherId, email: "bob@example.test" }),
  );
  await page.getByLabel("Email", { exact: true }).fill("bob@example.test");
  await page.getByLabel("Password", { exact: true }).fill("fixture-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.goto("/students/1");
  await expect(
    page.getByRole("img", { name: "Maya Chen profile photo", exact: true }),
  ).toHaveCount(0);
});

test("invitation drafts stay account scoped and never send an API message", async ({
  page,
}) => {
  const { writes, switchAccount } = await fixtures(page);
  await page.goto("/students/1");
  await page.getByRole("button", { name: "Send invite", exact: true }).click();
  await expect(page).toHaveURL(/\/invites$/);
  await page
    .getByLabel("Short note", { exact: true })
    .fill("Want to walk after class?");
  await page.reload();
  await expect(page.getByLabel("Short note", { exact: true })).toHaveValue(
    "Want to walk after class?",
  );
  await expect(
    page.getByRole("link", { name: "Open email draft", exact: true }),
  ).toHaveAttribute("href", /^mailto:contact%40example.com/);
  expect(writes).toHaveLength(0);
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  switchAccount(
    sessionFor({ ...user, id: otherId, email: "bob@example.test" }),
  );
  await page.getByLabel("Email", { exact: true }).fill("bob@example.test");
  await page.getByLabel("Password", { exact: true }).fill("fixture-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "No invites yet", exact: true }),
  ).toBeVisible();
  expect(writes).toHaveLength(0);
});

for (const width of [320, 390, 768]) {
  test(`authenticated Figma pages fit ${width}px without horizontal overflow`, async ({
    page,
  }) => {
    await fixtures(page);
    await page.setViewportSize({ width, height: 844 });
    for (const path of ["/", "/saved", "/my-profile", "/invites", "/posts"]) {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      await expect(page.locator("main")).toBeVisible();
      await expect(page.locator(".loading-ring")).toHaveCount(0);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
    }
  });
}
