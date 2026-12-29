import { expect, test } from "@playwright/test";

const api = "http://127.0.0.1:3001";
const authUrl = "http://127.0.0.1:54321";
const accountId = "11111111-1111-4111-8111-111111111111";
const otherId = "22222222-2222-4222-8222-222222222222";
const user = {
  id: accountId,
  email: "private-login@example.com",
  aud: "authenticated",
  app_metadata: { role: "student" },
  user_metadata: { role: "admin" },
};
// Synthetic session used only by intercepted HTTP fixtures, never a real project token.
const payload = Buffer.from(
  JSON.stringify({ sub: accountId, exp: 4102444800, role: "authenticated" }),
).toString("base64url");
const session = {
  access_token: `eyJhbGciOiJIUzI1NiJ9.${payload}.test-fixture`,
  refresh_token: "fixture-refresh",
  token_type: "bearer",
  expires_in: 3600,
  expires_at: 4102444800,
  user,
};
const first = {
  id: 1,
  auth_user_id: accountId,
  first_name: "Maya",
  last_name: "Chen",
  email: user.email,
  major: "Computer Science",
  graduation_year: 2028,
  user_profiles: {
    id: 1,
    bio: "Coffee walks after class.",
    interests: ["Coffee", "Outdoors"],
    contact_email: "contact@example.com",
    date_of_birth: "2000-01-02",
  },
};
const second = {
  id: 2,
  auth_user_id: otherId,
  first_name: "Eli",
  last_name: "Patel",
  major: "Design",
  graduation_year: 2029,
  user_profiles: {
    id: 2,
    bio: "A new board game?",
    interests: ["Games"],
    contact_email: "",
  },
};

async function fixtures(page, { signedIn = true, ownProfile = true } = {}) {
  let mine = ownProfile ? structuredClone(first) : null;
  let directory = ownProfile
    ? [structuredClone(first), structuredClone(second)]
    : [structuredClone(second)];
  let posts = [
    {
      id: 5,
      author_id: 2,
      body: "A plan from someone else.",
      created_at: "2026-01-01T12:00:00Z",
      author: { first_name: "Eli", last_name: "Patel" },
    },
  ];
  const writes = [];
  if (signedIn)
    await page.addInitScript(
      (value) => localStorage.setItem("sidequest-auth", JSON.stringify(value)),
      session,
    );
  await page.route(`${authUrl}/auth/v1/**`, (route) => {
    const path = route.request().url();
    if (path.includes("/logout")) return route.fulfill({ status: 204 });
    if (path.includes("/token")) return route.fulfill({ json: session });
    if (path.includes("/signup"))
      return route.fulfill({ json: { user, session: null } });
    return route.fulfill({ json: user });
  });
  const publicProfile = (profile) => {
    const { email: _email, ...result } = profile;
    const { date_of_birth: _dateOfBirth, ...joined } = profile.user_profiles;
    return { ...result, user_profiles: joined };
  };
  await page.route(`${api}/**`, async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const method = request.method();
    const data =
      method === "POST" || method === "PUT" ? request.postDataJSON() : null;
    if (method !== "GET")
      writes.push({
        path,
        method,
        data,
        authorization: request.headers().authorization,
      });
    if (path === "/users/profiles")
      return route.fulfill({ json: directory.map(publicProfile) });
    if (path === "/users/me")
      return route.fulfill(
        mine
          ? { json: mine }
          : { status: 404, json: { error: "Create your profile." } },
      );
    if (path === "/posts") {
      if (method === "POST") {
        const post = {
          id: 6,
          author_id: mine.id,
          body: data.body,
          created_at: new Date().toISOString(),
          author: { first_name: mine.first_name, last_name: mine.last_name },
        };
        posts = [post, ...posts];
        return route.fulfill({ status: 201, json: post });
      }
      return route.fulfill({ json: posts });
    }
    if (path.startsWith("/posts/") && method === "DELETE") {
      posts = posts.filter(
        (post) => post.id !== Number(path.split("/").at(-1)),
      );
      return route.fulfill({ status: 204 });
    }
    const id = Number(path.split("/").at(-1));
    if (
      (path === "/users" && method === "POST") ||
      (path.startsWith("/users/") && method === "PUT")
    ) {
      mine = {
        id: method === "POST" ? 3 : id,
        auth_user_id: accountId,
        email: user.email,
        first_name: data.first_name,
        last_name: data.last_name,
        major: data.major,
        graduation_year: data.graduation_year,
        user_profiles: {
          id: 3,
          bio: data.bio,
          interests: data.interests,
          contact_email: data.contact_email,
          date_of_birth: data.date_of_birth,
        },
      };
      directory = [
        ...directory.filter((profile) => profile.id !== mine.id),
        mine,
      ];
      return route.fulfill({
        status: method === "POST" ? 201 : 200,
        json: mine,
      });
    }
    if (method === "DELETE") {
      directory = directory.filter((profile) => profile.id !== id);
      if (mine?.id === id) mine = null;
      return route.fulfill({ status: 204 });
    }
    const profile = directory.find((profile) => profile.id === id);
    return route.fulfill(
      profile
        ? { json: publicProfile(profile) }
        : { status: 404, json: { error: "Not found" } },
    );
  });
  return { writes };
}

test("redirects signed-out users to login and does not fetch the protected directory", async ({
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
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("signs in and sends the session token to the joined endpoint", async ({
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

test("filters joined profiles and saves people across navigation and reload", async ({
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
    page.getByRole("heading", { name: "Your next connection starts here." }),
  ).toBeVisible();
});

test("keeps private data out of other profiles and blocks their edit controls", async ({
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

test("creates a profile, edits joined/private fields, and deletes only after confirmation", async ({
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

test("creates and removes own posts while leaving others untouched", async ({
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

test("signs out and removes protected content from view", async ({ page }) => {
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

test("recovers from a failed protected request", async ({ page }) => {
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

test("signup tells the user when email confirmation is needed", async ({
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

test("mobile routes have no overflow or runtime errors", async ({ page }) => {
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
