import { useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { SetupRequired } from "../auth/AuthContext";
import { useAuth } from "../auth/context";

export default function LoginPage() {
  const auth = useAuth();
  const [params, setParams] = useSearchParams();
  const signingUp = params.get("mode") === "signup";
  const requestedNext = params.get("next") || "/";
  const next =
    requestedNext.startsWith("/") &&
    !requestedNext.startsWith("//") &&
    !requestedNext.includes("\\") &&
    !requestedNext.startsWith("/login")
      ? requestedNext
      : "/";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  if (!auth.configured) return <SetupRequired />;
  if (auth.loading)
    return (
      <div className="feedback-panel" role="status">
        Restoring your session…
      </div>
    );
  if (auth.isLoggedIn) return <Navigate to={next} replace />;

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = signingUp
        ? await auth.signUp(email, password)
        : await auth.login(email, password);
      if (signingUp && !result.data.session) {
        setMessage(
          "Check your email to confirm your account, then return here to sign in.",
        );
        setPassword("");
      }
    } catch (failure) {
      setError(
        failure.message || "We could not sign you in. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  function switchMode() {
    const updated = new URLSearchParams(params);
    if (signingUp) updated.delete("mode");
    else updated.set("mode", "signup");
    setParams(updated);
    setError("");
    setMessage("");
  }

  return (
    <section className="auth-layout content-section top-section">
      <div className="auth-intro">
        <p className="eyebrow">FIND PEOPLE AT NORTHWESTERN</p>
        <h1>
          Good plans.
          <br />
          Better company.
        </h1>
        <p>Find someone for a study break, a lake walk, or a game.</p>
        <Link className="back-link" to="/quests">
          Browse activity ideas →
        </Link>
      </div>
      <form className="auth-form detail-panel" onSubmit={submit}>
        <h2>{signingUp ? "Create your account" : "Welcome back"}</h2>
        <label>
          Email
          <input
            type="email"
            autoComplete="email"
            required
            maxLength={254}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={busy}
          />
        </label>
        <label>
          Password
          <input
            type="password"
            autoComplete={signingUp ? "new-password" : "current-password"}
            minLength={signingUp ? 8 : 1}
            maxLength={128}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={busy}
          />
        </label>
        {signingUp && (
          <p className="small-note">
            Use at least eight characters. You may need to confirm your email.
          </p>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        {message && <p role="status">{message}</p>}
        <button type="submit" className="primary-button" disabled={busy}>
          {busy ? "Please wait…" : signingUp ? "Create account" : "Sign in"}
        </button>
        <button
          type="button"
          className="clear-button"
          onClick={switchMode}
          disabled={busy}
        >
          {signingUp
            ? "Already have an account? Sign in"
            : "New here? Create an account"}
        </button>
      </form>
    </section>
  );
}
