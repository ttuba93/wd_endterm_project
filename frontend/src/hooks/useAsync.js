import { useCallback, useEffect, useRef, useState } from "react";

export function useAsync(task, deps) {
  const [state, setState] = useState({ data: null, loading: true, error: "" });
  const taskRef = useRef(task);
  taskRef.current = task;
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState((previous) => ({ ...previous, loading: true, error: "" }));
    taskRef
      .current()
      .then((data) => {
        if (!cancelled) setState({ data, loading: false, error: "" });
      })
      .catch((error) => {
        if (!cancelled) setState({ data: null, loading: false, error: error.message });
      });
    return () => {
      cancelled = true;
    };
  }, [...deps, tick]);

  const reload = useCallback(() => setTick((value) => value + 1), []);
  return { ...state, reload };
}
