import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Field from "../components/Field.jsx";
import { ErrorNote } from "../components/Notice.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useSubmit } from "../hooks/useSubmit.js";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", username: "", password: "", confirm: "" });
  const [mismatch, setMismatch] = useState("");
  const { submit, busy, error } = useSubmit(async () => {
    if (form.password !== form.confirm) {
      setMismatch("Passwords do not match.");
      return;
    }
    setMismatch("");
    await register({ email: form.email.trim(), username: form.username.trim(), password: form.password });
    navigate("/dashboard", { replace: true });
  });

  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  return (
    <section className="panel narrow">
      <h1>Create your account</h1>
      <p className="muted">It takes a minute and your data stays yours.</p>
      <form
        className="stack"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <Field label="Email">
          <input className="input" type="email" autoComplete="email" required value={form.email} onChange={set("email")} />
        </Field>
        <Field label="Display name">
          <input className="input" minLength={2} maxLength={30} autoComplete="nickname" required value={form.username} onChange={set("username")} />
        </Field>
        <Field label="Password" hint="At least 8 characters.">
          <input className="input" type="password" minLength={8} maxLength={72} autoComplete="new-password" required value={form.password} onChange={set("password")} />
        </Field>
        <Field label="Repeat password">
          <input className="input" type="password" autoComplete="new-password" required value={form.confirm} onChange={set("confirm")} />
        </Field>
        <ErrorNote message={mismatch || error} />
        <button className="btn" disabled={busy}>
          {busy ? "Creating account…" : "Create account"}
        </button>
      </form>
      <p className="muted small">
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </section>
  );
}
