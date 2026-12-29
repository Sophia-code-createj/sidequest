# SideQuest — Assignment 6

A purple and cream campus connection app with profiles, saved people, small activity ideas, Supabase sign-in, and a campus plans feed.

**Status: Assignment 6 is implemented and the main hosted flows are verified.** Real Supabase sign-in, joined profile browsing, profile creation/editing, and a campus post with its author work. Auth redirect review and submission screenshots remain pending. Browser fixtures are used only by automated tests; the app does not simulate a signed-in account or directory in normal use.

Assignment 6 is on `hw-6`, branched from `hw-5`. The earlier PostgreSQL CRUD implementation remains available on `hw-5`.

## Setup

Backend: [users-api, hw-6](https://github.com/Sophia-code-createj/users-api/tree/hw-6). Follow its [Supabase setup checklist](https://github.com/Sophia-code-createj/users-api/blob/hw-6/docs/assignment-6-setup.md) to create/select the project, apply the migration, and enable email/password Auth.

In this frontend's ignored `.env`:

```dotenv
VITE_API_URL=http://127.0.0.1:3001
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
```

Fill the last two values with the project's URL and **publishable** key, then run:

```sh
npm ci
npm run dev
```

Start the backend in a separate terminal with `npm run dev`. Configure the Supabase Site URL and allowed redirects for `http://localhost:5173/login` and `http://127.0.0.1:5173/login`. Create an account, confirm the email if required, and sign in.

Only public configuration belongs in `VITE_` variables. Never put database passwords or service-role/secret keys there. Vite reads these variables through `import.meta.env` and includes their values in the browser build. The backend also uses the publishable key plus the current user's token, preserving database policies.

## Features and routes

| Route | Behavior |
| --- | --- |
| `/login` | Supabase email/password sign-in |
| `/login?mode=signup` | Signup and email-confirmation feedback |
| `/` | Authenticated directory from `GET /users/profiles`, showing joined biography/interests; search and major/year filters |
| `/saved` | Saved profiles, scoped to the signed-in account |
| `/my-profile` | Create/edit the profile belonging to the actual Auth account |
| `/students/:id` | View a profile and optional shared contact email; owner/admin delete controls |
| `/students/:id/edit` | Owner-only editing, including a private optional birthday |
| `/posts` | Signed-in plans feed with author names; post a plan and remove own posts |
| `/quests` | Public local activity ideas, independent of user-generated posts |

The server verifies the token with Supabase Auth. Hiding edit controls in React is only a convenience: database policies and RPC checks also enforce ownership. User-editable metadata does not grant admin rights. Login email and date of birth are excluded from the directory at the database privilege level. The shared contact email is optional and explicitly marked as visible to signed-in students.

When signing out or changing accounts, the app remounts account-specific state. Saved people and ideas use separate, account-scoped storage keys. A remembered browser ID is no longer treated as ownership.

## Checks and limits of the results

```sh
npm run build
npm run lint
npm test
```

All 10 Playwright browser tests passed locally. They cover login redirects, session headers, joined fields, filters/saves, private profile editing, blocked cross-account controls, posts, sign-out, failed-request recovery, signup confirmation, and mobile overflow. They use an isolated Vite server on port 5174 with explicit local Auth/API HTTP fixtures; they do not access a hosted project.

The backend passed 8 HTTP/SDK checks and 7 real local PostgreSQL migration/RLS/privacy checks. Real browser checks separately verified the hosted directory, creating and reopening the SideQuest Demo profile, editing its biography, and publishing a demonstration campus post with its joined author. Anonymous and invalid-session requests are denied. Destructive delete/admin/private-column cases were tested locally; the dedicated automated cloud command has not been run with a test account. Run the backend's `npm run test:supabase` with a dedicated confirmed account in its ignored `.env` when needed.

## Code map

- `src/auth/`: session provider and route guards.
- `src/lib/supabase.js`: browser Supabase client and token access.
- `src/api/users.js`: authenticated joined profile requests and private-owner profile API.
- `src/api/posts.js`: authenticated plans requests.
- `src/pages/LoginPage.jsx`: sign-in/signup.
- `src/pages/ProfileEditor.jsx`: own profile with interests, contact email and private birthday.
- `src/pages/PostsPage.jsx`: plans feed and author controls.
- `src/App.jsx`: routes and account-scoped state.

When deploying later, configure an SPA history fallback, set the API URL, and add the deployed login URL to Supabase's redirect allowlist. Restart/rebuild after changing Vite environment values.

The Assignment 6 submission PR targets `main`. The hosted connection and main application flows are verified; keep it as a draft until Auth redirect review and the required Supabase schema screenshots are complete. The backend repository contains the remaining submission checklist.
