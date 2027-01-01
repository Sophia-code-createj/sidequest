# SideQuest — Assignment 7

A purple and cream campus connection app with shared Supabase authentication, profiles, saved people, and campus plans.

## Final Figma interface release

The `main` branch combines Assignments 3–7 with the revised SideQuest interface: the original “Good plans. Better company.” headline, natural campus copy, centered People/Quests controls, horizontal filters, two-column people cards, shared navigation/footer and the owner's campus photographs. The existing Firebase address remains [disc-project-5183a.web.app](https://disc-project-5183a.web.app/).

The complete Assignment 7 application is retained: Supabase authentication and session restoration, protected routes, the real Render API, account-scoped bookmarks, owned profile editing/deletion and author-linked campus posts. Names and profile details come from the actual signed-in account. The supplied Sophia portrait is associated only with her existing directory profile; other students keep their own initials.

The new Interest filter uses the interests returned by the joined API. Major and graduation-year filters remain available. The profile editor still saves real public/private fields through the API and supports up to eight interests. Optional photo overrides and availability preferences are clearly marked as device-local and scoped to the account. Invites are account-local email drafts; opening a mail composer does not send an email automatically or simulate another student's acceptance.

Figma-exported icons, original campus photographs and licensed Inter fonts are served locally by Hosting. Existing homework branches preserve their checkpoints; the combined source for submission is [public main](https://github.com/Sophia-code-createj/sidequest/tree/main). Backend source is in the separate [users-api main](https://github.com/Sophia-code-createj/users-api/tree/main).

Release checks: 42 browser tests passed, including sign-in/out, session restoration, protected pages, owned profile CRUD, campus posts, account isolation and the new Figma views. The three production-configuration tests and Firebase Hosting emulator route/asset checks also passed. The API wait limit accommodates a sleeping free Render instance. The original authentication code, public Supabase configuration and backend endpoints are retained.

**Status: the latest Figma interface is published on the [Firebase frontend](https://disc-project-5183a.web.app), with Assignment 7 authentication and the existing [Render backend](https://sidequest-users-api.onrender.com/health) retained.** Submit the combined `main` branches linked above. See the [interface release record](docs/figma-interface-release.md) for the current checks and their limits. The original Assignment 7 deployment succeeded on December 29, 2026; the homework branches preserve those checkpoints.

## Shared authentication

AuthProvider wraps the application in src/main.jsx. It owns session state and exposes user, isLoggedIn, loading, login, signUp, and signOut through AuthContext. Navbar, login/signup, and RequireAuth consume useAuth() instead of receiving authentication props.

Guests see Sign in and Sign up links. Signed-in students see My profile and Sign out. Protected routes redirect guests to /login while preserving a safe internal return path. The provider subscribes to real Supabase session events, so sign-out removes private application state.

Server and database authorization still apply independently of the React UI.

## Local development

```sh
npm ci
npm run dev
```

The ignored .env contains the existing local API and Supabase public configuration. Start the backend from its hw-7 branch in a second terminal with npm run dev.

## Firebase Hosting

[Follow the deployment checklist](docs/assignment-7-deployment.md).

firebase.json publishes only dist and rewrites client routes to index.html, so reloading /saved, /my-profile or /students/5 works on Hosting. This is Firebase Hosting for a static Vite app; Firebase App Hosting and a second authentication system are not needed. [Firebase Hosting configuration](https://firebase.google.com/docs/hosting/full-config).

The local ignored .env.production contains the live HTTPS Render API URL, Supabase project URL, and publishable key. On another machine, create this file from .env.production.example. Vite reads import.meta.env; never put private service keys or database passwords in VITE_ values.

```sh
npm run build:production
npm run deploy:hosting -- --project disc-project-5183a
```

The production build check rejects localhost API URLs, placeholder values, and a secret key in the publishable-key field. It prints configuration errors without displaying credential values. The normal npm run build remains available for local checks.

## Checks

```sh
npm run lint
npm run build
npm run test:config
npm run test:hosting
npm test -- --workers=3
```

Browser fixtures cover shared login/signup, guest/member navigation, protected pages, account-scoped saved data, profile/post flows, sign-out, and mobile layout. They use a separate local test server and explicit Auth/API fixtures.

The real Firebase Hosting emulator also passed four direct SPA route checks and the built JavaScript asset check. It runs locally with a demo project on port 5008 and does not deploy anything.

### Original Assignment 7 live checks — December 29, 2026

The live Render health check passed, both exact Firebase CORS preflights returned 204, anonymous profile access returned 401, and a different origin returned 403. On Firebase, /, /saved, /my-profile, /students/5, and /login returned 200 with the exact deployed SPA index. The JavaScript asset returned 200 with the correct MIME type, matched the local release, and included the real Render API URL. The production guest correctly reached the sign-in page and saw Sign in/Sign up navigation.

The owner signed into the production origin, and the Firebase → Render → Supabase flow loaded five joined student profiles. Chrome's Network panel confirmed 200 responses from the real /users/profiles and /users/me endpoints. Searching Maya returned one result, her detail page loaded, and saving her showed one person on Saved. Reloading Saved preserved both the session and the bookmark. My profile loaded the existing owned profile, and Campus plans displayed the existing post with its author. The temporary bookmark was removed to restore the original zero saved people.

Sign-out returned to the login page, removed protected content, and restored Sign in/Sign up navigation. Opening /my-profile directly while signed out redirected to /login?next=%2Fmy-profile. These production checks supplement the automated and Assignment 6 validation; no profile or post data was changed during this final pass.

Render's free service can sleep when idle, so an initial API request may be slow and require the page's retry action.
