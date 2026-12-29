# SideQuest — Assignment 7

A purple and cream campus connection app with shared Supabase authentication, profiles, saved people, and campus plans.

**Status: Assignment 7's core requirements are implemented and verified on the live [Firebase frontend](https://disc-project-5183a.web.app) and [Render backend](https://sidequest-users-api.onrender.com/health).** Both releases succeeded on December 29, 2026. Authenticated data loading, saved people, session restoration, sign-out, protected routes, and production CORS passed live checks. Work is on hw-7, based on hw-6.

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

The live Render health check passed, both exact Firebase CORS preflights returned 204, anonymous profile access returned 401, and a different origin returned 403. On Firebase, /, /saved, /my-profile, /students/5, and /login returned 200 with the exact deployed SPA index. The JavaScript asset returned 200 with the correct MIME type, matched the local release, and included the real Render API URL. The production guest correctly reached the sign-in page and saw Sign in/Sign up navigation.

The owner signed into the production origin, and the Firebase → Render → Supabase flow loaded five joined student profiles. Chrome's Network panel confirmed 200 responses from the real /users/profiles and /users/me endpoints. Searching Maya returned one result, her detail page loaded, and saving her showed one person on Saved. Reloading Saved preserved both the session and the bookmark. My profile loaded the existing owned profile, and Campus plans displayed the existing post with its author. The temporary bookmark was removed to restore the original zero saved people.

Sign-out returned to the login page, removed protected content, and restored Sign in/Sign up navigation. Opening /my-profile directly while signed out redirected to /login?next=%2Fmy-profile. These production checks supplement the automated and Assignment 6 validation; no profile or post data was changed during this final pass.

Render's free service can sleep when idle, so an initial API request may be slow and require the page's retry action.
