import { useCallback, useState } from "react";

export function useSubmit(action) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = useCallback(
    async (...args) => {
      setBusy(true);
      setError("");
      try {
        return await action(...args);
      } catch (err) {
        setError(err.message);
        return undefined;
      } finally {
        setBusy(false);
      }
    },
    [action],
  );

  return { submit, busy, error, setError };
}
