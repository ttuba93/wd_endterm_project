import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Field from "../components/Field.jsx";
import { ErrorNote } from "../components/Notice.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useSubmit } from "../hooks/useSubmit.js";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const { submit, busy, error } = useSubmit(async () => {
    await login(form.email.trim(), form.password);
    navigate(location.state?.from || "/dashboard", { replace: true });
  });

  return (
    <section className="panel narrow">
      <h1>Welcome back</h1>
      <p className="muted">Log in to see your day.</p>
      <form
        className="stack"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <Field label="Email">
          <input
            className="input"
            type="email"
            autoComplete="email"
            required
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
          />
        </Field>
        <Field label="Password">
          <input
            className="input"
            type="password"
            autoComplete="current-password"
            required
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
          />
        </Field>
        <ErrorNote message={error} />
        <button className="btn" disabled={busy}>
          {busy ? "Logging in…" : "Log in"}
        </button>
      </form>
      <p className="muted small">
        New here? <Link to="/register">Create an account</Link>
      </p>
    </section>
  );
}
