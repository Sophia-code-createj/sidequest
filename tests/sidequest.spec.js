import { expect, test } from "@playwright/test";

// Deliberately varied fixtures: numeric year, missing optional fields, and long names.
const users = [
  {
    id: 101,
    firstName: "Maya",
    lastName: "Chen",
    major: "Computer Science",
    graduationYear: 2028,
    bio: "Coffee walks after class.",
    email: "maya@example.com",
  },
  {
    id: 202,
    firstName: "Jordan",
    lastName: "Brooks",
    major: "Design",
    graduationYear: "2027",
    bio: "Board games and drawing.",
    email: "jordan@example.com",
  },
  {
    id: 303,
    firstName: "Alexandria",
    lastName: "Montgomery-Ramirez",
    major: "Mechanical Engineering",
    graduationYear: 2028,
    bio: "",
    email: "",
  },
];
const api = "https://disc-assignment-5-users-api-aq7m.onrender.com";

async function mockUsers(page) {
  await page.route(`${api}/api/users`, (route) =>
    route.fulfill({ json: users }),
  );
  await page.route(`${api}/api/users/*`, (route) => {
    const id = Number(route.request().url().split("/").at(-1));
    const user = users.find((person) => person.id === id);
    return route.fulfill(
      user ? { json: user } : { status: 404, json: { error: "Not found" } },
    );
  });
}

test("loads API users, filters real fields, and keeps the directory request out of render loops", async ({
  page,
}) => {
  await mockUsers(page);
  let directoryRequests = 0;
  page.on("request", (request) => {
    if (request.url() === `${api}/api/users`) directoryRequests++;
  });
  await page.goto("/");
  await expect(page.locator(".person-card")).toHaveCount(3);
  const initialRequests = directoryRequests;
  await page
    .getByLabel("Major", { exact: true })
    .selectOption("Computer Science");
  await page
    .getByLabel("Graduation year", { exact: true })
    .selectOption("2028");
  await page.getByRole("searchbox", { name: "Search" }).fill("coffee");
  await expect(page.locator(".person-card")).toHaveCount(1);
  await expect(page.locator(".person-card")).toContainText("Maya Chen");
  await expect(page).toHaveURL(/major=Computer\+Science.*year=2028.*q=coffee/);
  await page.reload();
  await expect(page.locator(".person-card")).toHaveCount(1);
  const afterReload = directoryRequests;
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await expect(page.locator(".person-card")).toHaveCount(3);
  await page
    .getByRole("button", { name: "Save Maya Chen", exact: true })
    .click();
  expect(directoryRequests).toBe(afterReload);
  expect(initialRequests).toBeGreaterThan(0);
});

test("saves across routes and refreshes, then removes the saved person", async ({
  page,
}) => {
  await mockUsers(page);
  await page.goto("/");
  await page
    .getByRole("button", { name: "Save Maya Chen", exact: true })
    .click();
  await page.getByRole("link", { name: "Saved 1", exact: true }).click();
  await expect(page).toHaveURL("/saved");
  await expect(page.locator(".person-card")).toHaveCount(1);
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Unsave Maya Chen", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page
    .getByRole("button", { name: "Unsave Maya Chen", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "No saved people yet" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Saved 0", exact: true }),
  ).toBeVisible();
});

test("opens the ID route, loads the individual user, and supports history and email", async ({
  page,
}) => {
  await mockUsers(page);
  let detailRequests = 0;
  page.on("request", (request) => {
    if (request.url() === `${api}/api/users/101`) detailRequests++;
  });
  await page.goto("/");
  await page
    .locator(".person-card")
    .filter({ hasText: "Maya Chen" })
    .getByRole("link", { name: "View profile" })
    .click();
  await expect(page).toHaveURL("/students/101");
  await expect(
    page.getByRole("heading", { name: "Maya Chen", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Say hello by email" }),
  ).toHaveAttribute("href", /^mailto:maya%40example.com\?subject=/);
  expect(detailRequests).toBeGreaterThan(0);
  await page.screenshot({
    path: "test-results/figma-student-profile-desktop.png",
    fullPage: true,
  });
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Maya Chen", exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Back to people" }).click();
  await expect(page).toHaveURL("/");
  await page.goBack();
  await expect(page).toHaveURL("/students/101");
  await expect(
    page.getByRole("heading", { name: "Maya Chen", exact: true }),
  ).toBeVisible();
});

test("handles a failed directory request and retries successfully", async ({
  page,
}) => {
  let fail = true;
  await page.route(`${api}/api/users`, (route) =>
    route.fulfill(fail ? { status: 503, json: {} } : { json: users }),
  );
  await page.goto("/");
  await expect(page.getByRole("alert")).toContainText("503");
  fail = false;
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.locator(".person-card")).toHaveCount(3);
});

test("shows loading, empty data, malformed data, and connection errors honestly", async ({
  page,
}) => {
  let mode = "loading";
  await page.route(`${api}/api/users`, async (route) => {
    if (mode === "loading") return; // Intentionally leave the initial request pending.
    if (mode === "network") return route.abort("failed");
    return route.fulfill({
      json: mode === "empty" ? [] : { unexpected: true },
    });
  });
  await page.goto("/");
  await expect(page.getByRole("status")).toContainText(
    "Finding your campus people",
  );
  mode = "empty";
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "No students yet" }),
  ).toBeVisible();
  mode = "malformed";
  await page.reload();
  await expect(page.getByRole("alert")).toContainText("unexpected list");
  mode = "network";
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("alert")).toContainText("could not reach");
});

test("handles profile 404s, invalid IDs, and unknown routes", async ({
  page,
}) => {
  await mockUsers(page);
  await page.goto("/students/999");
  await expect(
    page.getByRole("heading", { name: "This profile is no longer here." }),
  ).toBeVisible();
  await page.goto("/students/not-an-id");
  await expect(
    page.getByRole("heading", { name: "This profile is no longer here." }),
  ).toBeVisible();
  await page.goto("/wrong-turn");
  await expect(
    page.getByRole("heading", { name: "This quest took a wrong turn." }),
  ).toBeVisible();
});

test("keeps quest saves separate from saved students", async ({ page }) => {
  await mockUsers(page);
  await page.goto("/quests");
  await page
    .getByRole("button", {
      name: "Save Walk the Lakefill at sunset",
      exact: true,
    })
    .click();
  await page.getByRole("link", { name: "Saved 0", exact: true }).click();
  await page.getByRole("link", { name: "Quests (1)", exact: true }).click();
  await expect(page).toHaveURL("/saved?view=quests");
  await expect(page.locator(".quest-card")).toHaveCount(1);
  await page.reload();
  await expect(page.locator(".quest-card")).toHaveCount(1);
  await page
    .getByRole("button", {
      name: "Unsave Walk the Lakefill at sunset",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("heading", { name: "No saved quests yet" }),
  ).toBeVisible();
});

test("saves a personal draft without changing the shared users database", async ({
  page,
}) => {
  await mockUsers(page);
  const writes = [];
  page.on("request", (request) => {
    if (request.url().startsWith(api) && request.method() !== "GET")
      writes.push(request.method());
  });
  await page.goto("/my-profile");
  await expect(
    page.getByRole("link", { name: "My profile", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await expect(
    page.getByRole("link", { name: "Discover", exact: true }),
  ).not.toHaveAttribute("aria-current");
  await page.getByLabel("First name", { exact: true }).fill("Alex");
  await page.getByLabel("Last name", { exact: true }).fill("Morgan");
  await page
    .getByLabel("Bio", { exact: true })
    .fill("Looking for a board game buddy.");
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("draft is saved");
  await page.reload();
  await expect(page.getByLabel("First name", { exact: true })).toHaveValue(
    "Alex",
  );
  expect(writes).toEqual([]);
});

test("ignores corrupt browser storage and tolerates storage being disabled", async ({
  page,
}) => {
  await mockUsers(page);
  await page.addInitScript(() => {
    localStorage.setItem("sidequest-saved-people-v2", "{broken");
    localStorage.setItem("sidequest-saved-quests-v1", '{"not":"an array"}');
    Storage.prototype.setItem = () => {
      throw new DOMException("Storage unavailable");
    };
  });
  await page.goto("/");
  await page
    .getByRole("button", { name: "Save Maya Chen", exact: true })
    .click();
  await expect(
    page.getByRole("link", { name: "Saved 1", exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Saved 1", exact: true }).click();
  await expect(page.locator(".person-card")).toHaveCount(1);
});

test("fits mobile, keeps keyboard access, and produces no runtime errors", async ({
  page,
}) => {
  await mockUsers(page);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of [
    "/",
    "/saved",
    "/quests",
    "/students/303",
    "/my-profile",
  ]) {
    await page.goto(path);
    await expect(page.locator("main")).toBeVisible();
    await expect(page.locator(".loading-ring")).toHaveCount(0);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Change photo", { exact: true })).toBeFocused();
  await page.screenshot({
    path: "test-results/sidequest-mobile.png",
    fullPage: true,
  });
  expect(errors).toEqual([]);
});

test("matches the revised Figma shell and keeps personal images in their intended pages", async ({
  page,
}) => {
  await mockUsers(page);
  await page.setViewportSize({ width: 1330, height: 1000 });
  await page.goto("/");
  await expect(
    page.getByText("FIND PEOPLE AT NORTHWESTERN", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("TRY THIS WEEK", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Saved people · 0", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".person-card")).toHaveCount(3);
  const cards = await page.locator(".person-card").evaluateAll((items) =>
    items.slice(0, 2).map((item) => ({
      x: item.getBoundingClientRect().x,
      y: item.getBoundingClientRect().y,
    })),
  );
  expect(cards[0].y).toBe(cards[1].y);
  expect(cards[0].x).toBeLessThan(cards[1].x);
  await page.screenshot({
    path: "test-results/figma-discover-desktop.png",
    fullPage: true,
  });
  await page.getByRole("link", { name: "Saved 0", exact: true }).click();
  for (const image of await page.locator(".campus-photos img").all()) {
    await expect(image).toBeVisible();
    await expect
      .poll(() => image.evaluate((el) => el.naturalWidth))
      .toBeGreaterThan(0);
    expect(await image.getAttribute("alt")).toBeTruthy();
    await image.evaluate((element) => element.decode());
  }
  await page.screenshot({
    path: "test-results/figma-saved-desktop.png",
    fullPage: true,
  });
  await page.getByRole("link", { name: "My profile", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Sophia Jia", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("img", { name: "Sophia Jia profile photo" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "My profile", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await expect(
    page.getByRole("link", { name: "Discover", exact: true }),
  ).not.toHaveAttribute("aria-current");
  await page.screenshot({
    path: "test-results/figma-my-profile-desktop.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Outdoors", exact: true }).click();
  await page.getByRole("button", { name: "Use initials", exact: true }).click();
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Outdoors", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("img", { name: "Sophia Jia profile photo" }),
  ).toHaveCount(0);
});

test("prepares an editable invite draft without claiming to send it or writing to the API", async ({
  page,
}) => {
  await mockUsers(page);
  const writes = [];
  page.on("request", (request) => {
    if (request.url().startsWith(api) && request.method() !== "GET")
      writes.push(request.method());
  });
  await page.goto("/students/101");
  await page.getByRole("button", { name: "Send invite", exact: true }).click();
  await expect(page).toHaveURL("/invites");
  await expect(
    page.getByRole("heading", { name: "Invite Maya Chen", exact: true }),
  ).toBeVisible();
  await page
    .getByLabel("Short note", { exact: true })
    .fill("Hi Maya, want to walk the Lakefill on Thursday?");
  await page.reload();
  await expect(page.getByLabel("Short note", { exact: true })).toHaveValue(
    "Hi Maya, want to walk the Lakefill on Thursday?",
  );
  await expect(
    page.getByRole("link", { name: "Open email draft", exact: true }),
  ).toHaveAttribute("href", /body=Hi%20Maya/);
  await page
    .getByRole("button", {
      name: "Remove invite draft for Maya Chen",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("heading", { name: "No invites yet", exact: true }),
  ).toBeVisible();
  expect(writes).toEqual([]);
});
