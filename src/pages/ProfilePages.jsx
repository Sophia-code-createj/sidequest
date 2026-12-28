import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getUserByID } from "../api/users";
import {
  Avatar,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeading,
  SaveButton,
} from "../components/Shared";
import useStoredState from "../hooks/useStoredState";

function StudentProfile({ id, savedIds, onToggleSave }) {
  const [person, setPerson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getUserByID(id, { signal: controller.signal })
      .then((user) => {
        if (!controller.signal.aborted) setPerson(user);
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setError(failure);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [id, attempt]);

  const canEmail = person && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(person.email);
  function retry() {
    setLoading(true);
    setError(null);
    setAttempt((value) => value + 1);
  }

  return (
    <div className="content-section top-section">
      <Link className="back-link" to="/">
        ← Back to people
      </Link>
      {loading ? (
        <LoadingState detail />
      ) : error ? (
        error.status === 404 ? (
          <EmptyState
            title="This profile is no longer here."
            action={
              <Link className="primary-button" to="/">
                Meet other students
              </Link>
            }
          >
            The link may be incorrect, or the student may have left the
            directory.
          </EmptyState>
        ) : (
          <ErrorState message={error.message} onRetry={retry} />
        )
      ) : (
        <>
          <section className="profile-banner">
            <Avatar name={person.name} large />
            <div className="profile-identity">
              <p className="eyebrow">A NEW CAMPUS CONNECTION</p>
              <h1>{person.name}</h1>
              <p>
                {person.graduationYear
                  ? `Class of ${person.graduationYear}`
                  : "Northwestern student"}
              </p>
              <span className="category-pill">
                {person.major || "Major not shared"}
              </span>
            </div>
            <SaveButton
              name={person.name}
              saved={savedIds.includes(person.id)}
              onClick={() => onToggleSave(person.id)}
            />
          </section>
          <div className="profile-columns">
            <section className="detail-panel">
              <p className="eyebrow">THEIR CAMPUS INTRODUCTION</p>
              <h2>A little about {person.firstName || "them"}.</h2>
              <p className="profile-bio">
                {person.bio ||
                  "They haven’t added an introduction yet. A hello could be a good place to start."}
              </p>
              <dl>
                <div>
                  <dt>Major</dt>
                  <dd>{person.major || "Not shared"}</dd>
                </div>
                <div>
                  <dt>Graduation year</dt>
                  <dd>{person.graduationYear || "Not shared"}</dd>
                </div>
              </dl>
            </section>
            <section className="detail-panel contact-panel">
              <span className="feedback-icon" aria-hidden="true">
                ↗
              </span>
              <h2>Turn a hello into a plan.</h2>
              <p>
                Introduce yourself, share something in common, and suggest a
                small campus meet-up.
              </p>
              {canEmail ? (
                <a
                  className="primary-button"
                  href={`mailto:${encodeURIComponent(person.email)}?subject=${encodeURIComponent("Hello from SideQuest!")}`}
                >
                  Say hello by email <span aria-hidden="true">↗</span>
                </a>
              ) : (
                <p className="section-note">
                  This student hasn’t shared a contact email.
                </p>
              )}
              <p className="small-note">
                Opens your email app so you can write your own message.
              </p>
            </section>
          </div>
        </>
      )}
    </div>
  );
}

export function StudentProfilePage(props) {
  const { id } = useParams();
  // Remount on a new ID so a previous student's details never flash on this route.
  return <StudentProfile key={id} id={id} {...props} />;
}

const emptyDraft = {
  firstName: "",
  lastName: "",
  major: "",
  graduationYear: "",
  bio: "",
  email: "",
};
const isProfileDraft = (value) =>
  value &&
  typeof value === "object" &&
  Object.keys(emptyDraft).every((key) => typeof value[key] === "string");

export function MyProfilePage() {
  const [savedDraft, setSavedDraft] = useStoredState(
    "sidequest-profile-draft-v1",
    emptyDraft,
    isProfileDraft,
  );
  const [form, setForm] = useState(savedDraft);
  const [message, setMessage] = useState("");
  const name =
    [form.firstName, form.lastName].filter(Boolean).join(" ") ||
    "Your name here";
  function update(event) {
    setMessage("");
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  }
  function saveDraft(event) {
    event.preventDefault();
    setSavedDraft(
      Object.fromEntries(
        Object.entries(form).map(([key, value]) => [key, value.trim()]),
      ),
    );
    setMessage("Your profile draft is saved in this browser.");
  }

  return (
    <div className="content-section top-section">
      <PageHeading eyebrow="YOUR CAMPUS INTRODUCTION" title="My profile">
        A little about you goes a long way.
      </PageHeading>
      <div className="draft-notice">
        <strong>Your personal draft</strong>
        <p>
          Saved on this device. Your draft is not published to the student
          directory.
        </p>
      </div>
      <section className="profile-banner">
        <Avatar name={name} large />
        <div className="profile-identity">
          <p className="eyebrow">PREVIEW</p>
          <h2>{name}</h2>
          <p>
            {form.major || "Your major"}
            {form.graduationYear ? ` · Class of ${form.graduationYear}` : ""}
          </p>
        </div>
      </section>
      <form className="profile-form" onSubmit={saveDraft}>
        <div>
          <h2>The basics</h2>
          <div className="field-pair">
            <label>
              First name
              <input
                name="firstName"
                autoComplete="given-name"
                required
                maxLength={60}
                value={form.firstName}
                onChange={update}
              />
            </label>
            <label>
              Last name
              <input
                name="lastName"
                autoComplete="family-name"
                required
                maxLength={60}
                value={form.lastName}
                onChange={update}
              />
            </label>
          </div>
          <label>
            Major
            <input
              name="major"
              maxLength={120}
              value={form.major}
              onChange={update}
              placeholder="A subject you’re exploring"
            />
          </label>
          <label>
            Graduation year
            <input
              type="number"
              min="1900"
              max="2100"
              name="graduationYear"
              value={form.graduationYear}
              onChange={update}
              placeholder="e.g. 2029"
            />
          </label>
        </div>
        <div>
          <h2>A reason to say hello</h2>
          <label>
            Bio
            <textarea
              name="bio"
              rows={5}
              maxLength={500}
              value={form.bio}
              onChange={update}
              placeholder="What’s a small plan you’d like company for?"
            />
          </label>
          <label>
            Contact email
            <input
              type="email"
              name="email"
              autoComplete="email"
              maxLength={254}
              value={form.email}
              onChange={update}
              placeholder="you@u.northwestern.edu"
            />
          </label>
          <p className="small-note">
            Your contact details stay in this local draft.
          </p>
        </div>
        <div className="form-actions">
          <p role="status">{message}</p>
          <button
            type="button"
            className="secondary-button"
            onClick={() => {
              setForm(savedDraft);
              setMessage("Reverted to your last saved draft.");
            }}
          >
            Reset changes
          </button>
          <button type="submit" className="primary-button">
            Save draft
          </button>
        </div>
      </form>
    </div>
  );
}
