import { Link, NavLink, useLocation } from "react-router-dom";

export function NavBar({ savedCount }) {
  const { pathname } = useLocation();
  return (
    <header className="site-nav">
      <Link className="brand" to="/" aria-label="SideQuest home">
        <span className="logo-mark" aria-hidden="true">
          SQ
        </span>
        SideQuest
      </Link>
      <nav aria-label="Main navigation">
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `nav-link${isActive || pathname === "/quests" ? " active" : ""}`
          }
        >
          Discover
        </NavLink>
        <NavLink to="/saved" className="nav-link">
          Saved <span className="nav-count">{savedCount}</span>
        </NavLink>
      </nav>
      <NavLink to="/my-profile" className="profile-button">
        My profile
      </NavLink>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <span>
        <strong>SideQuest</strong> / Small plans. Real campus connections.
      </span>
      <span>Made for a more connected campus.</span>
    </footer>
  );
}

export function Avatar({ name = "", large = false }) {
  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0])
      .join("")
      .toUpperCase() || "SQ";
  const tone = ["lavender", "gold", "rose", "blue"][
    (name.codePointAt(0) || 0) % 4
  ];
  return (
    <span
      className={`avatar ${tone}${large ? " avatar-large" : ""}`}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

export function SaveButton({ name, saved, onClick }) {
  return (
    <button
      type="button"
      className={`save-button${saved ? " saved" : ""}`}
      aria-label={`${saved ? "Unsave" : "Save"} ${name}`}
      aria-pressed={saved}
      onClick={onClick}
    >
      <span aria-hidden="true">{saved ? "✓" : "♡"}</span>{" "}
      {saved ? "Saved" : "Save"}
    </button>
  );
}

export function PersonCard({ person, saved, onToggleSave }) {
  return (
    <article className="person-card">
      <div className="card-topline">
        <Avatar name={person.name} />
        <SaveButton
          name={person.name}
          saved={saved}
          onClick={() => onToggleSave(person.id)}
        />
      </div>
      <h3>
        <Link to={`/students/${person.id}`}>{person.name}</Link>
      </h3>
      <p className="person-year">
        {person.graduationYear
          ? `Class of ${person.graduationYear}`
          : "Graduation year not shared"}
      </p>
      <p className="major-pill">
        {person.major || "Exploring their interests"}
      </p>
      <p className="bio">
        {person.bio ||
          "Get to know someone new. Their introduction is still on the way."}
      </p>
      <div className="card-bottom">
        <span>A familiar face starts here.</span>
        <Link className="primary-button" to={`/students/${person.id}`}>
          View profile <span aria-hidden="true">↗</span>
        </Link>
      </div>
    </article>
  );
}

export function LoadingState({ detail = false }) {
  return (
    <div className="feedback-panel" role="status">
      <span className="loading-ring" aria-hidden="true" />
      <h2>
        {detail ? "Opening their profile…" : "Finding your campus people…"}
      </h2>
      <p>
        The student service may need a moment to wake up.
        <br />
        If it has been idle, this can take up to five minutes.
      </p>
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="feedback-panel error-panel" role="alert">
      <span className="feedback-icon" aria-hidden="true">
        ↻
      </span>
      <h2>Let’s try that again.</h2>
      <p>{message}</p>
      <button type="button" className="primary-button" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}

export function EmptyState({ title, children, action }) {
  return (
    <div className="feedback-panel empty-state">
      <span className="feedback-icon" aria-hidden="true">
        ✧
      </span>
      <h2>{title}</h2>
      <p>{children}</p>
      {action}
    </div>
  );
}

export function PageHeading({ eyebrow, title, children, count }) {
  return (
    <div className="page-heading">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p>{children}</p>
      </div>
      {count !== undefined && (
        <span className="result-count" role="status">
          {count} {count === 1 ? "student" : "students"}
        </span>
      )}
    </div>
  );
}
