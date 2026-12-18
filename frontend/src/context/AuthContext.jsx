import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { authService } from "../services/authService.js";
import { clearTokens, getTokens, setTokens } from "../services/tokenStorage.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(getTokens()));

  useEffect(() => {
    if (!getTokens()) return undefined;
    let cancelled = false;
    authService
      .me()
      .then((me) => !cancelled && setUser(me))
      .catch(() => {
        clearTokens();
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const onExpired = () => setUser(null);
    window.addEventListener("bloom:session-expired", onExpired);
    return () => window.removeEventListener("bloom:session-expired", onExpired);
  }, []);

  const login = useCallback(async (email, password) => {
    const tokens = await authService.login({ email, password });
    setTokens(tokens);
    const me = await authService.me();
    setUser(me);
    return me;
  }, []);

  const register = useCallback(
    async (values) => {
      await authService.register(values);
      return login(values.email, values.password);
    },
    [login],
  );

  const logout = useCallback(async () => {
    const tokens = getTokens();
    clearTokens();
    setUser(null);
    if (tokens?.refresh) {
      try {
        await authService.logout(tokens.refresh);
      } catch {
        return;
      }
    }
  }, []);

  const value = useMemo(
    () => ({ user, setUser, loading, login, register, logout }),
    [user, loading, login, register, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
