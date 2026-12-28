import { useEffect, useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { createUser, getUserByID, updateUser } from "../api/users";
import {
  Avatar,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeading,
} from "../components/Shared";

const emptyForm = {
  firstName: "",
  lastName: "",
  major: "",
  graduationYear: "",
  bio: "",
  email: "",
};

function ProfileEditor({ id, onSaved, isMyProfile = false }) {
  const [form, setForm] = useState(emptyForm);
  const [original, setOriginal] = useState(emptyForm);
  const [loading, setLoading] = useState(Boolean(id));
  const [loadError, setLoadError] = useState(null);
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    getUserByID(id, { signal: controller.signal })
      .then((person) => {
        if (!controller.signal.aborted) {
          setForm(person);
          setOriginal(person);
        }
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setLoadError(failure);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [id, attempt]);

  function update(event) {
    setSaveError("");
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  }
  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setSaveError("");
    try {
      const person = id ? await updateUser(id, form) : await createUser(form);
      onSaved(person);
      navigate(`/students/${person.id}`);
    } catch (failure) {
      setSaveError(failure.message);
      setSaving(false);
    }
  }

  if (loading)
    return (
      <div className="content-section top-section">
        <LoadingState detail />
      </div>
    );
  if (loadError)
    return (
      <div className="content-section top-section">
        {loadError.status === 404 ? (
          <EmptyState
            title="This profile is no longer here."
            action={
              <Link className="primary-button" to="/my-profile?new=1">
                Create a profile
              </Link>
            }
          >
            You can start a new campus introduction.
          </EmptyState>
        ) : (
          <ErrorState
            message={loadError.message}
            onRetry={() => {
              setLoading(true);
              setLoadError(null);
              setAttempt((value) => value + 1);
            }}
          />
        )}
      </div>
    );

  const name =
    [form.firstName, form.lastName].filter(Boolean).join(" ") ||
    "Your name here";
  return (
    <div className="content-section top-section">
      <PageHeading
        eyebrow="YOUR CAMPUS INTRODUCTION"
        title={isMyProfile ? "My profile" : "Edit profile"}
      >
        A little about you goes a long way.
      </PageHeading>
      <p className="section-note">
        {id
          ? "Update your introduction in the SideQuest directory."
          : "Create a profile to introduce yourself in the SideQuest directory."}
      </p>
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
      <form onSubmit={submit}>
        <fieldset className="profile-form" disabled={saving} aria-busy={saving}>
          <legend className="sr-only">Profile details</legend>
          <div>
            <h2>The basics</h2>
            <div className="field-pair">
              <label>
                First name
                <input
                  name="firstName"
                  autoComplete="given-name"
                  required
                  maxLength={80}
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
                  maxLength={80}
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
            <div className="editor-field">
              <label htmlFor="profile-bio">Bio</label>
              <textarea
                id="profile-bio"
                name="bio"
                rows={5}
                maxLength={500}
                value={form.bio}
                onChange={update}
                placeholder="What’s a small plan you’d like company for?"
              />
            </div>
            <label>
              Contact email
              <input
                type="email"
                name="email"
                autoComplete="email"
                required
                maxLength={254}
                value={form.email}
                onChange={update}
                placeholder="you@example.com"
              />
            </label>
            <p className="small-note">
              Your profile and email will appear in this directory.
            </p>
          </div>
          <div className="form-actions">
            {saveError && (
              <p className="form-error" role="alert">
                {saveError}
              </p>
            )}
            <button
              type="button"
              className="secondary-button"
              onClick={() => {
                setForm(original);
                setSaveError("");
              }}
            >
              Reset changes
            </button>
            <button type="submit" className="primary-button">
              {saving ? "Saving…" : id ? "Save changes" : "Create profile"}
            </button>
          </div>
        </fieldset>
      </form>
      {id && (
        <div className="profile-management">
          <Link className="back-link" to={`/students/${id}`}>
            View profile →
          </Link>
          <Link className="back-link" to="/my-profile?new=1">
            Create another profile →
          </Link>
        </div>
      )}
    </div>
  );
}

export function MyProfilePage({ profileId, onSaved }) {
  const [params] = useSearchParams();
  const id = params.get("new") === "1" ? "" : profileId;
  return (
    <ProfileEditor key={id || "new"} id={id} onSaved={onSaved} isMyProfile />
  );
}
export function EditProfilePage({ onSaved }) {
  const { id } = useParams();
  return <ProfileEditor key={id} id={id} onSaved={onSaved} />;
}
