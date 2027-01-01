import { expect, test } from "@playwright/test";
import {
  api,
  user,
  session,
  first,
  second,
  fixtures,
} from "./support/sidequest-fixture.js";

test("[SQ-BASE-001] redirects signed-out users to login and does not fetch the protected directory", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await fixtures(page, { signedIn: false });
  let requests = 0;
  page.on("request", (request) => {
    if (request.url().startsWith(api)) requests++;
  });
  await page.goto("/saved");
  await expect(page).toHaveURL(/\/login\?next=/);
  await expect(
    page.getByRole("button", { name: "Sign in", exact: true }),
  ).toBeVisible();
  await expect(
    page.locator("header").getByRole("link", { name: "Sign in", exact: true }),
  ).toBeVisible();
  await expect(
    page.locator("header").getByRole("link", { name: "Sign up", exact: true }),
  ).toHaveAttribute("href", "/login?mode=signup");
  expect(requests).toBe(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("[SQ-BASE-002] signs in and sends the session token to the joined endpoint", async ({
  page,
}) => {
  await fixtures(page, { signedIn: false });
  let authorization;
  page.on("request", (request) => {
    if (request.url().endsWith("/users/profiles"))
      authorization = request.headers().authorization;
  });
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(user.email);
  await page.getByLabel("Password", { exact: true }).fill("fixture-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.locator(".person-card")).toHaveCount(2);
  expect(authorization).toBe(`Bearer ${session.access_token}`);
  await expect(
    page
      .locator("header")
      .getByRole("link", { name: "My profile", exact: true }),
  ).toBeVisible();
  await expect(
    page.locator("header").getByRole("link", { name: "Sign up", exact: true }),
  ).toHaveCount(0);
  await expect(page.locator(".person-card").first()).toContainText(
    "Coffee walks after class.",
  );
  await expect(page.locator(".person-card").first()).toContainText("Outdoors");
});

test("[SQ-BASE-003] filters joined profiles and saves people across navigation and reload", async ({
  page,
}) => {
  await fixtures(page);
  await page.goto("/");
  await expect(page.locator(".person-card")).toHaveCount(2);
  await page
    .getByLabel("Major", { exact: true })
    .selectOption("Computer Science");
  await page.getByRole("searchbox", { name: "Search" }).fill("coffee");
  await expect(page.locator(".person-card")).toHaveCount(1);
  await page
    .getByRole("button", { name: "Save Maya Chen", exact: true })
    .click();
  await page.getByRole("link", { name: "Saved 1", exact: true }).click();
  await page.reload();
  await expect(page.locator(".person-card")).toHaveCount(1);
  await page
    .getByRole("button", { name: "Unsave Maya Chen", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "No saved people yet" }),
  ).toBeVisible();
});

test("[SQ-BASE-004] keeps private data out of other profiles and blocks their edit controls", async ({
  page,
}) => {
  await fixtures(page);
  await page.goto("/students/2");
  await expect(
    page.getByRole("heading", { name: "Eli Patel", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Edit profile", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Delete profile", exact: true }),
  ).toHaveCount(0);
  await page.goto("/students/2/edit");
  await expect(
    page.getByRole("heading", {
      name: "This profile belongs to someone else.",
    }),
  ).toBeVisible();
});

test("[SQ-BASE-005] creates a profile, edits joined/private fields, and deletes only after confirmation", async ({
  page,
}) => {
  const { writes } = await fixtures(page, { ownProfile: false });
  await page.goto("/my-profile");
  await page.getByLabel("First name", { exact: true }).fill("Maya");
  await page.getByLabel("Last name", { exact: true }).fill("Chen");
  await page.getByLabel("Bio", { exact: true }).fill("A new introduction.");
  await page
    .getByLabel("Date of birth (private, optional)", { exact: true })
    .fill("2000-01-02");
  await page
    .getByLabel("Interests (up to 8, separated by commas)", { exact: true })
    .fill("Film, Coffee");
  await page
    .getByRole("button", { name: "Create profile", exact: true })
    .click();
  await expect(page).toHaveURL("/students/3");
  expect(writes[0].data.interests).toEqual(["Film", "Coffee"]);
  expect(writes[0].data.date_of_birth).toBe("2000-01-02");
  expect(writes[0].data.auth_user_id).toBeUndefined();
  await page.getByRole("link", { name: "My profile", exact: true }).click();
  await expect(
    page.getByRole("link", { name: "My profile", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await expect(
    page.getByRole("link", { name: "Discover", exact: true }),
  ).not.toHaveAttribute("aria-current");
  await expect(
    page.getByLabel("Date of birth (private, optional)", { exact: true }),
  ).toHaveValue("2000-01-02");
  await page
    .getByLabel("Bio", { exact: true })
    .fill("Updated joined biography.");
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(page.locator(".profile-bio")).toHaveText(
    "Updated joined biography.",
  );
  await page
    .getByRole("button", { name: "Delete profile", exact: true })
    .click();
  await page.getByRole("button", { name: "Keep profile", exact: true }).click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await page
    .getByRole("button", { name: "Delete profile", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Confirm delete", exact: true })
    .click();
  await expect(page).toHaveURL("/");
  expect(writes.map((write) => write.method)).toEqual([
    "POST",
    "PUT",
    "DELETE",
  ]);
});

test("[SQ-BASE-006] creates and removes own posts while leaving others untouched", async ({
  page,
}) => {
  await fixtures(page);
  await page.goto("/posts");
  await expect(page.locator(".campus-post")).toHaveCount(1);
  await expect(
    page.getByRole("button", { name: "Remove my post", exact: true }),
  ).toHaveCount(0);
  await page
    .getByLabel("What are you up for?", { exact: true })
    .fill("A sunset walk?");
  await page.getByRole("button", { name: "Share a plan", exact: true }).click();
  await expect(page.locator(".campus-post")).toHaveCount(2);
  await page
    .getByRole("button", { name: "Remove my post", exact: true })
    .click();
  await expect(page.locator(".campus-post")).toHaveCount(1);
  await expect(page.locator(".campus-post")).toContainText(
    "A plan from someone else.",
  );
});

test("[SQ-BASE-007] signs out and removes protected content from view", async ({
  page,
}) => {
  await fixtures(page);
  await page.goto("/");
  await expect(page.locator(".person-card")).toHaveCount(2);
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page).toHaveURL(/\/login/);
  await expect(page.locator(".person-card")).toHaveCount(0);
  await expect(
    page.locator("header").getByRole("link", { name: "Sign up", exact: true }),
  ).toBeVisible();
});

test("[SQ-BASE-008] recovers from a failed protected request", async ({
  page,
}) => {
  await fixtures(page);
  let fail = true;
  await page.route(`${api}/users/profiles`, (route) =>
    route.fulfill(
      fail
        ? { status: 503, json: { error: "Directory is unavailable." } }
        : { json: [first, second] },
    ),
  );
  await page.goto("/");
  await expect(page.getByRole("alert")).toContainText("unavailable");
  fail = false;
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.locator(".person-card")).toHaveCount(2);
});

test("[SQ-BASE-009] signup tells the user when email confirmation is needed", async ({
  page,
}) => {
  await fixtures(page, { signedIn: false });
  await page.goto("/login?mode=signup");
  await page.getByLabel("Email", { exact: true }).fill("signup@example.com");
  await page.getByLabel("Password", { exact: true }).fill("fixture-password");
  await page
    .getByRole("button", { name: "Create account", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText("Check your email");
});

test("[SQ-BASE-010] mobile routes have no overflow or runtime errors", async ({
  page,
}) => {
  await fixtures(page);
  await page.setViewportSize({ width: 390, height: 844 });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const path of ["/", "/saved", "/posts", "/students/2", "/my-profile"]) {
    await page.goto(path);
    await expect(page.locator(".loading-ring")).toHaveCount(0);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.screenshot({
    path: "test-results/assignment6-mobile.png",
    fullPage: true,
  });
  expect(errors).toEqual([]);
});
