import { useState } from "react";
import { useSubmit } from "../hooks/useSubmit.js";
import { WORKOUT_TYPES, label, numberOr, todayISO } from "../utils.js";
import Field from "./Field.jsx";
import { ErrorNote } from "./Notice.jsx";

export default function WorkoutForm({ initial, onSave, onCancel, submitLabel }) {
  const [form, setForm] = useState({
    date: initial?.date || todayISO(),
    title: initial?.title || "",
    type: initial?.type || "cardio",
    duration_min: initial?.duration_min ?? "30",
    calories_burned: initial?.calories_burned ?? "0",
    intensity: initial?.intensity ?? "3",
    notes: initial?.notes || "",
  });
  const { submit, busy, error } = useSubmit(async () => {
    await onSave({
      date: form.date,
      title: form.title.trim(),
      type: form.type,
      duration_min: numberOr(form.duration_min, 1),
      calories_burned: numberOr(form.calories_burned, 0),
      intensity: numberOr(form.intensity, 3),
      notes: form.notes.trim() || null,
    });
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
        <Field label="Title">
          <input className="input" required maxLength={80} value={form.title} onChange={set("title")} placeholder="Morning flow" />
        </Field>
        <Field label="Date">
          <input className="input" type="date" required value={form.date} onChange={set("date")} />
        </Field>
        <Field label="Type">
          <select className="input" value={form.type} onChange={set("type")}>
            {WORKOUT_TYPES.map((type) => (
              <option key={type} value={type}>
                {label(type)}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Duration (min)">
          <input className="input" type="number" min="1" max="600" required value={form.duration_min} onChange={set("duration_min")} />
        </Field>
        <Field label="Calories burned">
          <input className="input" type="number" min="0" max="5000" value={form.calories_burned} onChange={set("calories_burned")} />
        </Field>
        <Field label={`Intensity, ${form.intensity} of 5`}>
          <input className="range" type="range" min="1" max="5" value={form.intensity} onChange={set("intensity")} />
        </Field>
        <Field label="Notes">
          <textarea className="input" rows={2} maxLength={500} value={form.notes} onChange={set("notes")} />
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
