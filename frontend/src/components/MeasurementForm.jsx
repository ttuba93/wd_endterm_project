import { useState } from "react";
import { useSubmit } from "../hooks/useSubmit.js";
import { numberOr, numberOrNull, todayISO } from "../utils.js";
import Field from "./Field.jsx";
import { ErrorNote } from "./Notice.jsx";

export default function MeasurementForm({ initial, defaults, onSave, onCancel, submitLabel }) {
  const [form, setForm] = useState({
    date: initial?.date || todayISO(),
    weight_kg: initial?.weight_kg ?? defaults?.weight_kg ?? "",
    height_cm: initial?.height_cm ?? defaults?.height_cm ?? "",
    waist_cm: initial?.waist_cm ?? "",
    hips_cm: initial?.hips_cm ?? "",
    chest_cm: initial?.chest_cm ?? "",
    body_fat_pct: initial?.body_fat_pct ?? "",
    notes: initial?.notes || "",
  });
  const { submit, busy, error } = useSubmit(async () => {
    await onSave({
      date: form.date,
      weight_kg: numberOr(form.weight_kg, 0),
      height_cm: numberOrNull(form.height_cm),
      waist_cm: numberOrNull(form.waist_cm),
      hips_cm: numberOrNull(form.hips_cm),
      chest_cm: numberOrNull(form.chest_cm),
      body_fat_pct: numberOrNull(form.body_fat_pct),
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
        <Field label="Date">
          <input className="input" type="date" required value={form.date} onChange={set("date")} />
        </Field>
        <Field label="Weight (kg)">
          <input className="input" type="number" min="20" max="400" step="0.1" required value={form.weight_kg} onChange={set("weight_kg")} />
        </Field>
        <Field label="Height (cm)">
          <input className="input" type="number" min="80" max="250" step="0.1" value={form.height_cm} onChange={set("height_cm")} />
        </Field>
        <Field label="Waist (cm)">
          <input className="input" type="number" min="30" max="250" step="0.1" value={form.waist_cm} onChange={set("waist_cm")} />
        </Field>
        <Field label="Hips (cm)">
          <input className="input" type="number" min="30" max="250" step="0.1" value={form.hips_cm} onChange={set("hips_cm")} />
        </Field>
        <Field label="Chest (cm)">
          <input className="input" type="number" min="30" max="250" step="0.1" value={form.chest_cm} onChange={set("chest_cm")} />
        </Field>
        <Field label="Body fat (%)">
          <input className="input" type="number" min="2" max="70" step="0.1" value={form.body_fat_pct} onChange={set("body_fat_pct")} />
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
