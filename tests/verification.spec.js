import { expect, test } from "@playwright/test";
import {
  api,
  authUrl,
  accountId,
  otherId,
  user,
  session,
  sessionFor,
  first,
  second,
  fixtures,
} from "./support/sidequest-fixture.js";

// All writes are intercepted in a fresh browser context and an owned test server.
// These cases do not use the owner's Chrome profile, credentials, or production data.
async function signIn(page, email = user.email) {
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill("fixture-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

test("[SQ-AUTH-001] login preserves an internal return destination and its query", async ({
  page,
}) => {
  await fixtures(page, { signedIn: false });
  await page.goto(`/login?next=${encodeURIComponent("/saved?year=2028")}`);
  await signIn(page);
  await expect(page).toHaveURL(/\/saved\?year=2028$/);
  await expect(
    page.getByRole("heading", { name: "No saved people yet" }),
  ).toBeVisible();
});
for (const [index, next] of [
  "https://example.test",
  "//example.test",
  "/\\example.test",
  "/login?mode=signup",
].entries()) {
  test(`[SQ-AUTH-${String(index + 2).padStart(3, "0")}] unsafe or recursive return path ${index + 1} falls back to Discover`, async ({
    page,
  }) => {
    await fixtures(page, { signedIn: false });
    await page.goto(`/login?next=${encodeURIComponent(next)}`);
    await signIn(page);
    await expect(page).toHaveURL("http://127.0.0.1:5174/");
    await expect(page.locator(".person-card")).toHaveCount(2);
  });
}
test("[SQ-AUTH-006] invalid credentials keep the user signed out and show a useful error", async ({
  page,
}) => {
  await fixtures(page, { signedIn: false });
  await page.route(`${authUrl}/auth/v1/token**`, (route) =>
    route.fulfill({
      status: 400,
      json: {
        error: "invalid_grant",
        error_description: "Invalid login credentials",
      },
    }),
  );
  await page.goto("/login");
  await signIn(page);
  await expect(page.getByRole("alert")).toContainText(
    "Invalid login credentials",
  );
  await expect(
    page.locator("header").getByRole("link", { name: "Sign up", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Sign in", exact: true }),
  ).toBeEnabled();
});
test("[SQ-AUTH-007] sign-out survives reload and direct protected-route navigation", async ({
  page,
}) => {
  await fixtures(page);
  await page.goto("/");
  await expect(page.locator(".person-card")).toHaveCount(2);
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page).toHaveURL(/\/login/);
  await page.reload();
  await page.goto("/my-profile");
  await expect(page).toHaveURL(/\/login\?next=%2Fmy-profile$/);
  await expect(page.locator(".person-card")).toHaveCount(0);
  await expect(
    page.locator("header").getByRole("link", { name: "Sign in", exact: true }),
  ).toBeVisible();
});

test("[SQ-DISC-001] combined filters produce an empty result and Clear does not refetch", async ({
  page,
}) => {
  await fixtures(page);
  let requests = 0;
  page.on("request", (r) => {
    if (r.url() === `${api}/users/profiles`) requests++;
  });
  await page.goto("/");
  await expect(page.locator(".person-card")).toHaveCount(2);
  const initial = requests;
  await page
    .getByLabel("Major", { exact: true })
    .selectOption("Computer Science");
  await page
    .getByLabel("Graduation year", { exact: true })
    .selectOption("2029");
  await expect(
    page.getByRole("heading", { name: "No students found" }),
  ).toBeVisible();
  await expect(page).toHaveURL(/major=Computer\+Science/);
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await expect(page.locator(".person-card")).toHaveCount(2);
  await expect(page).toHaveURL("http://127.0.0.1:5174/");
  expect(requests).toBe(initial);
});
test("[SQ-DISC-002] an empty database has a distinct directory-empty state", async ({
  page,
}) => {
  await fixtures(page);
  await page.route(`${api}/users/profiles`, (route) =>
    route.fulfill({ json: [] }),
  );
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "No students yet" }),
  ).toBeVisible();
  await expect(page.locator(".person-card")).toHaveCount(0);
});
test("[SQ-DISC-003] malformed successful API data becomes an error state instead of a crash", async ({
  page,
}) => {
  await fixtures(page);
  await page.route(`${api}/users/profiles`, (route) =>
    route.fulfill({ json: { users: [] } }),
  );
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page.getByRole("alert")).toContainText("unexpected list");
  await expect(
    page.getByRole("button", { name: "Try again", exact: true }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("[SQ-CONT-001] contact uses the explicitly shared address and never the login email or birthday", async ({
  page,
}) => {
  await fixtures(page);
  await page.goto("/students/1");
  const link = page.getByRole("link", { name: "Say hello by email" });
  await expect(link).toBeVisible();
  const href = await link.getAttribute("href");
  expect(decodeURIComponent(href.split("?")[0].slice("mailto:".length))).toBe(
    "contact@example.com",
  );
  expect(new URLSearchParams(href.split("?")[1]).get("subject")).toBe(
    "Hello from SideQuest!",
  );
  await expect(page.locator("main")).not.toContainText(user.email);
  await expect(page.locator("main")).not.toContainText("2000-01-02");
});
test("[SQ-CONT-002] a missing contact address shows guidance without a mail link", async ({
  page,
}) => {
  await fixtures(page);
  await page.goto("/students/2");
  await expect(
    page.getByText("This student hasn’t shared a contact email.", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.locator('main a[href^="mailto:"]')).toHaveCount(0);
});

test("[SQ-PROF-001] Reset changes restores the loaded values without a write", async ({
  page,
}) => {
  const { writes } = await fixtures(page);
  await page.goto("/my-profile");
  await expect(page.getByLabel("First name", { exact: true })).toHaveValue(
    "Maya",
  );
  await page.getByLabel("First name", { exact: true }).fill("Unsaved");
  await page.getByLabel("Bio", { exact: true }).fill("Unsaved draft");
  await page
    .getByLabel("Interests (up to 8, separated by commas)", { exact: true })
    .fill("Film");
  await page
    .getByRole("button", { name: "Reset changes", exact: true })
    .click();
  await expect(page.getByLabel("First name", { exact: true })).toHaveValue(
    "Maya",
  );
  await expect(page.getByLabel("Bio", { exact: true })).toHaveValue(
    first.user_profiles.bio,
  );
  await expect(
    page.getByLabel("Interests (up to 8, separated by commas)", {
      exact: true,
    }),
  ).toHaveValue("Coffee, Outdoors");
  expect(writes).toHaveLength(0);
});
test("[SQ-PROF-002] a failed save retains the draft and re-enables the form", async ({
  page,
}) => {
  await fixtures(page);
  await page.route(`${api}/users/1`, (route) =>
    route.request().method() === "PUT"
      ? route.fulfill({
          status: 409,
          json: { error: "Profile could not be saved. Try again." },
        })
      : route.fallback(),
  );
  await page.goto("/my-profile");
  await expect(page.getByLabel("Bio", { exact: true })).toHaveValue(
    first.user_profiles.bio,
  );
  await page
    .getByLabel("Bio", { exact: true })
    .fill("Keep this unsaved draft.");
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("could not be saved");
  await expect(page.getByLabel("Bio", { exact: true })).toHaveValue(
    "Keep this unsaved draft.",
  );
  await expect(
    page.getByRole("button", { name: "Save changes", exact: true }),
  ).toBeEnabled();
  await expect(page).toHaveURL(/\/my-profile$/);
});
test("[SQ-PROF-003] delete confirmation initially focuses the safe action and Escape cancels", async ({
  page,
}) => {
  const { writes } = await fixtures(page);
  await page.goto("/students/1");
  await page
    .getByRole("button", { name: "Delete profile", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Keep profile", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Maya Chen", exact: true }),
  ).toBeVisible();
  expect(writes.filter((write) => write.method === "DELETE")).toHaveLength(0);
});
test("[SQ-PROF-004] a removed profile produces a recoverable not-found screen", async ({
  page,
}) => {
  await fixtures(page);
  await page.goto("/students/999");
  await expect(
    page.getByRole("heading", { name: "This profile is no longer here." }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Meet other students", exact: true }),
  ).toHaveAttribute("href", "/");
});

test("[SQ-SAVE-001] corrupt bookmark storage falls back safely and remains usable", async ({
  page,
}) => {
  await fixtures(page);
  await page.addInitScript((id) => {
    localStorage.setItem(`sidequest-people-${id}`, "not-json");
    localStorage.setItem(
      `sidequest-quests-${id}`,
      JSON.stringify(["nonexistent-quest"]),
    );
  }, accountId);
  await page.goto("/");
  await expect(
    page.locator("header").getByRole("link", { name: "Saved 0", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Save Maya Chen", exact: true })
    .click();
  await expect(
    page.locator("header").getByRole("link", { name: "Saved 1", exact: true }),
  ).toBeVisible();
});
test("[SQ-SAVE-002] two accounts using the same browser keep separate saved people", async ({
  page,
}) => {
  const { switchAccount } = await fixtures(page);
  await page.goto("/");
  await page
    .getByRole("button", { name: "Save Maya Chen", exact: true })
    .click();
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page).toHaveURL(/\/login/);
  const bobUser = { ...user, id: otherId, email: "bob-private@example.test" };
  switchAccount(sessionFor(bobUser));
  await signIn(page, bobUser.email);
  await expect(
    page.locator("header").getByRole("link", { name: "Saved 0", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Save Eli Patel", exact: true })
    .click();
  await page
    .locator("header")
    .getByRole("link", { name: "Saved 1", exact: true })
    .click();
  await expect(page.locator(".person-card")).toHaveCount(1);
  await expect(page.locator(".person-card")).toContainText("Eli Patel");
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page).toHaveURL(/\/login/);
  switchAccount(session);
  await signIn(page);
  await page
    .locator("header")
    .getByRole("link", { name: "Saved 1", exact: true })
    .click();
  await expect(page.locator(".person-card")).toHaveCount(1);
  await expect(page.locator(".person-card")).toContainText("Maya Chen");
});

test("[SQ-QUEST-001] guests can browse four activity ideas without protected API calls", async ({
  page,
}) => {
  await fixtures(page, { signedIn: false });
  let requests = 0;
  page.on("request", (request) => {
    if (request.url().startsWith(api)) requests++;
  });
  await page.goto("/quests");
  await expect(page.locator(".quest-card")).toHaveCount(4);
  expect(requests).toBe(0);
  await page
    .getByRole("link", { name: "Find someone to go with" })
    .first()
    .click();
  await expect(page).toHaveURL(/\/login\?next=/);
});
test("[SQ-QUEST-002] saved activity ideas survive reload and have their own empty state", async ({
  page,
}) => {
  await fixtures(page);
  await page.goto("/quests");
  await page
    .getByRole("button", {
      name: "Save Walk the Lakefill at sunset",
      exact: true,
    })
    .click();
  await page.goto("/saved?view=quests");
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

test("[SQ-POST-006] students without a profile see a create-profile prompt instead of a composer", async ({
  page,
}) => {
  await fixtures(page, { ownProfile: false });
  await page.goto("/posts");
  await expect(
    page.getByRole("link", { name: "Create your profile", exact: true }),
  ).toHaveAttribute("href", "/my-profile");
  await expect(
    page.getByRole("button", { name: "Share a plan", exact: true }),
  ).toHaveCount(0);
  await expect(page.locator(".campus-post")).toHaveCount(1);
});
test("[SQ-POST-007] a failed plan submission retains the draft and existing posts", async ({
  page,
}) => {
  await fixtures(page);
  await page.route(`${api}/posts`, (route) =>
    route.request().method() === "POST"
      ? route.fulfill({
          status: 503,
          json: { error: "Plans are temporarily unavailable." },
        })
      : route.fallback(),
  );
  await page.goto("/posts");
  await page
    .getByLabel("What are you up for?", { exact: true })
    .fill("Keep this draft.");
  await page.getByRole("button", { name: "Share a plan", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText(
    "temporarily unavailable",
  );
  await expect(
    page.getByLabel("What are you up for?", { exact: true }),
  ).toHaveValue("Keep this draft.");
  await expect(page.locator(".campus-post")).toHaveCount(1);
  await expect(
    page.getByRole("button", { name: "Share a plan", exact: true }),
  ).toBeEnabled();
});
test("[SQ-POST-008] stored markup is displayed as text rather than rendered HTML", async ({
  page,
}) => {
  await fixtures(page);
  await page.route(`${api}/posts`, (route) =>
    route.fulfill({
      json: [
        {
          id: 5,
          author_id: 2,
          body: "Literal <b>campus plan</b>",
          created_at: "2026-01-01T12:00:00Z",
          author: {
            first_name: second.first_name,
            last_name: second.last_name,
          },
        },
      ],
    }),
  );
  await page.goto("/posts");
  await expect(page.locator(".campus-post")).toContainText(
    "Literal <b>campus plan</b>",
  );
  await expect(page.locator(".campus-post b")).toHaveCount(0);
});

test("[SQ-A11Y-001] skip link and keyboard save expose correct focus and pressed state", async ({
  page,
}) => {
  await fixtures(page);
  await page.goto("/");
  const skip = page.getByRole("link", { name: "Skip to content", exact: true });
  await skip.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
  const save = page.getByRole("button", {
    name: "Save Maya Chen",
    exact: true,
  });
  await expect(save).toHaveAttribute("aria-pressed", "false");
  await save.focus();
  await page.keyboard.press("Space");
  await expect(
    page.getByRole("button", { name: "Unsave Maya Chen", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
});
test.describe("localized native date control", () => {
  test.use({ locale: "zh-CN" });
  test("[SQ-A11Y-002] a Chinese locale retains the ISO date value and the English accessible label", async ({
    page,
  }) => {
    await fixtures(page);
    await page.goto("/my-profile");
    const date = page.getByLabel("Date of birth (private, optional)", {
      exact: true,
    });
    await expect(date).toHaveValue("2000-01-02");
    await date.fill("2004-02-29");
    await expect(date).toHaveValue("2004-02-29");
    await expect(date).toHaveAttribute("type", "date");
    await expect(date).toHaveAttribute("min", "1900-01-01");
    await expect(date).not.toHaveAttribute("required");
  });
});
test("[SQ-NAV-001] an unknown route has a useful title and a way back", async ({
  page,
}) => {
  await fixtures(page);
  await page.goto("/not-a-real-page");
  await expect(page).toHaveTitle("Page not found · SideQuest");
  await expect(
    page.getByRole("heading", { name: "This quest took a wrong turn." }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Back to Discover", exact: true }),
  ).toHaveAttribute("href", "/");
});
