import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";

export function useUrlState(defaults) {
  const [searchParams, setSearchParams] = useSearchParams();

  const values = useMemo(() => {
    const result = {};
    Object.keys(defaults).forEach((key) => {
      result[key] = searchParams.get(key) ?? defaults[key];
    });
    return result;
  }, [searchParams, defaults]);

  const update = useCallback(
    (patch) => {
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous);
          Object.entries(patch).forEach(([key, value]) => {
            const isDefault = String(value) === String(defaults[key]);
            if (value === "" || value === null || value === undefined || isDefault) next.delete(key);
            else next.set(key, value);
          });
          if (!("page" in patch)) next.delete("page");
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams, defaults],
  );

  return [values, update];
}
