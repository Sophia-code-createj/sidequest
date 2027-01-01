import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { createUser, getMyProfile, updateUser, ApiError } from "../api/users";
import { profilePhoto } from "../data/profilePhotos";
import { availabilityOptions, useAppearance } from "../profile/context";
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
  contactEmail: "",
  dateOfBirth: "",
  interests: [],
};
const today = new Date().toISOString().slice(0, 10);

function ProfileEditor({ id, onSaved, isMyProfile = false }) {
  const { appearance, saveAppearance } = useAppearance();
  const [appearanceDraft, setAppearanceDraft] = useState(appearance);
  const [form, setForm] = useState(emptyForm);
  const [original, setOriginal] = useState(emptyForm);
  const [loading, setLoading] = useState(Boolean(id));
  const [loadError, setLoadError] = useState(null);
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [interestText, setInterestText] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    getMyProfile({ signal: controller.signal })
      .then((person) => {
        if (!controller.signal.aborted) {
          if (!person || person.id !== id)
            throw new ApiError("You can only edit your own profile.", 403);
          setForm(person);
          setOriginal(person);
          setInterestText(person.interests.join(", "));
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
      const details = {
        ...form,
        interests: interestText
          .split(",")
          .map((value) => value.trim())
          .filter(Boolean),
      };
      const person = id
        ? await updateUser(id, details)
        : await createUser(details);
      saveAppearance(appearanceDraft);
      onSaved(person);
      navigate(`/students/${person.id}`);
    } catch (failure) {
      setSaveError(failure.message);
      setSaving(false);
    }
  }

  function changePhoto(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (
      !["image/png", "image/jpeg"].includes(file.type) ||
      file.size > 1_000_000
    ) {
      setSaveError("Choose a JPG or PNG smaller than 1 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setAppearanceDraft((current) => ({
        ...current,
        photo: String(reader.result),
      }));
      setSaveError("");
    };
    reader.onerror = () =>
      setSaveError("Couldn’t open that photo. Try another one.");
    reader.readAsDataURL(file);
  }
  function toggleInterest(choice) {
    const items = interestText
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);
    if (!items.includes(choice) && items.length >= 8) {
      setSaveError("Choose up to 8 interests.");
      return;
    }
    setInterestText(
      (items.includes(choice)
        ? items.filter((item) => item !== choice)
        : [...items, choice]
      ).join(", "),
    );
    setSaveError("");
  }
  function toggleAvailability(choice) {
    setAppearanceDraft((current) => ({
      ...current,
      availability: current.availability.includes(choice)
        ? current.availability.filter((item) => item !== choice)
        : [...current.availability, choice],
    }));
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
      <PageHeading title={isMyProfile ? "My profile" : "Edit profile"}>
        Tell people what you’re into.
      </PageHeading>
      <p className="section-note">
        {id
          ? "Update your introduction in the SideQuest directory."
          : "Create a profile to introduce yourself in the SideQuest directory."}
      </p>
      <section className="profile-banner own-profile-banner">
        <Avatar
          name={name}
          large
          photo={
            appearanceDraft.photo === "initials"
              ? ""
              : appearanceDraft.photo || profilePhoto({ id, name })
          }
        />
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
              disabled={saving}
              onChange={changePhoto}
            />
          </label>
          <button
            className="text-button"
            type="button"
            disabled={saving}
            onClick={() =>
              setAppearanceDraft((current) => ({
                ...current,
                photo: "initials",
              }))
            }
          >
            Use initials
          </button>
        </div>
        <p className="photo-hint">Photo optional. Your initials work too.</p>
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
              Date of birth (private, optional)
              <input
                type="date"
                name="dateOfBirth"
                min="1900-01-01"
                max={today}
                value={form.dateOfBirth}
                onChange={update}
              />
            </label>
            <p className="small-note">Only you can retrieve your birth date.</p>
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
            <div className="editor-field">
              <label htmlFor="profile-bio">Bio</label>
              <textarea
                id="profile-bio"
                name="bio"
                rows={4}
                maxLength={500}
                value={form.bio}
                onChange={update}
                placeholder="A sentence or two is enough."
              />
            </div>
          </div>
          <div className="profile-preferences">
            <h2>Your interests</h2>
            <p className="small-note">
              Choose a few, or add your own. Up to 8.
            </p>
            <div className="choice-list">
              {["Outdoors", "Study", "Creative", "Games", "Coffee", "Film"].map(
                (choice) => (
                  <button
                    key={choice}
                    className={`choice-chip${
                      interestText
                        .split(",")
                        .map((value) => value.trim())
                        .includes(choice)
                        ? " selected"
                        : ""
                    }`}
                    type="button"
                    aria-pressed={interestText
                      .split(",")
                      .map((value) => value.trim())
                      .includes(choice)}
                    onClick={() => toggleInterest(choice)}
                  >
                    {choice}
                  </button>
                ),
              )}
            </div>
            <label>
              Interests (up to 8, separated by commas)
              <input
                value={interestText}
                onChange={(event) => setInterestText(event.target.value)}
                maxLength={328}
                placeholder="Coffee, Film, Lake walks"
              />
            </label>
            <fieldset className="choice-fieldset">
              <legend>Usually free</legend>
              <div className="availability-list">
                {availabilityOptions.map((choice) => (
                  <label key={choice}>
                    <input
                      type="checkbox"
                      checked={appearanceDraft.availability.includes(choice)}
                      onChange={() => toggleAvailability(choice)}
                    />
                    {choice}
                  </label>
                ))}
              </div>
            </fieldset>
            <p className="local-note">
              Photo and availability are saved on this device for your account.
            </p>
          </div>
          <div className="profile-contact">
            <h2>Contact & visibility</h2>
            <label>
              Contact email
              <input
                type="email"
                name="contactEmail"
                maxLength={254}
                value={form.contactEmail}
                onChange={update}
                placeholder="you@example.com"
              />
            </label>
            <p className="small-note">
              Optional. This contact address is visible to signed-in students.
              Your login email stays private.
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
                setInterestText(original.interests.join(", "));
                setAppearanceDraft(appearance);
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
        </div>
      )}
    </div>
  );
}

export function MyProfilePage({ profileId, onSaved }) {
  const id = profileId;
  return (
    <ProfileEditor key={id || "new"} id={id} onSaved={onSaved} isMyProfile />
  );
}
export function EditProfilePage({ onSaved, profileId }) {
  const { id } = useParams();
  if (profileId !== id)
    return (
      <div className="content-section top-section">
        <EmptyState
          title="This profile belongs to someone else."
          action={
            <Link className="primary-button" to="/my-profile">
              Go to My profile
            </Link>
          }
        >
          You can edit your own campus introduction.
        </EmptyState>
      </div>
    );
  return <ProfileEditor key={id} id={id} onSaved={onSaved} />;
}
