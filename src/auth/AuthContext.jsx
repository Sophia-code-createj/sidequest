import { useEffect, useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { supabase } from "../lib/supabase";

import { AuthContext, useAuth } from "./context";

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [error, setError] = useState("");
  useEffect(() => {
    if (!supabase) return;
    let active = true;
    let receivedEvent = false;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      receivedEvent = true;
      if (active) {
        setSession(nextSession);
        setError("");
        setLoading(false);
      }
    });
    supabase.auth
      .getSession()
      .then(({ data, error: failure }) => {
        if (active && !receivedEvent) {
          setSession(data.session);
          setError(failure?.message || "");
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setError("We could not restore your session. Please sign in again.");
          setLoading(false);
        }
      });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);
  async function login(email, password) {
    const result = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (result.error) throw result.error;
    return result;
  }
  async function signUp(email, password) {
    const result = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { emailRedirectTo: `${window.location.origin}/login` },
    });
    if (result.error) throw result.error;
    return result;
  }
  async function signOut() {
    const { error: failure } = await supabase.auth.signOut();
    if (failure) throw failure;
    setSession(null);
  }
  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user || null,
        isLoggedIn: Boolean(session?.user),
        loading,
        error,
        configured: Boolean(supabase),
        signOut,
        login,
        signUp,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function RequireAuth({ children }) {
  const auth = useAuth();
  const location = useLocation();
  if (!auth.configured) return <SetupRequired />;
  if (auth.loading)
    return (
      <div className="feedback-panel" role="status">
        <h1>Restoring your session…</h1>
      </div>
    );
  if (!auth.isLoggedIn)
    return (
      <Navigate
        to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`}
        replace
      />
    );
  return children;
}

export function SetupRequired() {
  return (
    <section className="content-section top-section">
      <div className="feedback-panel">
        <p className="eyebrow">SIDEQUEST SETUP</p>
        <h1>Connect your campus directory.</h1>
        <p>
          Supabase hasn’t been configured for this app yet. Add the project URL
          and publishable key to the environment files, then restart the app.
        </p>
        <p className="small-note">
          The setup checklist is in the project README. Database passwords and
          service keys belong only on the server.
        </p>
        <Link className="secondary-button" to="/quests">
          Explore quest ideas
        </Link>
      </div>
    </section>
  );
}
