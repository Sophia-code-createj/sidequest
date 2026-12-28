# SideQuest

Good plans. Better company. A React app for meeting Northwestern students and making small campus plans, with a purple and cream interface and responsive profile cards.

## Run locally

Use a current Node.js version supported by Vite 8 (this project was verified with Node 26).

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite, usually http://localhost:5173.

```sh
npm run build  # Production build in dist/
npm run lint   # React and JavaScript checks
npm test       # Browser regression tests; requires Google Chrome
```

The browser tests use isolated fixtures and never modify the workshop database. For a live check, run the app normally and open Discover and a student profile.

## Assignment 4

All Assignment 4 work is on `hw-4`, branched from the completed `hw-3`. `main` and `hw-3` retain their earlier commits.

| Requirement                             | Implementation                                                                                                                           |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Add pages using `react-router-dom`      | `BrowserRouter` in `src/main.jsx`, route definitions in `src/App.jsx`, and `Link` / `NavLink` for navigation                             |
| Fetch all users and display their cards | `getAllUsers()` in `src/api/users.js`; state and mount effect in `src/hooks/useStudents.js`; cards mapped in `src/pages/BrowsePages.jsx` |
| Store the API response in React state   | The `users` state is populated when the request completes                                                                                |
| Avoid fetching on every render          | The directory effect runs on mount or explicit Retry; filtering and saving use the loaded array                                          |
| Additional: retrieve individual users   | `/students/:id` reads `useParams()` and calls `getUserByID()`                                                                            |
| Additional: loading and failure states  | Loading indicator, empty states, HTTP/network/malformed-response errors, timeout and Retry                                               |
| Additional: more pages                  | Discover, Quests, Saved, Student profile, and My profile                                                                                 |

### Routes and features

| URL                  | Behavior                                                                                        |
| -------------------- | ----------------------------------------------------------------------------------------------- |
| `/`                  | Live student directory; search name/major/bio, filter by major and graduation year, save people |
| `/quests`            | Local campus activity ideas, independent from the users API                                     |
| `/saved`             | Saved API profiles with search and filters                                                      |
| `/saved?view=quests` | Saved activity ideas                                                                            |
| `/students/:id`      | Fetch one profile; save/unsave and open an email draft                                          |
| `/my-profile`        | Edit and save a personal profile draft on this device                                           |
| Any unknown path     | Friendly page-not-found view                                                                    |

Search filters are stored in query parameters, so refresh and shared URLs keep the same filters. Saved people, saved ideas, and the personal draft use separate localStorage keys, with validation and an in-memory fallback if storage is unavailable. Navigation uses real URLs and supports browser Back/Forward. Labels, visible keyboard focus, a skip link, status messages, and reduced-motion styles support accessible use.

### The workshop API

Base URL: https://disc-assignment-5-users-api-aq7m.onrender.com

- `GET /api/users` → `getAllUsers({ signal })`
- `GET /api/users/:id` → `getUserByID(id, { signal })`

The app reads the actual `firstName`, `lastName`, `bio`, `major`, `graduationYear`, and `email` fields. Numeric graduation years are normalized to strings for filtering. It uses initials avatars and does not assign made-up interests, availability, or quests to API users.

The Render service can take up to five minutes to wake up, as described in the assignment. Requests allow 310 seconds, show a loading explanation, and can be retried after failure. Effects cancel abandoned requests to prevent stale results from replacing the current page.

This assignment implements the required read operations plus individual profiles. The optional shared-database create/update/delete operations and authentication are not implemented. **My profile is explicitly a local draft**, not an account or a published API profile. “Say hello by email” opens your email composer; it does not send a message automatically. Workshop contact addresses may be sample data.

### Reading the code

1. `src/main.jsx` wraps the app in `BrowserRouter`.
2. `src/App.jsx` owns shared saved state and matches the URL to a page.
3. `src/hooks/useStudents.js` requests the directory once and stores loading, error, and user state.
4. `src/api/users.js` makes `fetch` requests, checks responses, and normalizes records.
5. `src/pages/` renders the directory, profile details, saved items, and local draft.
6. `src/components/Shared.jsx` contains the reusable navigation, cards, avatars, and feedback states.

For example: selecting a student follows a `Link` to `/students/2`; React Router supplies `2` through `useParams`; the profile effect calls `getUserByID('2')`; the returned record updates state and renders the profile.

### Verification and submission

Browser tests cover filtering without refetch loops, URL persistence, saved items across refreshes, individual profile requests, browser history, failed-request recovery, loading/empty/malformed responses, 404 pages, local drafts, unavailable storage, keyboard use, and mobile overflow.

Submit the `hw-4` pull request according to your course's submission form. The PR compares `hw-4` against `hw-3`, so reviewers see Assignment 4 changes separately. Keep it open for review.

### Hosting later

`BrowserRouter` needs the host to serve `index.html` for direct visits to routes such as `/students/2`. Vite's local server already supports this. When deploying to a static host, configure its SPA history fallback. No API secret or `.env` file is required for this workshop service.
