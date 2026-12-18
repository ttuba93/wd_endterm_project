import { useState } from "react";
import { Link } from "react-router-dom";
import Pagination from "../components/Pagination.jsx";
import SearchBox from "../components/SearchBox.jsx";
import WorkoutForm from "../components/WorkoutForm.jsx";
import { Empty, ErrorNote, Loading } from "../components/Notice.jsx";
import { useAsync } from "../hooks/useAsync.js";
import { useUrlState } from "../hooks/useUrlState.js";
import { workoutService } from "../services/workoutService.js";
import { TYPE_EMOJI, WORKOUT_TYPES, formatDate, label } from "../utils.js";

const DEFAULTS = { q: "", type: "", date_from: "", date_to: "", sort: "date", order: "desc", page: "1", new: "" };

export default function Workouts() {
  const [filters, setFilters] = useUrlState(DEFAULTS);
  const [editingId, setEditingId] = useState(null);
  const [actionError, setActionError] = useState("");
  const creating = filters.new === "1";

  const list = useAsync(
    () =>
      workoutService.list({
        q: filters.q,
        type: filters.type,
        date_from: filters.date_from,
        date_to: filters.date_to,
        sort: filters.sort,
        order: filters.order,
        page: filters.page,
        page_size: 8,
      }),
    [filters.q, filters.type, filters.date_from, filters.date_to, filters.sort, filters.order, filters.page],
  );

  async function handleCreate(payload) {
    await workoutService.create(payload);
    setFilters({ new: "" });
    list.reload();
  }

  async function handleUpdate(id, payload) {
    await workoutService.update(id, payload);
    setEditingId(null);
    list.reload();
  }

  async function handleDelete(workout) {
    if (!window.confirm(`Delete “${workout.title}”? This also removes its exercises.`)) return;
    setActionError("");
    try {
      await workoutService.remove(workout.id);
      if (list.data.items.length === 1 && Number(filters.page) > 1) setFilters({ page: Number(filters.page) - 1 });
      else list.reload();
    } catch (error) {
      setActionError(error.message);
    }
  }

  const page = list.data;

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Workouts</h1>
          <p className="muted">Every session you have logged, newest first.</p>
        </div>
        {!creating && (
          <button type="button" className="btn" onClick={() => setFilters({ new: "1" })}>
            New workout
          </button>
        )}
      </header>

      {creating && <WorkoutForm submitLabel="Save workout" onSave={handleCreate} onCancel={() => setFilters({ new: "" })} />}

      <section className="filters panel" aria-label="Filter workouts">
        <SearchBox value={filters.q} onChange={(value) => setFilters({ q: value })} placeholder="Search title or notes" />
        <select className="input" aria-label="Type" value={filters.type} onChange={(event) => setFilters({ type: event.target.value })}>
          <option value="">All types</option>
          {WORKOUT_TYPES.map((type) => (
            <option key={type} value={type}>
              {label(type)}
            </option>
          ))}
        </select>
        <label className="inline-field">
          From
          <input className="input" type="date" value={filters.date_from} max={filters.date_to || undefined} onChange={(event) => setFilters({ date_from: event.target.value })} />
        </label>
        <label className="inline-field">
          To
          <input className="input" type="date" value={filters.date_to} min={filters.date_from || undefined} onChange={(event) => setFilters({ date_to: event.target.value })} />
        </label>
        <select className="input" aria-label="Sort by" value={filters.sort} onChange={(event) => setFilters({ sort: event.target.value })}>
          <option value="date">Sort by date</option>
          <option value="duration">Sort by duration</option>
          <option value="calories">Sort by calories</option>
          <option value="title">Sort by title</option>
        </select>
        <select className="input" aria-label="Order" value={filters.order} onChange={(event) => setFilters({ order: event.target.value })}>
          <option value="desc">Highest first</option>
          <option value="asc">Lowest first</option>
        </select>
      </section>

      <ErrorNote message={list.error || actionError} />
      {list.loading && !page && <Loading text="Loading workouts…" />}
      {page && page.items.length === 0 && (
        <Empty title="No workouts here yet">Log your first session with “New workout”, or loosen the filters above.</Empty>
      )}

      <div className="stack">
        {page?.items.map((workout) =>
          editingId === workout.id ? (
            <WorkoutForm
              key={workout.id}
              initial={workout}
              submitLabel="Save changes"
              onSave={(payload) => handleUpdate(workout.id, payload)}
              onCancel={() => setEditingId(null)}
            />
          ) : (
            <article key={workout.id} className="panel item">
              <span className="item-icon" aria-hidden="true">
                {TYPE_EMOJI[workout.type]}
              </span>
              <div className="item-main">
                <h2>
                  <Link to={`/workouts/${workout.id}`}>{workout.title}</Link>
                </h2>
                <div className="chip-row">
                  <span className="tag">{label(workout.type)}</span>
                  <span className="tag">{formatDate(workout.date)}</span>
                  <span className="tag">{workout.duration_min} min</span>
                  <span className="tag">{workout.calories_burned} kcal</span>
                  <span className="tag">Intensity {workout.intensity}/5</span>
                  {workout.exercises.length > 0 && <span className="tag">{workout.exercises.length} exercises</span>}
                </div>
                {workout.notes && <p className="muted small">{workout.notes}</p>}
              </div>
              <div className="item-actions">
                <Link className="btn btn-ghost btn-small" to={`/workouts/${workout.id}`}>
                  Open
                </Link>
                <button type="button" className="btn btn-ghost btn-small" onClick={() => setEditingId(workout.id)}>
                  Edit
                </button>
                <button type="button" className="btn btn-danger btn-small" onClick={() => handleDelete(workout)}>
                  Delete
                </button>
              </div>
            </article>
          ),
        )}
      </div>

      {page && <Pagination page={page.page} pages={page.pages} total={page.total} onChange={(value) => setFilters({ page: value })} />}
    </>
  );
}
