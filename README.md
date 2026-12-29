# SideQuest — Assignment 7

A purple and cream campus connection app with shared Supabase authentication, profiles, saved people, and campus plans.

**Status: the [Render backend is live](https://sidequest-users-api.onrender.com/health), and the frontend production build is ready for Firebase project disc-project-5183a.** Firebase CLI authorization and frontend publication remain pending. Work is on hw-7, based on hw-6.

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

Create a local ignored .env.production from .env.production.example once the actual Render URL exists. It must contain the live HTTPS API URL, Supabase project URL, and publishable key. Vite reads import.meta.env; never put private service keys or database passwords in VITE_ values.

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

The live Render health check passed, both exact Firebase CORS preflights returned 204, anonymous profile access returned 401, and a different origin returned 403. The Firebase → Render → Supabase signed-in flow must still be verified after Firebase publication. Assignment 6's earlier hosted Supabase checks are preserved in the backend documentation and are not presented as proof of Assignment 7 deployment.
