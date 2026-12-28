# SideQuest

Good plans. Better company. A React app for Northwestern campus connections, with purple and cream styling, responsive profile cards, real routes, and a PostgreSQL-backed directory.

## Assignment 5: run both projects

Backend repository: [users-api, hw-5](https://github.com/Sophia-code-createj/users-api/tree/hw-5).

First start Docker Desktop, then run these commands in the **backend** folder:

```sh
npm ci
npm run setup:env
npm run db:up
npm run db:init
npm run db:seed
npm run dev
```

Keep that terminal running. In a separate terminal in this **frontend** folder:

```sh
npm ci
cp .env.example .env
npm run dev
```

Open the Vite URL, usually http://localhost:5173. The API runs at http://127.0.0.1:3001/users and stores users in PostgreSQL. The backend README explains database setup and persistence.

The frontend `.env` contains only the public URL:

```dotenv
VITE_API_URL=http://127.0.0.1:3001
```

Vite reads browser configuration with `import.meta.env`, rather than Node's `process.env`. **Never store database passwords or private keys in a `VITE_` variable**, because those values are exposed to the browser. Database credentials belong only in the backend's ignored `.env`, accessed through `process.env`. Both repositories commit `.env.example` placeholders and ignore actual `.env` files.

## Features

| Route                | Behavior                                                                                               |
| -------------------- | ------------------------------------------------------------------------------------------------------ |
| `/`                  | Retrieve users from our own `GET /users`; search name/major/bio and filter by major or graduation year |
| `/students/:id`      | Retrieve one PostgreSQL profile; save it, open an email draft, edit, or delete after confirmation      |
| `/my-profile`        | Create a real database profile, or edit the last profile created/edited in this browser                |
| `/my-profile?new=1`  | Create another profile                                                                                 |
| `/students/:id/edit` | Load and update a profile through `PUT /users/:id`                                                     |
| `/saved`             | Saved profiles from the local database                                                                 |
| `/quests`            | Local activity ideas to help start a plan                                                              |
| `/saved?view=quests` | Saved activity ideas                                                                                   |

Profile creation uses POST; editing uses PUT; deletion uses DELETE and removes the profile from saved state too. Required fields, duplicate emails, network failures, and missing profiles have visible feedback. Search filters survive refresh through URL parameters. People/quest saves use separate browser storage keys. Assignment 4 saves and drafts are preserved under their older keys and are not confused with IDs from the new local database.

This is the local CRUD assignment. The remembered profile ID is a convenience, not authentication, and the local directory permits editing/deleting its profiles. Sign-in, access controls, and public deployment are not included. Email links open a composer and do not send automatically; seeded contact addresses are fictional examples.

## Checks

```sh
npm run build
npm run lint
npm test
```

Playwright tests require Google Chrome. The regular browser suite mocks only the **local** API and covers filtering, URL persistence, saved items, detail requests, request failures, malformed responses, 404s, CRUD forms, duplicate-email recovery, delete confirmation, storage failures, keyboard access, and mobile layout.

The opt-in real-database browser test requires the backend and database to be running:

```sh
RUN_LIVE_API=1 npm test -- tests/live-api.spec.js
```

It creates a uniquely named test profile through the UI, checks persistence after refresh, edits it, and deletes only that test profile. API integration tests live in the backend repository and use an isolated temporary PostgreSQL schema.

Verified locally: production build and lint pass, all 10 regular browser tests pass, the opt-in real-PostgreSQL browser test passes, and the backend's 8 test checks pass. The local directory contains four seeded profiles after test cleanup.

## Code map

- `src/main.jsx`: `BrowserRouter`.
- `src/App.jsx`: routes, shared saves, remembered profile ID, and refresh after mutations.
- `src/api/users.js`: `fetch` helpers for our `/users` endpoints; maps PostgreSQL snake_case fields to React camelCase.
- `src/hooks/useStudents.js`: fetched users in state, mount effect, cancellation, and explicit refresh.
- `src/pages/BrowsePages.jsx`: directory, filters, saved items, and quests.
- `src/pages/ProfilePages.jsx`: individual profile and delete confirmation.
- `src/pages/ProfileEditor.jsx`: create and edit forms connected to the API.
- `src/components/Shared.jsx`: navigation, cards, avatars, and status messages.

For example: creating a profile sends snake_case JSON to `POST /users`; Express validates it and inserts a PostgreSQL row; the returned profile refreshes the directory and opens `/students/:id`.

## Branches and submission

Assignment 4 was merged into `main` before branching `hw-5`. Frontend Assignment 5 work is on `hw-5`; backend Assignment 5 work is in the separate API repository's `hw-5`, with no code files on its `main`. Earlier assignments remain available on `hw-3` and `hw-4`.

For later static hosting, configure an SPA fallback to `index.html` so direct visits to `/students/:id` work. The API URL can then be changed through `VITE_API_URL`; no database credentials belong in the browser build.
