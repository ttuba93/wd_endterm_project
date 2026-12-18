import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Field from "../components/Field.jsx";
import WorkoutForm from "../components/WorkoutForm.jsx";
import { ErrorNote, Loading } from "../components/Notice.jsx";
import { useAsync } from "../hooks/useAsync.js";
import { useSubmit } from "../hooks/useSubmit.js";
import { workoutService } from "../services/workoutService.js";
import { TYPE_EMOJI, formatDate, label, numberOrNull } from "../utils.js";

const EMPTY = { name: "", sets: "3", reps: "10", weight_kg: "" };

function ExerciseRow({ exercise, onSave, onRemove }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    name: exercise.name,
    sets: String(exercise.sets),
    reps: String(exercise.reps),
    weight_kg: exercise.weight_kg ?? "",
  });
  const { submit, busy, error } = useSubmit(async () => {
    await onSave(exercise.id, {
      name: form.name.trim(),
      sets: Number(form.sets),
      reps: Number(form.reps),
      weight_kg: numberOrNull(form.weight_kg),
    });
    setEditing(false);
  });
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  if (!editing) {
    return (
      <li className="row">
        <div className="row-main">
          <strong>{exercise.name}</strong>
          <span className="muted small">
            {exercise.sets} sets of {exercise.reps}
            {exercise.weight_kg !== null ? ` with ${exercise.weight_kg} kg` : ""}
          </span>
        </div>
        <div className="item-actions">
          <button type="button" className="btn btn-ghost btn-small" onClick={() => setEditing(true)}>
            Edit
          </button>
          <button type="button" className="btn btn-danger btn-small" onClick={() => onRemove(exercise)}>
            Remove
          </button>
        </div>
      </li>
    );
  }

  return (
    <li className="row row-edit">
      <form
        className="inline-form"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <input className="input" aria-label="Exercise name" required maxLength={80} value={form.name} onChange={set("name")} />
        <input className="input input-narrow" aria-label="Sets" type="number" min="1" max="30" required value={form.sets} onChange={set("sets")} />
        <input className="input input-narrow" aria-label="Reps" type="number" min="1" max="500" required value={form.reps} onChange={set("reps")} />
        <input className="input input-narrow" aria-label="Weight in kg" type="number" min="0" max="500" step="0.5" value={form.weight_kg} onChange={set("weight_kg")} placeholder="kg" />
        <button className="btn btn-small" disabled={busy}>
          Save
        </button>
        <button type="button" className="btn btn-ghost btn-small" onClick={() => setEditing(false)}>
          Cancel
        </button>
      </form>
      <ErrorNote message={error} />
    </li>
  );
}

export default function WorkoutDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const detail = useAsync(() => workoutService.get(id), [id]);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [actionError, setActionError] = useState("");
  const addExercise = useSubmit(async () => {
    await workoutService.addExercise(id, {
      name: form.name.trim(),
      sets: Number(form.sets),
      reps: Number(form.reps),
      weight_kg: numberOrNull(form.weight_kg),
    });
    setForm(EMPTY);
    detail.reload();
  });

  const workout = detail.data;
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  async function saveWorkout(payload) {
    await workoutService.update(id, payload);
    setEditing(false);
    detail.reload();
  }

  async function saveExercise(exerciseId, payload) {
    await workoutService.updateExercise(id, exerciseId, payload);
    detail.reload();
  }

  async function removeExercise(exercise) {
    setActionError("");
    try {
      await workoutService.removeExercise(id, exercise.id);
      detail.reload();
    } catch (error) {
      setActionError(error.message);
    }
  }

  async function removeWorkout() {
    if (!window.confirm("Delete this workout and all its exercises?")) return;
    try {
      await workoutService.remove(id);
      navigate("/workouts", { replace: true });
    } catch (error) {
      setActionError(error.message);
    }
  }

  if (detail.loading && !workout) return <Loading text="Loading workout…" />;
  if (detail.error)
    return (
      <section className="panel narrow center">
        <h1>Workout unavailable</h1>
        <ErrorNote message={detail.error} />
        <Link to="/workouts" className="btn">
          Back to workouts
        </Link>
      </section>
    );

  return (
    <>
      <p className="crumb">
        <Link to="/workouts">All workouts</Link>
      </p>
      {editing ? (
        <WorkoutForm initial={workout} submitLabel="Save changes" onSave={saveWorkout} onCancel={() => setEditing(false)} />
      ) : (
        <header className="panel detail-head">
          <span className="item-icon item-icon-large" aria-hidden="true">
            {TYPE_EMOJI[workout.type]}
          </span>
          <div className="item-main">
            <h1>{workout.title}</h1>
            <div className="chip-row">
              <span className="tag">{label(workout.type)}</span>
              <span className="tag">{formatDate(workout.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</span>
              <span className="tag">{workout.duration_min} min</span>
              <span className="tag">{workout.calories_burned} kcal</span>
              <span className="tag">Intensity {workout.intensity}/5</span>
            </div>
            {workout.notes && <p className="muted">{workout.notes}</p>}
          </div>
          <div className="item-actions">
            <button type="button" className="btn btn-ghost btn-small" onClick={() => setEditing(true)}>
              Edit
            </button>
            <button type="button" className="btn btn-danger btn-small" onClick={removeWorkout}>
              Delete
            </button>
          </div>
        </header>
      )}

      <ErrorNote message={actionError} />

      <section className="panel">
        <h2>Exercises</h2>
        {workout.exercises.length === 0 ? (
          <p className="muted">Nothing added yet. Add the moves you did below.</p>
        ) : (
          <ul className="rows">
            {workout.exercises.map((exercise) => (
              <ExerciseRow key={exercise.id} exercise={exercise} onSave={saveExercise} onRemove={removeExercise} />
            ))}
          </ul>
        )}

        <form
          className="form-grid add-exercise"
          onSubmit={(event) => {
            event.preventDefault();
            addExercise.submit();
          }}
        >
          <Field label="Exercise">
            <input className="input" required maxLength={80} value={form.name} onChange={set("name")} placeholder="Goblet squat" />
          </Field>
          <Field label="Sets">
            <input className="input" type="number" min="1" max="30" required value={form.sets} onChange={set("sets")} />
          </Field>
          <Field label="Reps">
            <input className="input" type="number" min="1" max="500" required value={form.reps} onChange={set("reps")} />
          </Field>
          <Field label="Weight (kg)">
            <input className="input" type="number" min="0" max="500" step="0.5" value={form.weight_kg} onChange={set("weight_kg")} />
          </Field>
          <div className="form-actions">
            <button className="btn" disabled={addExercise.busy}>
              {addExercise.busy ? "Adding…" : "Add exercise"}
            </button>
          </div>
        </form>
        <ErrorNote message={addExercise.error} />
        <p className="muted small">
          Need ideas? Look through the <Link to="/library">exercise library</Link>.
        </p>
      </section>
    </>
  );
}
