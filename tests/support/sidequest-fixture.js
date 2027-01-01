export const api = "http://127.0.0.1:3001";
export const authUrl = "http://127.0.0.1:54321";
export const accountId = "11111111-1111-4111-8111-111111111111";
export const otherId = "22222222-2222-4222-8222-222222222222";
export const user = {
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
export const session = {
  access_token: `eyJhbGciOiJIUzI1NiJ9.${payload}.test-fixture`,
  refresh_token: "fixture-refresh",
  token_type: "bearer",
  expires_in: 3600,
  expires_at: 4102444800,
  user,
};
export const first = {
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
export const second = {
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

export async function fixtures(
  page,
  { signedIn = true, ownProfile = true } = {},
) {
  let activeSession = session;
  const authRequests = [];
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
    await page.addInitScript((value) => {
      if (!sessionStorage.getItem("sidequest-fixture-seeded")) {
        localStorage.setItem("sidequest-auth", JSON.stringify(value));
        sessionStorage.setItem("sidequest-fixture-seeded", "1");
      }
    }, session);
  await page.route(`${authUrl}/auth/v1/**`, (route) => {
    const path = route.request().url();
    authRequests.push({ path, method: route.request().method() });
    if (path.includes("/logout")) return route.fulfill({ status: 204 });
    if (path.includes("/token")) return route.fulfill({ json: activeSession });
    if (path.includes("/signup"))
      return route.fulfill({
        json: { user: activeSession.user, session: null },
      });
    return route.fulfill({ json: activeSession.user });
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
        auth_user_id: activeSession.user.id,
        email: activeSession.user.email,
        first_name: data.first_name,
        last_name: data.last_name,
        major: data.major,
        graduation_year: data.graduation_year,
        user_profiles: {
          id: method === "POST" ? 3 : id,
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
  return {
    writes,
    authRequests,
    switchAccount(nextSession) {
      activeSession = nextSession;
      const record = directory.find(
        (profile) => profile.auth_user_id === nextSession.user.id,
      );
      mine = record
        ? { ...structuredClone(record), email: nextSession.user.email }
        : null;
    },
  };
}

export function sessionFor(nextUser) {
  const value = Buffer.from(
    JSON.stringify({
      sub: nextUser.id,
      exp: 4102444800,
      role: "authenticated",
    }),
  ).toString("base64url");
  return {
    ...session,
    user: nextUser,
    access_token: `eyJhbGciOiJIUzI1NiJ9.${value}.test-fixture`,
    refresh_token: `fixture-refresh-${nextUser.id}`,
  };
}
