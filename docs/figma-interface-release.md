# Final Figma interface release — January 1, 2027

## Published version

- Website: https://disc-project-5183a.web.app/
- Frontend submission: https://github.com/Sophia-code-createj/sidequest/tree/main
- Backend submission: https://github.com/Sophia-code-createj/users-api/tree/main
- Deployed application source: `8f77fa5dc11958cbcd70d9e4d1c77a5c00ffbcc9`.
- Firebase Hosting version: `a5ad9d0db6ab102c`.
- Release time: January 1, 2027, 13:42:04 UTC.
- Firebase CLI reported `Deploy complete` and `release complete`. This updates the existing site rather than creating a second application.

## What changed

The final Figma presentation now wraps the complete Assignment 7 application: purple and cream colors, the original “Good plans. Better company.” headline, natural campus copy, People/Quests navigation, horizontal filters, two-column people cards, shared navigation and footer, Saved, student profiles and My profile. Interests are filtered from the real joined API response. Existing interests are matched without case sensitivity in the editor.

Supabase sign-in and session storage, protected routes, real Render profile/post endpoints, ownership restrictions, private profile fields and account-scoped bookmarks remain in place. Profile names come from the actual account; the owner's existing hosted profile displays Sophia Jia. The supplied portrait is associated only with her existing profile. Backend runtime and database permissions were not changed for this release.

Library and Lakefill photos use smaller JPEG display copies, totaling 176,845 bytes instead of over 5 MB. Original photographs remain in the repository. The displayed subjects, card dimensions and layout are unchanged. Figma icons and licensed Inter fonts are hosted with the app.

Photo overrides and availability preferences are explicitly device-local for the account. Invitation records are local email drafts, and no message is sent automatically. They do not simulate a response or acceptance from another person.

## Verification

- All 42 browser tests passed after the interface and interest-selection changes. These cover login/logout, restored sessions, protected routes, profile/post behavior, account isolation and the new interface using local Auth/API fixtures.
- After adding the smaller photo files, the six focused Figma release tests passed again, including desktop layout, image decoding and responsive checks at 320, 390 and 768 pixels.
- Lint, all three production-configuration tests, the production build and Firebase Hosting emulator route/asset checks passed.
- [Live HTTP results](figma-interface-http-checks.json): seven application routes returned the exact published SPA index. The deployed JavaScript, CSS, icon, display photos and sampled font files returned 200 with the expected content types and matched the local production build byte for byte.
- In the owner's existing signed-in Chrome session, reloading the site preserved authentication. My profile loaded Sophia Jia's actual details, portrait and selected Film/Games interests. Only My profile had the active navigation state there.
- The real directory displayed five profiles. Selecting the `film` interest returned Sophia's profile. Saving Maya updated Saved to one person; the temporary bookmark was removed to restore the original zero saved people.
- Campus plans loaded the existing hosted post with its author and owner controls. A separate guest browser opening `/saved` redirected to `/login?next=%2Fsaved` with Sign in/Sign up navigation and the new interface.
- Both optimized campus photographs were confirmed fully loaded in the deployed browser. The library photo retains its 152 × 200 pixel display slot.
- Read-only API rechecks returned health 200 with `configured:true`, anonymous `/users/profiles` 401, and exact Firebase-origin CORS preflight 204. The final browser tab was left signed in on Discover, with five real profiles and the original zero bookmarks.

These live checks did not create, edit or delete production profiles or posts. Fixture tests do not prove every hosted database policy or a two-account production authorization flow. The original Assignment 7 live verification remains documented separately in the repository README. Render's free instance may take time to wake; the frontend allows up to 75 seconds for API requests and retains retry handling.
