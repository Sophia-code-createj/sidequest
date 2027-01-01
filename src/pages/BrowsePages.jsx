import { useMemo } from "react";
import { Link, NavLink, useSearchParams } from "react-router-dom";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeading,
  PersonCard,
  SaveButton,
  Icon,
} from "../components/Shared";
import { quests } from "../data/quests";

function DiscoverTabs() {
  return (
    <nav className="view-switcher" aria-label="Discover views">
      <NavLink to="/" end className="switch">
        <Icon name="people" />
        People
      </NavLink>
      <NavLink to="/quests" className="switch">
        <Icon name="quests" />
        Quests
      </NavLink>
    </nav>
  );
}

function PeopleBrowser({
  users,
  allUsers,
  savedIds,
  onToggleSave,
  isSavedPage = false,
}) {
  const [params, setParams] = useSearchParams();
  const query = params.get("q") || "";
  const major = params.get("major") || "";
  const year = params.get("year") || "";
  const interest = params.get("interest") || "";
  const interests = [
    ...new Set(allUsers.flatMap((person) => person.interests || [])),
  ].sort();
  const majors = [
    ...new Set(allUsers.map((person) => person.major).filter(Boolean)),
  ].sort();
  const years = [
    ...new Set(allUsers.map((person) => person.graduationYear).filter(Boolean)),
  ].sort();
  const filtered = useMemo(
    () =>
      users.filter(
        (person) =>
          (!major || person.major === major) &&
          (!year || person.graduationYear === year) &&
          (!interest || person.interests?.includes(interest)) &&
          `${person.name} ${person.major} ${person.bio} ${(person.interests || []).join(" ")}`
            .toLowerCase()
            .includes(query.trim().toLowerCase()),
      ),
    [users, query, major, year, interest],
  );

  function updateFilter(key, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    // Search stays in the URL so sharing, refresh and browser Back work.
    setParams(next, { replace: true });
  }
  function clearFilters() {
    const next = new URLSearchParams(params);
    for (const key of ["q", "major", "year", "interest"]) next.delete(key);
    setParams(next, { replace: true });
  }

  return (
    <>
      <div className="section-heading">
        <div className="results-title">
          <h2>{isSavedPage ? "Saved people" : "People to meet"}</h2>
          <span className="result-count" role="status">
            {filtered.length} {filtered.length === 1 ? "student" : "students"}
          </span>
        </div>
        {!isSavedPage && (
          <Link className="saved-shortcut" to="/saved">
            <Icon name="bookmark" />
            Saved people · {savedIds.length}
            <Icon name="arrow" />
          </Link>
        )}
      </div>
      <div className="browse-layout">
        <aside
          className="filters directory-filters"
          aria-label="Filter students"
        >
          <div className="filters-heading">
            <button
              type="button"
              className="clear-button"
              onClick={clearFilters}
            >
              Clear
            </button>
          </div>
          <div className="filter-field filter-search">
            <label htmlFor="student-search">Search</label>
            <div className="search-input">
              <Icon name="search" />
              <input
                id="student-search"
                type="search"
                value={query}
                onChange={(event) => updateFilter("q", event.target.value)}
                placeholder="Name, major, or keyword"
              />
            </div>
          </div>
          <div className="filter-field">
            <label htmlFor="student-interest">Interest</label>
            <select
              id="student-interest"
              value={interest}
              onChange={(event) => updateFilter("interest", event.target.value)}
            >
              <option value="">Any interest</option>
              {interests.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </div>
          <div className="filter-field">
            <label htmlFor="student-major">Major</label>
            <select
              id="student-major"
              value={major}
              onChange={(event) => updateFilter("major", event.target.value)}
            >
              <option value="">Any major</option>
              {majors.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </div>
          <div className="filter-field">
            <label htmlFor="student-year">Graduation year</label>
            <select
              id="student-year"
              value={year}
              onChange={(event) => updateFilter("year", event.target.value)}
            >
              <option value="">All years</option>
              {years.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </div>
        </aside>
        <div className="people-grid">
          {filtered.length ? (
            filtered.map((person) => (
              <PersonCard
                key={person.id}
                person={person}
                saved={savedIds.includes(person.id)}
                onToggleSave={onToggleSave}
              />
            ))
          ) : (
            <EmptyState
              title={
                isSavedPage && !users.length
                  ? "No saved people yet"
                  : "No students found"
              }
              action={
                isSavedPage && !users.length ? (
                  <Link className="primary-button" to="/">
                    Browse people
                  </Link>
                ) : (
                  <button className="secondary-button" onClick={clearFilters}>
                    Clear filters
                  </button>
                )
              }
            >
              {isSavedPage && !users.length
                ? "Save someone from Discover to find them here later."
                : "Try another search or clear your filters."}
            </EmptyState>
          )}
        </div>
      </div>
    </>
  );
}

function UsersContent({ resource, children }) {
  if (resource.loading) return <LoadingState />;
  if (resource.error)
    return <ErrorState message={resource.error} onRetry={resource.retry} />;
  if (!resource.users.length)
    return <EmptyState title="No students yet">Check back later.</EmptyState>;
  return children;
}

export function DiscoverPage({ resource, savedIds, onToggleSave }) {
  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div>
          <p className="eyebrow">FIND PEOPLE AT NORTHWESTERN</p>
          <h1 id="hero-title">
            Good plans.
            <br />
            Better company.
          </h1>
          <p>
            Find someone for a study break,
            <br />a lake walk, or a game.
          </p>
        </div>
        <Link className="hero-quest" to="/quests">
          <span className="eyebrow">TRY THIS WEEK</span>
          <strong>
            Up for a walk
            <br />
            around the lake?
          </strong>
          <span>OUTDOORS / LOW KEY</span>
        </Link>
      </section>
      <DiscoverTabs />
      <section className="content-section" aria-label="Campus people">
        <UsersContent resource={resource}>
          <PeopleBrowser
            users={resource.users}
            allUsers={resource.users}
            savedIds={savedIds}
            onToggleSave={onToggleSave}
          />
        </UsersContent>
      </section>
    </>
  );
}

function QuestGrid({ items, savedQuestIds, onToggleQuest }) {
  return (
    <div className="quest-grid">
      {items.map((quest) => (
        <article className="quest-card" key={quest.id}>
          <div className="card-topline">
            <span className="category-pill">{quest.category}</span>
            <SaveButton
              name={quest.title}
              saved={savedQuestIds.includes(quest.id)}
              onClick={() => onToggleQuest(quest.id)}
            />
          </div>
          <span className="quest-art" aria-hidden="true">
            {quest.icon}
          </span>
          <h2>{quest.title}</h2>
          <p className="quest-description">{quest.description}</p>
          <div className="quest-place">
            <span aria-hidden="true">⌖</span> {quest.place}
          </div>
          <Link className="primary-button" to="/">
            Find someone to go with <span aria-hidden="true">↗</span>
          </Link>
        </article>
      ))}
    </div>
  );
}

export function QuestsPage({ savedQuestIds, onToggleQuest }) {
  return (
    <>
      <div className="content-section top-section">
        <PageHeading eyebrow="AROUND CAMPUS" title="Quests to try">
          Pick something to do after class.
        </PageHeading>
        <DiscoverTabs />
        <p className="section-note">
          These are campus activity ideas. Find someone in People and plan a
          time together.
        </p>
        <QuestGrid
          items={quests}
          savedQuestIds={savedQuestIds}
          onToggleQuest={onToggleQuest}
        />
      </div>
    </>
  );
}

export function SavedPage({
  resource,
  savedIds,
  onToggleSave,
  savedQuestIds,
  onToggleQuest,
}) {
  const [params] = useSearchParams();
  const showingQuests = params.get("view") === "quests";
  const savedPeople = resource.users.filter((person) =>
    savedIds.includes(person.id),
  );
  const savedQuests = quests.filter((quest) =>
    savedQuestIds.includes(quest.id),
  );
  return (
    <div className="saved-page">
      <section className="hero saved-hero" aria-labelledby="saved-title">
        <div>
          <p className="eyebrow">YOUR SAVED PEOPLE & PLANS</p>
          <h1 id="saved-title">
            People you’ve
            <br />
            saved.
          </h1>
          <p>Find the people and plans you saved.</p>
        </div>
        <div className="campus-photos">
          <img
            className="library-photo"
            src="/images/library-card.jpg"
            alt="Sunlight through the tall windows of the campus library reading room"
          />
          <img
            className="lakefill-photo"
            src="/images/lakefill-card.jpg"
            alt="Fountains and trees by the Lakefill on a clear day"
          />
        </div>
      </section>
      <div className="content-section">
        <nav className="view-switcher" aria-label="Saved views">
          <Link
            className={`switch${!showingQuests ? " active" : ""}`}
            to="/saved"
            aria-current={!showingQuests ? "page" : undefined}
          >
            People ({savedIds.length})
          </Link>
          <Link
            className={`switch${showingQuests ? " active" : ""}`}
            to="/saved?view=quests"
            aria-current={showingQuests ? "page" : undefined}
          >
            Quests ({savedQuestIds.length})
          </Link>
        </nav>
        {showingQuests ? (
          savedQuests.length ? (
            <QuestGrid
              items={savedQuests}
              savedQuestIds={savedQuestIds}
              onToggleQuest={onToggleQuest}
            />
          ) : (
            <EmptyState
              title="No saved quests yet"
              action={
                <Link className="primary-button" to="/quests">
                  Browse quests
                </Link>
              }
            >
              Save an activity idea to find it here later.
            </EmptyState>
          )
        ) : (
          <UsersContent resource={resource}>
            <PeopleBrowser
              users={savedPeople}
              allUsers={resource.users}
              savedIds={savedIds}
              onToggleSave={onToggleSave}
              isSavedPage
            />
          </UsersContent>
        )}
      </div>
    </div>
  );
}
