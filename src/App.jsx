import { useEffect, useState } from "react";
import { Link, Route, Routes, useLocation } from "react-router-dom";
import { EmptyState, Footer, NavBar } from "./components/Shared";
import { DiscoverPage, QuestsPage, SavedPage } from "./pages/BrowsePages";
import { StudentProfilePage } from "./pages/ProfilePages";
import { MyProfilePage, EditProfilePage } from "./pages/ProfileEditor";
import useStudents from "./hooks/useStudents";
import useStoredState from "./hooks/useStoredState";
import { quests } from "./data/quests";
import { RequireAuth } from "./auth/AuthContext";
import { useAuth } from "./auth/context";
import { getMyProfile } from "./api/users";
import LoginPage from "./pages/LoginPage";
import PostsPage from "./pages/PostsPage";
import InvitesPage from "./pages/InvitesPage";
import { AppearanceProvider } from "./profile/AppearanceContext";
import { ErrorState, LoadingState } from "./components/Shared";
import "./App.css";
import "./A7.css";

const validPersonIds = (value) =>
  Array.isArray(value) &&
  value.every((id) => typeof id === "string" && /^\d+$/.test(id)) &&
  new Set(value).size === value.length;
const validQuestIds = (value) =>
  Array.isArray(value) &&
  value.every((id) => quests.some((quest) => quest.id === id)) &&
  new Set(value).size === value.length;

function RouteEffects() {
  const { pathname } = useLocation();
  useEffect(() => {
    const page =
      {
        "/": "Discover",
        "/login": "Sign in",
        "/posts": "Campus plans",
        "/invites": "Invites",
        "/saved": "Saved",
        "/my-profile": "My profile",
        "/quests": "Quests",
      }[pathname] ||
      (pathname.startsWith("/students/")
        ? "Student profile"
        : "Page not found");
    document.title = `${page} · SideQuest`;
    window.scrollTo(0, 0);
    document.querySelector("main")?.focus({ preventScroll: true });
  }, [pathname]);
  return null;
}

function SiteApp() {
  const { user } = useAuth();
  const resource = useStudents(user?.id || "");
  const [inviteDrafts, setInviteDrafts] = useStoredState(
    `sidequest-invite-drafts-${user?.id || "guest"}`,
    [],
    (value) =>
      Array.isArray(value) &&
      value.every(
        (item) =>
          item &&
          /^\d+$/.test(item.id) &&
          ["name", "email", "note"].every(
            (key) => typeof item[key] === "string",
          ) &&
          item.note.length <= 500,
      ),
  );
  const startInvite = (person) =>
    setInviteDrafts((current) =>
      current.some((draft) => draft.id === person.id)
        ? current
        : [
            ...current,
            {
              id: person.id,
              name: person.name,
              email: person.contactEmail || "",
              note: `Hi ${person.firstName || person.name}, want to grab coffee or take a walk after class?`,
            },
          ],
    );
  const [myProfile, setMyProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(Boolean(user));
  const [profileError, setProfileError] = useState("");
  const [profileAttempt, setProfileAttempt] = useState(0);
  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    getMyProfile({ signal: controller.signal })
      .then((profile) => {
        if (!controller.signal.aborted) setMyProfile(profile);
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setProfileError(failure.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setProfileLoading(false);
      });
    return () => controller.abort();
  }, [user, profileAttempt]);
  // Saved IDs are scoped to the actual signed-in account, not shared browser identity.
  const [savedIds, setSavedIds] = useStoredState(
    `sidequest-people-${user?.id || "guest"}`,
    [],
    validPersonIds,
  );
  const [savedQuestIds, setSavedQuestIds] = useStoredState(
    `sidequest-quests-${user?.id || "guest"}`,
    [],
    validQuestIds,
  );
  const togglePerson = (id) =>
    setSavedIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  const toggleQuest = (id) =>
    setSavedQuestIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  function profileSaved(person) {
    setMyProfile(person);
    resource.retry();
  }
  function profileDeleted(id) {
    setSavedIds((current) => current.filter((savedId) => savedId !== id));
    if (myProfile?.id === id) setMyProfile(null);
    resource.retry();
  }
  const peopleProps = { resource, savedIds, onToggleSave: togglePerson };
  const questProps = { savedQuestIds, onToggleQuest: toggleQuest };
  const protectedPage = (page) => <RequireAuth>{page}</RequireAuth>;
  const profilePage = (editing = false) =>
    profileLoading ? (
      <div className="content-section top-section">
        <LoadingState detail />
      </div>
    ) : profileError ? (
      <div className="content-section top-section">
        <ErrorState
          message={profileError}
          onRetry={() => {
            setProfileError("");
            setProfileLoading(true);
            setProfileAttempt((value) => value + 1);
          }}
        />
      </div>
    ) : editing ? (
      <EditProfilePage profileId={myProfile?.id || ""} onSaved={profileSaved} />
    ) : (
      <MyProfilePage profileId={myProfile?.id || ""} onSaved={profileSaved} />
    );

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <NavBar savedCount={savedIds.length} />
      <RouteEffects />
      <main id="main-content" tabIndex={-1}>
        <Routes>
          <Route
            path="/"
            element={protectedPage(<DiscoverPage {...peopleProps} />)}
          />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/quests" element={<QuestsPage {...questProps} />} />
          <Route
            path="/saved"
            element={protectedPage(
              <SavedPage {...peopleProps} {...questProps} />,
            )}
          />
          <Route
            path="/students/:id"
            element={protectedPage(
              <StudentProfilePage
                savedIds={savedIds}
                onToggleSave={togglePerson}
                onDeleted={profileDeleted}
                onStartInvite={startInvite}
              />,
            )}
          />
          <Route path="/my-profile" element={protectedPage(profilePage())} />
          <Route
            path="/invites"
            element={protectedPage(
              <InvitesPage
                drafts={inviteDrafts}
                onUpdateDraft={(id, note) =>
                  setInviteDrafts((current) =>
                    current.map((draft) =>
                      draft.id === id ? { ...draft, note } : draft,
                    ),
                  )
                }
                onRemoveDraft={(id) =>
                  setInviteDrafts((current) =>
                    current.filter((draft) => draft.id !== id),
                  )
                }
              />,
            )}
          />
          <Route
            path="/students/:id/edit"
            element={protectedPage(profilePage(true))}
          />
          <Route
            path="/posts"
            element={protectedPage(<PostsPage myProfile={myProfile} />)}
          />
          <Route
            path="*"
            element={
              <div className="content-section top-section">
                <EmptyState
                  title="This quest took a wrong turn."
                  action={
                    <Link className="primary-button" to="/">
                      Back to Discover
                    </Link>
                  }
                >
                  We couldn’t find that page. There are still plenty of people
                  to meet.
                </EmptyState>
              </div>
            }
          />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  const { user } = useAuth();
  return (
    <AppearanceProvider
      key={user?.id || "signed-out"}
      accountId={user?.id || "guest"}
    >
      <SiteApp />
    </AppearanceProvider>
  );
}
