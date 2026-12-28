import { useEffect } from "react";
import { Link, Route, Routes, useLocation } from "react-router-dom";
import { EmptyState, Footer, NavBar } from "./components/Shared";
import { DiscoverPage, QuestsPage, SavedPage } from "./pages/BrowsePages";
import { StudentProfilePage } from "./pages/ProfilePages";
import { MyProfilePage, EditProfilePage } from "./pages/ProfileEditor";
import useStudents from "./hooks/useStudents";
import useStoredState from "./hooks/useStoredState";
import { quests } from "./data/quests";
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

export default function App() {
  const resource = useStudents();
  // Local PostgreSQL IDs are separate from the previous shared workshop directory.
  const [savedIds, setSavedIds] = useStoredState(
    "sidequest-local-saved-people-v1",
    [],
    validPersonIds,
  );
  const [savedQuestIds, setSavedQuestIds] = useStoredState(
    "sidequest-saved-quests-v1",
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
  const [myProfileId, setMyProfileId] = useStoredState(
    "sidequest-local-profile-id-v1",
    "",
    (value) => typeof value === "string" && /^\d*$/.test(value),
  );
  function profileSaved(person) {
    setMyProfileId(person.id);
    resource.retry();
  }
  function profileDeleted(id) {
    setSavedIds((current) => current.filter((savedId) => savedId !== id));
    if (myProfileId === id) setMyProfileId("");
    resource.retry();
  }
  const peopleProps = { resource, savedIds, onToggleSave: togglePerson };
  const questProps = { savedQuestIds, onToggleQuest: toggleQuest };

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <NavBar savedCount={savedIds.length} />
      <RouteEffects />
      <main id="main-content" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<DiscoverPage {...peopleProps} />} />
          <Route path="/quests" element={<QuestsPage {...questProps} />} />
          <Route
            path="/saved"
            element={<SavedPage {...peopleProps} {...questProps} />}
          />
          <Route
            path="/students/:id"
            element={
              <StudentProfilePage
                savedIds={savedIds}
                onToggleSave={togglePerson}
                onDeleted={profileDeleted}
              />
            }
          />
          <Route
            path="/my-profile"
            element={
              <MyProfilePage profileId={myProfileId} onSaved={profileSaved} />
            }
          />
          <Route
            path="/students/:id/edit"
            element={<EditProfilePage onSaved={profileSaved} />}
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
