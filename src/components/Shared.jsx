import { Link, NavLink, useLocation } from "react-router-dom";

export function Icon({ name }) {
  return (
    <img
      className="ui-icon"
      src={`/figma/${name}.svg`}
      alt=""
      aria-hidden="true"
    />
  );
}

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
        <NavLink to="/invites" className="nav-link">
          Invites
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
      <span>SideQuest / Made for Northwestern students.</span>
      <span>Northwestern student project</span>
    </footer>
  );
}

export function Avatar({ name = "", large = false, photo = "" }) {
  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0])
      .join("")
      .toUpperCase() || "SQ";
  return (
    <span
      className={`avatar lavender${large ? " avatar-large" : ""}`}
      aria-hidden={photo ? undefined : "true"}
    >
      {photo ? (
        <img
          className="avatar-photo"
          src={photo}
          alt={`${name || "Your"} profile photo`}
        />
      ) : (
        initials
      )}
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
      <Icon name={saved ? "check" : "bookmark"} />
      {saved ? "Saved" : "Save person"}
    </button>
  );
}

export function PersonCard({ person, saved, onToggleSave }) {
  return (
    <article className="person-card">
      <div className="person-summary">
        <Avatar name={person.name} />
        <div className="person-copy">
          <h3>
            <Link to={`/students/${person.id}`}>{person.name}</Link>
          </h3>
          <p className="person-year">
            {person.graduationYear
              ? `Class of ${person.graduationYear}`
              : "Graduation year not shared"}
          </p>
          {person.major && <p className="major-pill">{person.major}</p>}
        </div>
        <SaveButton
          name={person.name}
          saved={saved}
          onClick={() => onToggleSave(person.id)}
        />
      </div>
      <p className="bio">{person.bio || "No bio yet."}</p>
      <div className="card-bottom">
        <span>Start with a hello.</span>
        <Link className="primary-button" to={`/students/${person.id}`}>
          View profile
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
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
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
