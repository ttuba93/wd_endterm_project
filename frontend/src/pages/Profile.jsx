import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Field from "../components/Field.jsx";
import { ErrorNote } from "../components/Notice.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useSubmit } from "../hooks/useSubmit.js";
import { authService } from "../services/authService.js";
import { clearTokens } from "../services/tokenStorage.js";

export default function Profile() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const [details, setDetails] = useState({
    username: user.username,
    water_goal_ml: String(user.water_goal_ml),
    calorie_goal: String(user.calorie_goal),
  });
  const [saved, setSaved] = useState("");
  const [passwords, setPasswords] = useState({ old_password: "", new_password: "", confirm: "" });
  const [passwordMessage, setPasswordMessage] = useState({ type: "", text: "" });

  const saveDetails = useSubmit(async () => {
    const updated = await authService.updateMe({
      username: details.username.trim(),
      water_goal_ml: Number(details.water_goal_ml),
      calorie_goal: Number(details.calorie_goal),
    });
    setUser(updated);
    setSaved("Saved.");
  });

  const changePassword = useSubmit(async () => {
    if (passwords.new_password !== passwords.confirm) {
      setPasswordMessage({ type: "error", text: "The new passwords do not match." });
      return;
    }
    await authService.changePassword({ old_password: passwords.old_password, new_password: passwords.new_password });
    setPasswords({ old_password: "", new_password: "", confirm: "" });
    setPasswordMessage({ type: "ok", text: "Password changed." });
  });

  const removeAccount = useSubmit(async () => {
    if (!window.confirm("Delete your account and everything you logged? This cannot be undone.")) return;
    await authService.deleteMe();
    clearTokens();
    setUser(null);
    navigate("/", { replace: true });
  });

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Your profile</h1>
          <p className="muted">{user.email}</p>
        </div>
        {user.role === "admin" && <span className="tag tag-strong">Library admin</span>}
      </header>

      <section className="panel">
        <h2>Goals and name</h2>
        <form
          className="form-grid"
          onSubmit={(event) => {
            event.preventDefault();
            setSaved("");
            saveDetails.submit();
          }}
        >
          <Field label="Display name">
            <input className="input" required minLength={2} maxLength={30} value={details.username} onChange={(event) => setDetails({ ...details, username: event.target.value })} />
          </Field>
          <Field label="Daily water goal (ml)">
            <input className="input" type="number" min="500" max="10000" step="50" required value={details.water_goal_ml} onChange={(event) => setDetails({ ...details, water_goal_ml: event.target.value })} />
          </Field>
          <Field label="Daily calorie goal (kcal)">
            <input className="input" type="number" min="800" max="6000" step="50" required value={details.calorie_goal} onChange={(event) => setDetails({ ...details, calorie_goal: event.target.value })} />
          </Field>
          <div className="form-actions">
            <button className="btn" disabled={saveDetails.busy}>
              {saveDetails.busy ? "Saving…" : "Save changes"}
            </button>
            {saved && <span className="note note-ok">{saved}</span>}
          </div>
        </form>
        <ErrorNote message={saveDetails.error} />
      </section>

      <section className="panel">
        <h2>Change password</h2>
        <form
          className="form-grid"
          onSubmit={(event) => {
            event.preventDefault();
            setPasswordMessage({ type: "", text: "" });
            changePassword.submit();
          }}
        >
          <Field label="Current password">
            <input className="input" type="password" autoComplete="current-password" required value={passwords.old_password} onChange={(event) => setPasswords({ ...passwords, old_password: event.target.value })} />
          </Field>
          <Field label="New password" hint="At least 8 characters.">
            <input className="input" type="password" minLength={8} maxLength={72} autoComplete="new-password" required value={passwords.new_password} onChange={(event) => setPasswords({ ...passwords, new_password: event.target.value })} />
          </Field>
          <Field label="Repeat new password">
            <input className="input" type="password" autoComplete="new-password" required value={passwords.confirm} onChange={(event) => setPasswords({ ...passwords, confirm: event.target.value })} />
          </Field>
          <div className="form-actions">
            <button className="btn" disabled={changePassword.busy}>
              {changePassword.busy ? "Updating…" : "Change password"}
            </button>
            {passwordMessage.type === "ok" && <span className="note note-ok">{passwordMessage.text}</span>}
          </div>
        </form>
        <ErrorNote message={changePassword.error || (passwordMessage.type === "error" ? passwordMessage.text : "")} />
      </section>

      <section className="panel danger-zone">
        <h2>Delete account</h2>
        <p className="muted">Removes your profile, workouts, meals, water logs and measurements for good.</p>
        <ErrorNote message={removeAccount.error} />
        <button type="button" className="btn btn-danger" disabled={removeAccount.busy} onClick={() => removeAccount.submit()}>
          Delete my account
        </button>
      </section>
    </>
  );
}
