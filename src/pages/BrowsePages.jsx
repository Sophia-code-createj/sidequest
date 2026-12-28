import { useMemo } from "react";
import { Link, NavLink, useSearchParams } from "react-router-dom";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeading,
  PersonCard,
  SaveButton,
} from "../components/Shared";
import { quests } from "../data/quests";

function DiscoverTabs() {
  return (
    <nav className="view-switcher" aria-label="Discover views">
      <NavLink to="/" end className="switch">
        People
      </NavLink>
      <NavLink to="/quests" className="switch">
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
          `${person.name} ${person.major} ${person.bio}`
            .toLowerCase()
            .includes(query.trim().toLowerCase()),
      ),
    [users, query, major, year],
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
    for (const key of ["q", "major", "year"]) next.delete(key);
    setParams(next, { replace: true });
  }

  return (
    <>
      <div className="section-heading">
        <div>
          <h2>{isSavedPage ? "Saved people" : "People to meet"}</h2>
          <p>
            {isSavedPage
              ? "Pick up where you left off."
              : "A shared class. A new perspective. A reason to say hello."}
          </p>
        </div>
        <span className="result-count" role="status">
          {filtered.length} {filtered.length === 1 ? "student" : "students"}
        </span>
      </div>
      <div className="browse-layout">
        <aside className="filters" aria-label="Filter students">
          <div className="filters-heading">
            <h2>Find your people</h2>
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
            <input
              id="student-search"
              type="search"
              value={query}
              onChange={(event) => updateFilter("q", event.target.value)}
              placeholder="Name, major, or keyword"
            />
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
          <p className="filter-tip">A little curiosity goes a long way.</p>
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
                  ? "Your next connection starts here."
                  : "No students match just yet."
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
                : "Try another name, major, or graduation year."}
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
    return (
      <EmptyState title="The campus directory is quiet.">
        No students have been added yet. Check back soon.
      </EmptyState>
    );
  return children;
}

export function DiscoverPage({ resource, savedIds, onToggleSave }) {
  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div>
          <p className="eyebrow">SMALL PLANS. REAL CONNECTIONS.</p>
          <h1 id="hero-title">
            Good plans.
            <br />
            Better company.
          </h1>
          <p>
            Meet Northwestern students. Find a little common ground. Make your
            next small plan.
          </p>
        </div>
        <Link className="hero-quest" to="/quests">
          <span className="eyebrow">A QUEST IN THE WILD</span>
          <strong>
            A sunset lap
            <br />
            around the lake?
          </strong>
          <span>
            FIND YOUR NEXT QUEST <span aria-hidden="true">↗</span>
          </span>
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
        <PageHeading
          eyebrow="A LITTLE INSPIRATION"
          title="Small plans worth making."
        >
          Start with an idea. Make it your own.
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
    <div className="content-section top-section">
      <PageHeading
        eyebrow="YOUR SAVED PEOPLE & PLANS"
        title={
          <>
            Good company,
            <br />
            kept close.
          </>
        }
      >
        Come back to the people and ideas you want to know better.
      </PageHeading>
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
            title="A good plan is worth keeping."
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
  );
}
