import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { deleteUser, getUserByID } from "../api/users";
import { useAuth } from "../auth/context";
import {
  StudentAvatar,
  EmptyState,
  ErrorState,
  LoadingState,
  SaveButton,
} from "../components/Shared";

function StudentProfile({
  id,
  savedIds,
  onToggleSave,
  onDeleted,
  onStartInvite,
}) {
  const { user } = useAuth();
  const [person, setPerson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const deleteDialog = useRef(null);
  const navigate = useNavigate();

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

  function retry() {
    setLoading(true);
    setError(null);
    setAttempt((value) => value + 1);
  }
  async function confirmDelete() {
    if (deleting) return;
    setDeleting(true);
    setDeleteError("");
    try {
      await deleteUser(person.id);
      onDeleted(person.id);
      deleteDialog.current?.close();
      navigate("/", { replace: true });
    } catch (failure) {
      setDeleteError(failure.message);
      setDeleting(false);
    }
  }

  const canEmail = person && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(person.email);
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
            <StudentAvatar person={person} large />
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
          {(person.authUserId === user.id ||
            user.app_metadata?.role === "admin") && (
            <div className="profile-management">
              {person.authUserId === user.id && (
                <Link className="secondary-button" to={`/students/${id}/edit`}>
                  Edit profile
                </Link>
              )}
              <button
                type="button"
                className="danger-button"
                onClick={() => {
                  setDeleteError("");
                  deleteDialog.current.showModal();
                }}
              >
                Delete profile
              </button>
            </div>
          )}
          <dialog
            className="delete-dialog"
            ref={deleteDialog}
            aria-labelledby="delete-title"
            aria-describedby="delete-description"
            onCancel={(event) => {
              if (deleting) event.preventDefault();
            }}
          >
            <h2 id="delete-title">Delete {person.name}’s profile?</h2>
            <p id="delete-description">
              This removes the profile from your SideQuest directory. It cannot
              be undone.
            </p>
            {deleteError && (
              <p className="form-error" role="alert">
                {deleteError}
              </p>
            )}
            <div className="dialog-actions">
              <button
                type="button"
                className="secondary-button"
                autoFocus
                disabled={deleting}
                onClick={() => deleteDialog.current.close()}
              >
                Keep profile
              </button>
              <button
                type="button"
                className="danger-button"
                disabled={deleting}
                onClick={confirmDelete}
              >
                {deleting ? "Deleting…" : "Confirm delete"}
              </button>
            </div>
          </dialog>
        </>
      )}
    </div>
  );
}

export function StudentProfilePage(props) {
  const { id } = useParams();
  return <StudentProfile key={id} id={id} {...props} />;
}
