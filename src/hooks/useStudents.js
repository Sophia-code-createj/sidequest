import { useCallback, useEffect, useState } from "react";
import { getAllUsers } from "../api/users";

export default function useStudents(accountId = "") {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => {
    setLoading(true);
    setError("");
    setAttempt((value) => value + 1);
  }, []);

  // Fetch on mount (and explicit retry), never on search or save changes.
  useEffect(() => {
    if (!accountId) return;
    const controller = new AbortController();
    getAllUsers({ signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setUsers(data);
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setError(failure.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [attempt, accountId]);

  return { users, loading, error, retry };
}
