# Assignment 7 deployment checklist

The combined submission source is on `main` in both repositories; `hw-7` retains the original assignment checkpoint. Render and Firebase Hosting are live. The frontend now includes the final Figma interface while preserving Assignment 7 authentication and API integration. See the [current interface release record](figma-interface-release.md).

## Current deployment status — December 29, 2026

- Firebase project: disc-project-5183a. Published frontend: https://disc-project-5183a.web.app . The CLI reported Deploy complete and release complete.
- Render API: https://sidequest-users-api.onrender.com . Render reports Deploy succeeded | Live for ce5abeb.
- Live checks passed: health 200/configured:true; anonymous profiles 401; both exact Firebase preflights 204; a different origin 403.
- The actual Render URL is in the ignored .env.production; npm run build:production passed. .firebaserc selects the existing Firebase project and remains ignored.
- Supabase Site URL and both Firebase /login redirects were saved, alongside localhost/127.0.0.1 port-5173 login redirects.
- Firebase CLI login succeeded after restarting the failed OAuth flow with a new session. No authorization codes or account tokens were added to either repository.
- Live Firebase checks passed: /, /saved, /my-profile, /students/5, and /login each returned 200 with the exact SPA index. The deployed JavaScript returned 200 with a JavaScript content type, matched the local build, and included the real Render API URL.
- In Chrome, opening the protected home page as a guest redirected to /login?next=%2F and displayed the sign-in form, Sign in/Sign up links, shared navigation, and footer. No application console errors were observed.
- Authenticated production verification passed after the owner signed in: five joined profiles loaded, searching Maya returned one result, her detail page opened, and My profile loaded the existing owned profile. Network requests to the actual Render /users/profiles and /users/me endpoints returned 200.
- Saving Maya updated Saved to one person. Reloading /saved preserved the session and bookmark. Campus plans loaded the existing post with its author. The temporary bookmark was then removed, restoring the original zero saved people; existing profile/post data was preserved.
- Sign-out removed protected content and restored guest navigation. Directly opening /my-profile while signed out redirected to /login?next=%2Fmy-profile. The browser was left signed out after this verification.
- Assignment 7's core implementation, deployment, and live verification are complete. The following sections serve as the repeatable deployment guide. The Free Render instance may take time to wake after inactivity; the UI offers retry on request failure.

## 1. Create the hosting accounts

- Open https://console.firebase.google.com/ and create a Firebase project named SideQuest on the free Spark plan. Record its actual project ID. Analytics is optional for this assignment.
- Create/sign into https://dashboard.render.com/. The Render connection in ChatGPT can then authorize service creation.
- Complete account terms, Google consent, or any credential entry yourself. Do not share passwords or account tokens in chat.

## 2. Deploy the backend first

Backend repository: https://github.com/Sophia-code-createj/users-api/tree/hw-7

Use the committed render.yaml Blueprint, or create a Node Web Service with these exact settings:

| Setting | Value |
| --- | --- |
| Branch | hw-7 |
| Root directory | repository root |
| Build command | npm ci --omit=dev |
| Start command | npm start |
| Plan | Free |
| Health check | /health |
| NODE_ENV | production |
| NODE_VERSION | 22 |
| SUPABASE_URL | Existing project URL |
| SUPABASE_PUBLISHABLE_KEY | Existing publishable key |
| CLIENT_ORIGINS | Both exact Firebase origins, separated by a comma |

Example origin format: https://PROJECT_ID.web.app,https://PROJECT_ID.firebaseapp.com . Replace PROJECT_ID; do not include paths, trailing slashes, spaces inside an origin, or a wildcard. The server reads Render's PORT and binds to 0.0.0.0.

Use the existing Supabase project. Do not provision another database or upload the old local PostgreSQL password. Those PG variables are only for local legacy scripts/tests.

Wait for Render's deploy log to show successful startup, then record its actual HTTPS URL. Check GET /health returns 200/configured:true and an anonymous GET /users/profiles returns 401. Health only confirms API/configuration startup, not a live database query.

[Render Express guide](https://render.com/docs/deploy-node-express-app) · [Render port binding](https://render.com/docs/web-services#port-binding)

## 3. Configure and publish the frontend

In /Users/sophia/Desktop/extra/disc-app create the ignored .env.production from .env.production.example:

```dotenv
VITE_API_URL=https://ACTUAL_SERVICE.onrender.com
VITE_SUPABASE_URL=https://nvopnbrmqcugbyzatumm.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_EXISTING_PUBLISHABLE_KEY
```

Replace the placeholders. Copy the publishable key from your existing local .env; use no private keys.

Authenticate the Firebase CLI locally:

```sh
cd /Users/sophia/Desktop/extra/disc-app
npx --yes firebase-tools@16.0.1 login
```

Complete Google sign-in and consent yourself. The CLI stores authorization locally; do not copy its tokens into source files or chat.

Then deploy to the actual project ID:

```sh
npm run deploy:hosting -- --project YOUR_FIREBASE_PROJECT_ID
```

The script validates production configuration, builds dist, and publishes only Hosting. firebase.json already provides the React SPA rewrite, so do not overwrite it by repeating firebase init hosting.

Keep .env.production and .firebaserc out of Git. The frontend uses the existing Supabase Auth provider; it does not need Firebase Auth, Functions, or Firestore.

[Firebase CLI login](https://firebase.google.com/docs/cli) · [Firebase Hosting](https://firebase.google.com/docs/hosting/quickstart)

## 4. Add the live Supabase Auth redirects

In the existing Supabase project's Authentication → URL Configuration:

- Set Site URL to the actual https://PROJECT_ID.web.app.
- Add https://PROJECT_ID.web.app/login and https://PROJECT_ID.firebaseapp.com/login to Redirect URLs.
- Retain the localhost/127.0.0.1 login URLs if you still use local development.
- Keep email confirmation enabled.

The AuthProvider uses the current website origin for signup confirmation. The live Firebase login URL therefore must be allowed.

## 5. Verify the deployed application

- Both Firebase home and direct /saved or /my-profile requests return the SPA, rather than Firebase 404.
- A guest sees Sign in and Sign up; private routes redirect to login.
- Sign in with the existing SideQuest account. The live Render API must load the hosted profiles and joined biographies.
- Check saved people, My profile, and Campus plans.
- Refresh a nested route and confirm the session restores.
- Sign out and confirm protected content disappears.
- Confirm the network requests use the actual Render URL, HTTPS, and the current user's bearer session.
- A CORS preflight from either configured Firebase origin succeeds; a different origin is rejected.
- Record the actual Firebase URL, Render URL, relevant deploy logs, and screenshots in both hw-7 PRs.

If a deploy fails, inspect its log. Typical causes for this project are an empty backend main branch being selected instead of hw-7, a missing environment variable, an incorrect API URL in the Vite production build, a trailing slash in CLIENT_ORIGINS, or missing Supabase redirects. Never solve these by exposing service keys or disabling authentication.
