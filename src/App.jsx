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
import { ErrorState, LoadingState } from "./components/Shared";
import "./App.css";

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
      pathname === "/"
        ? "Discover"
        : pathname === "/saved"
          ? "Saved"
          : pathname === "/my-profile"
            ? "My profile"
            : pathname === "/quests"
              ? "Quests"
              : pathname.startsWith("/students/")
                ? "Student profile"
                : "Page not found";
    document.title = `${page} · SideQuest`;
    window.scrollTo(0, 0);
    document.querySelector("main")?.focus({ preventScroll: true });
  }, [pathname]);
  return null;
}

function SiteApp() {
  const { user } = useAuth();
  const resource = useStudents(user?.id || "");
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
              />,
            )}
          />
          <Route path="/my-profile" element={protectedPage(profilePage())} />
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
  return <SiteApp key={user?.id || "signed-out"} />;
}
