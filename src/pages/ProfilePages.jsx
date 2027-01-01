import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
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

function StudentProfile({ id, savedIds, onToggleSave, onStartInvite }) {
  const navigate = useNavigate();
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
            <div className="profile-banner-actions">
              <SaveButton
                name={person.name}
                saved={savedIds.includes(person.id)}
                onClick={() => onToggleSave(person.id)}
              />
              <button
                className="primary-button"
                type="button"
                onClick={() => {
                  onStartInvite(person);
                  navigate("/invites");
                }}
              >
                Send invite
              </button>
            </div>
          </section>
          <div className="profile-columns">
            <section className="detail-panel">
              <h2>About {person.firstName || "them"}</h2>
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
              <h2>Make a plan</h2>
              <p>Say hi and suggest a time to meet.</p>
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
  firstName: "Sophia",
  lastName: "Jia",
  major: "",
  graduationYear: "",
  bio: "",
  email: "",
  photo: "/images/sophia-jia.png",
  interests: "Study, Games, Coffee",
  availability: "Weekday evenings, Weekend afternoons",
};
const isProfileDraft = (value) =>
  value &&
  typeof value === "object" &&
  ["firstName", "lastName", "major", "graduationYear", "bio", "email"].every(
    (key) => typeof value[key] === "string",
  ) &&
  ["photo", "interests", "availability"].every(
    (key) => value[key] === undefined || typeof value[key] === "string",
  );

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

  function toggleChoice(key, choice) {
    const items = (form[key] || "").split(", ").filter(Boolean);
    if (key === "interests" && !items.includes(choice) && items.length >= 5)
      return;
    setMessage("");
    setForm((current) => ({
      ...current,
      [key]: (items.includes(choice)
        ? items.filter((item) => item !== choice)
        : [...items, choice]
      ).join(", "),
    }));
  }

  function changePhoto(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (
      !["image/png", "image/jpeg"].includes(file.type) ||
      file.size > 1_000_000
    ) {
      setMessage("Choose a JPG or PNG smaller than 1 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setForm((current) => ({ ...current, photo: String(reader.result) }));
      setMessage("");
    };
    reader.onerror = () =>
      setMessage("Couldn’t open that photo. Try another one.");
    reader.readAsDataURL(file);
  }

  return (
    <div className="content-section top-section">
      <PageHeading title="My profile">
        Tell people what you’re into.
      </PageHeading>
      <section className="profile-banner own-profile-banner">
        <Avatar name={name} photo={form.photo || ""} large />
        <div className="profile-identity">
          <h2>{name}</h2>
          <p>
            {form.major || "Your major"}
            {form.graduationYear ? ` · Class of ${form.graduationYear}` : ""}
          </p>
        </div>
        <div className="photo-controls">
          <label className="secondary-button photo-picker">
            Change photo
            <input
              className="sr-only"
              type="file"
              accept="image/png,image/jpeg"
              onChange={changePhoto}
            />
          </label>
          <button
            className="text-button"
            type="button"
            onClick={() => setForm((current) => ({ ...current, photo: "" }))}
          >
            Use initials
          </button>
        </div>
        <p className="photo-hint">Photo optional. Your initials work too.</p>
      </section>
      <p className="draft-notice">
        Your personal draft · Saved on this device. Not published to the student
        directory.
      </p>
      <form className="profile-form" onSubmit={saveDraft}>
        <div className="profile-basics">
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
          <label>
            Bio
            <textarea
              name="bio"
              rows={4}
              maxLength={500}
              value={form.bio}
              onChange={update}
              placeholder="A sentence or two is enough."
            />
          </label>
        </div>
        <div className="profile-preferences">
          <fieldset className="choice-fieldset">
            <legend>Your interests</legend>
            <p className="small-note">Choose up to 5.</p>
            <div className="choice-list">
              {["Outdoors", "Study", "Creative", "Games", "Coffee", "Film"].map(
                (choice) => (
                  <button
                    type="button"
                    className={`choice-chip${(form.interests || "").split(", ").includes(choice) ? " selected" : ""}`}
                    key={choice}
                    aria-pressed={(form.interests || "")
                      .split(", ")
                      .includes(choice)}
                    onClick={() => toggleChoice("interests", choice)}
                  >
                    {choice}
                  </button>
                ),
              )}
            </div>
          </fieldset>
          <fieldset className="choice-fieldset">
            <legend>Usually free</legend>
            <div className="availability-list">
              {[
                "Weekday afternoons",
                "Weekday evenings",
                "Weekend mornings",
                "Weekend afternoons",
              ].map((choice) => (
                <label key={choice}>
                  <input
                    type="checkbox"
                    checked={(form.availability || "")
                      .split(", ")
                      .includes(choice)}
                    onChange={() => toggleChoice("availability", choice)}
                  />
                  {choice}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        <div className="profile-contact">
          <h2>Contact & visibility</h2>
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
            Save changes
          </button>
        </div>
      </form>
    </div>
  );
}
