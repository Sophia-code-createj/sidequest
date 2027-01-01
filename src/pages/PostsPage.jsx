import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { createPost, deletePost, getPosts } from "../api/posts";
import { useAuth } from "../auth/context";
import {
  StudentAvatar,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeading,
} from "../components/Shared";

export default function PostsPage({ myProfile }) {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [deletingId, setDeletingId] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    getPosts(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setPosts(data);
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setError(failure.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [attempt]);
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setFormError("");
    try {
      const post = await createPost(body.trim());
      setPosts((current) => [post, ...current]);
      setBody("");
    } catch (failure) {
      setFormError(failure.message);
    } finally {
      setBusy(false);
    }
  }
  async function remove(id) {
    setDeletingId(id);
    setFormError("");
    try {
      await deletePost(id);
      setPosts((current) => current.filter((post) => post.id !== id));
    } catch (failure) {
      setFormError(failure.message);
    } finally {
      setDeletingId(null);
    }
  }
  return (
    <section className="content-section top-section">
      <PageHeading eyebrow="A SMALL PLAN, OUT LOUD" title="Campus plans">
        Got a free hour? Find some company.
      </PageHeading>
      {myProfile ? (
        <form className="post-composer detail-panel" onSubmit={submit}>
          <label htmlFor="post-body">What are you up for?</label>
          <textarea
            id="post-body"
            rows={3}
            required
            minLength={1}
            maxLength={1000}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder="Study break at Norris at 4? There’s room for one more."
            disabled={busy}
          />
          <div className="form-actions">
            <span className="small-note">{body.length}/1000</span>
            <button
              className="primary-button"
              type="submit"
              disabled={busy || !body.trim()}
            >
              {busy ? "Sharing…" : "Share a plan"}
            </button>
          </div>
        </form>
      ) : (
        <p className="draft-notice">
          <Link to="/my-profile">Create your profile</Link> to share a plan with
          the campus.
        </p>
      )}
      {formError && (
        <p className="form-error" role="alert">
          {formError}
        </p>
      )}
      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={() => {
            setError("");
            setLoading(true);
            setAttempt((value) => value + 1);
          }}
        />
      ) : !posts.length ? (
        <EmptyState title="Be the first to make a plan.">
          A coffee break, a walk, a study session. Small is a good start.
        </EmptyState>
      ) : (
        <div className="posts-list">
          {posts.map((post) => (
            <article className="detail-panel campus-post" key={post.id}>
              <div className="post-author">
                <StudentAvatar
                  person={{
                    id: String(post.author_id),
                    authUserId:
                      String(post.author_id) === myProfile?.id
                        ? user.id
                        : post.author?.auth_user_id,
                    name: `${post.author?.first_name || ""} ${post.author?.last_name || ""}`,
                  }}
                />
                <div>
                  <Link to={`/students/${post.author_id}`}>
                    <strong>
                      {post.author?.first_name} {post.author?.last_name}
                    </strong>
                  </Link>
                  <time dateTime={post.created_at}>
                    {new Date(post.created_at).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    })}
                  </time>
                </div>
              </div>
              <p>{post.body}</p>
              {(String(post.author_id) === myProfile?.id ||
                user.app_metadata?.role === "admin") && (
                <button
                  className="clear-button"
                  type="button"
                  disabled={deletingId !== null}
                  onClick={() => remove(post.id)}
                >
                  {deletingId === post.id ? "Removing…" : "Remove my post"}
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
