import { useState } from "react";
import { Link } from "react-router-dom";
import ExerciseForm from "../components/ExerciseForm.jsx";
import Pagination from "../components/Pagination.jsx";
import SearchBox from "../components/SearchBox.jsx";
import { Empty, ErrorNote, Loading } from "../components/Notice.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useAsync } from "../hooks/useAsync.js";
import { useUrlState } from "../hooks/useUrlState.js";
import { exerciseService } from "../services/exerciseService.js";
import { DIFFICULTIES, MUSCLE_GROUPS, TYPE_EMOJI, WORKOUT_TYPES, label } from "../utils.js";

const DEFAULTS = { q: "", category: "", muscle_group: "", difficulty: "", sort: "name", order: "asc", page: "1", new: "" };

export default function Library() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [filters, setFilters] = useUrlState(DEFAULTS);
  const [editingId, setEditingId] = useState(null);
  const [actionError, setActionError] = useState("");
  const creating = isAdmin && filters.new === "1";

  const list = useAsync(
    () =>
      exerciseService.list({
        q: filters.q,
        category: filters.category,
        muscle_group: filters.muscle_group,
        difficulty: filters.difficulty,
        sort: filters.sort,
        order: filters.order,
        page: filters.page,
        page_size: 9,
      }),
    [filters.q, filters.category, filters.muscle_group, filters.difficulty, filters.sort, filters.order, filters.page],
  );

  async function handleCreate(payload) {
    await exerciseService.create(payload);
    setFilters({ new: "" });
    list.reload();
  }

  async function handleUpdate(id, payload) {
    await exerciseService.update(id, payload);
    setEditingId(null);
    list.reload();
  }

  async function handleDelete(exercise) {
    if (!window.confirm(`Remove “${exercise.name}” from the library?`)) return;
    setActionError("");
    try {
      await exerciseService.remove(exercise.id);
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
          <h1>Exercise library</h1>
          <p className="muted">Moves to try, with notes on how to do them well.</p>
        </div>
        {isAdmin && !creating && (
          <button type="button" className="btn" onClick={() => setFilters({ new: "1" })}>
            Add exercise
          </button>
        )}
      </header>

      {!user && (
        <aside className="banner">
          <p>
            Like something? <Link to="/register">Create a free account</Link> to log workouts with your own sets, reps and weights.
          </p>
        </aside>
      )}

      {creating && <ExerciseForm submitLabel="Add to library" onSave={handleCreate} onCancel={() => setFilters({ new: "" })} />}

      <section className="filters panel" aria-label="Filter exercises">
        <SearchBox value={filters.q} onChange={(value) => setFilters({ q: value })} placeholder="Search exercises" />
        <select className="input" aria-label="Category" value={filters.category} onChange={(event) => setFilters({ category: event.target.value })}>
          <option value="">All categories</option>
          {WORKOUT_TYPES.map((value) => (
            <option key={value} value={value}>
              {label(value)}
            </option>
          ))}
        </select>
        <select className="input" aria-label="Muscle group" value={filters.muscle_group} onChange={(event) => setFilters({ muscle_group: event.target.value })}>
          <option value="">All muscle groups</option>
          {MUSCLE_GROUPS.map((value) => (
            <option key={value} value={value}>
              {label(value)}
            </option>
          ))}
        </select>
        <select className="input" aria-label="Difficulty" value={filters.difficulty} onChange={(event) => setFilters({ difficulty: event.target.value })}>
          <option value="">Any difficulty</option>
          {DIFFICULTIES.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
        <select className="input" aria-label="Sort by" value={filters.sort} onChange={(event) => setFilters({ sort: event.target.value })}>
          <option value="name">Sort by name</option>
          <option value="category">Sort by category</option>
          <option value="muscle_group">Sort by muscle group</option>
        </select>
        <select className="input" aria-label="Order" value={filters.order} onChange={(event) => setFilters({ order: event.target.value })}>
          <option value="asc">A to Z</option>
          <option value="desc">Z to A</option>
        </select>
      </section>

      <ErrorNote message={list.error || actionError} />
      {list.loading && !page && <Loading text="Loading exercises…" />}
      {page && page.items.length === 0 && <Empty title="No exercises match">Try a different search or clear a filter.</Empty>}

      <div className="card-grid">
        {page?.items.map((exercise) =>
          editingId === exercise.id ? (
            <div key={exercise.id} className="card-wide">
              <ExerciseForm initial={exercise} submitLabel="Save changes" onSave={(payload) => handleUpdate(exercise.id, payload)} onCancel={() => setEditingId(null)} />
            </div>
          ) : (
            <article key={exercise.id} className="panel exercise">
              <span className="item-icon" aria-hidden="true">
                {TYPE_EMOJI[exercise.category]}
              </span>
              <h2>{exercise.name}</h2>
              <div className="chip-row">
                <span className="tag">{label(exercise.category)}</span>
                <span className="tag">{label(exercise.muscle_group)}</span>
                <span className={`tag level level-${exercise.difficulty}`}>{exercise.difficulty}</span>
              </div>
              {exercise.description && <p className="muted small">{exercise.description}</p>}
              {isAdmin && (
                <div className="item-actions">
                  <button type="button" className="btn btn-ghost btn-small" onClick={() => setEditingId(exercise.id)}>
                    Edit
                  </button>
                  <button type="button" className="btn btn-danger btn-small" onClick={() => handleDelete(exercise)}>
                    Delete
                  </button>
                </div>
              )}
            </article>
          ),
        )}
      </div>

      {page && <Pagination page={page.page} pages={page.pages} total={page.total} onChange={(value) => setFilters({ page: value })} />}
    </>
  );
}
