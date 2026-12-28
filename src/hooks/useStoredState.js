import { useEffect, useState } from "react";

export default function useStoredState(key, initialValue, isValid) {
  const [value, setValue] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(key));
      return isValid(stored) ? stored : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    // Saving still works for this visit if storage is full or disabled.
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* Keep state in memory. */
    }
  }, [key, value]);

  return [value, setValue];
}
