import { useState } from "react";
import { useSubmit } from "../hooks/useSubmit.js";
import { DIFFICULTIES, MUSCLE_GROUPS, WORKOUT_TYPES, label } from "../utils.js";
import Field from "./Field.jsx";
import { ErrorNote } from "./Notice.jsx";

export default function ExerciseForm({ initial, onSave, onCancel, submitLabel }) {
  const [form, setForm] = useState({
    name: initial?.name || "",
    category: initial?.category || "strength",
    muscle_group: initial?.muscle_group || "full_body",
    difficulty: initial?.difficulty || "beginner",
    description: initial?.description || "",
  });
  const { submit, busy, error } = useSubmit(async () => {
    await onSave({ ...form, name: form.name.trim(), description: form.description.trim() || null });
  });
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  return (
    <form
      className="panel form-panel"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div className="form-grid">
        <Field label="Name">
          <input className="input" required minLength={2} maxLength={80} value={form.name} onChange={set("name")} />
        </Field>
        <Field label="Category">
          <select className="input" value={form.category} onChange={set("category")}>
            {WORKOUT_TYPES.map((value) => (
              <option key={value} value={value}>
                {label(value)}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Muscle group">
          <select className="input" value={form.muscle_group} onChange={set("muscle_group")}>
            {MUSCLE_GROUPS.map((value) => (
              <option key={value} value={value}>
                {label(value)}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Difficulty">
          <select className="input" value={form.difficulty} onChange={set("difficulty")}>
            {DIFFICULTIES.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </Field>
        <Field label="How to do it">
          <textarea className="input" rows={3} maxLength={1000} value={form.description} onChange={set("description")} />
        </Field>
      </div>
      <ErrorNote message={error} />
      <div className="form-actions">
        <button className="btn" disabled={busy}>
          {busy ? "Saving…" : submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
