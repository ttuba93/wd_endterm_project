import { useState } from "react";
import { useSubmit } from "../hooks/useSubmit.js";
import { MEAL_TYPES, label, numberOr } from "../utils.js";
import Field from "./Field.jsx";
import { ErrorNote } from "./Notice.jsx";

export default function MealForm({ initial, date, onSave, onCancel, submitLabel }) {
  const [form, setForm] = useState({
    date: initial?.date || date,
    meal_type: initial?.meal_type || "breakfast",
    name: initial?.name || "",
    calories: initial?.calories ?? "",
    protein_g: initial?.protein_g ?? "0",
    carbs_g: initial?.carbs_g ?? "0",
    fat_g: initial?.fat_g ?? "0",
    notes: initial?.notes || "",
  });
  const { submit, busy, error } = useSubmit(async () => {
    await onSave({
      date: form.date,
      meal_type: form.meal_type,
      name: form.name.trim(),
      calories: numberOr(form.calories, 0),
      protein_g: numberOr(form.protein_g, 0),
      carbs_g: numberOr(form.carbs_g, 0),
      fat_g: numberOr(form.fat_g, 0),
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
        <Field label="What did you eat?">
          <input className="input" required maxLength={100} value={form.name} onChange={set("name")} placeholder="Berry oatmeal" />
        </Field>
        <Field label="Meal">
          <select className="input" value={form.meal_type} onChange={set("meal_type")}>
            {MEAL_TYPES.map((type) => (
              <option key={type} value={type}>
                {label(type)}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Date">
          <input className="input" type="date" required value={form.date} onChange={set("date")} />
        </Field>
        <Field label="Calories (kcal)">
          <input className="input" type="number" min="0" max="5000" required value={form.calories} onChange={set("calories")} />
        </Field>
        <Field label="Protein (g)">
          <input className="input" type="number" min="0" max="500" step="0.1" value={form.protein_g} onChange={set("protein_g")} />
        </Field>
        <Field label="Carbs (g)">
          <input className="input" type="number" min="0" max="1000" step="0.1" value={form.carbs_g} onChange={set("carbs_g")} />
        </Field>
        <Field label="Fat (g)">
          <input className="input" type="number" min="0" max="500" step="0.1" value={form.fat_g} onChange={set("fat_g")} />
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
