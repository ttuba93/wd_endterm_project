import { useState } from "react";
import DayNav from "../components/DayNav.jsx";
import MealForm from "../components/MealForm.jsx";
import Pagination from "../components/Pagination.jsx";
import ProgressBar from "../components/ProgressBar.jsx";
import SearchBox from "../components/SearchBox.jsx";
import { Empty, ErrorNote, Loading } from "../components/Notice.jsx";
import { useAsync } from "../hooks/useAsync.js";
import { useUrlState } from "../hooks/useUrlState.js";
import { mealService } from "../services/mealService.js";
import { statsService } from "../services/statsService.js";
import { MEAL_EMOJI, MEAL_TYPES, label, todayISO } from "../utils.js";

const DEFAULTS = { date: todayISO(), q: "", meal_type: "", sort: "date", order: "desc", page: "1", new: "" };

export default function Meals() {
  const [filters, setFilters] = useUrlState(DEFAULTS);
  const [editingId, setEditingId] = useState(null);
  const [actionError, setActionError] = useState("");
  const creating = filters.new === "1";

  const list = useAsync(
    () =>
      mealService.list({
        date: filters.date,
        q: filters.q,
        meal_type: filters.meal_type,
        sort: filters.sort,
        order: filters.order,
        page: filters.page,
        page_size: 8,
      }),
    [filters.date, filters.q, filters.meal_type, filters.sort, filters.order, filters.page],
  );
  const summary = useAsync(() => statsService.daily(filters.date), [filters.date]);

  function refresh() {
    list.reload();
    summary.reload();
  }

  async function handleCreate(payload) {
    await mealService.create(payload);
    setFilters({ new: "" });
    refresh();
  }

  async function handleUpdate(id, payload) {
    await mealService.update(id, payload);
    setEditingId(null);
    refresh();
  }

  async function handleDelete(meal) {
    if (!window.confirm(`Delete “${meal.name}”?`)) return;
    setActionError("");
    try {
      await mealService.remove(meal.id);
      if (list.data.items.length === 1 && Number(filters.page) > 1) setFilters({ page: Number(filters.page) - 1 });
      else refresh();
    } catch (error) {
      setActionError(error.message);
    }
  }

  const page = list.data;
  const totals = summary.data;

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Meals</h1>
          <p className="muted">What you ate, day by day.</p>
        </div>
        {!creating && (
          <button type="button" className="btn" onClick={() => setFilters({ new: "1" })}>
            Add a meal
          </button>
        )}
      </header>

      <DayNav date={filters.date} onChange={(value) => setFilters({ date: value })} />

      {totals && (
        <section className="panel summary">
          <div>
            <strong className="big">
              {totals.calories_in} <small>of {totals.calorie_goal} kcal</small>
            </strong>
            <ProgressBar value={totals.calories_in} max={totals.calorie_goal} color="var(--peach-deep)" label="Calories eaten against your goal" />
          </div>
          <ul className="macros">
            <li>
              <span>Protein</span>
              <strong>{totals.protein_g} g</strong>
            </li>
            <li>
              <span>Carbs</span>
              <strong>{totals.carbs_g} g</strong>
            </li>
            <li>
              <span>Fat</span>
              <strong>{totals.fat_g} g</strong>
            </li>
          </ul>
        </section>
      )}

      {creating && <MealForm date={filters.date} submitLabel="Save meal" onSave={handleCreate} onCancel={() => setFilters({ new: "" })} />}

      <section className="filters panel" aria-label="Filter meals">
        <SearchBox value={filters.q} onChange={(value) => setFilters({ q: value })} placeholder="Search meals" />
        <select className="input" aria-label="Meal type" value={filters.meal_type} onChange={(event) => setFilters({ meal_type: event.target.value })}>
          <option value="">All meals</option>
          {MEAL_TYPES.map((type) => (
            <option key={type} value={type}>
              {label(type)}
            </option>
          ))}
        </select>
        <select className="input" aria-label="Sort by" value={filters.sort} onChange={(event) => setFilters({ sort: event.target.value })}>
          <option value="date">Sort by time added</option>
          <option value="calories">Sort by calories</option>
          <option value="protein">Sort by protein</option>
          <option value="name">Sort by name</option>
        </select>
        <select className="input" aria-label="Order" value={filters.order} onChange={(event) => setFilters({ order: event.target.value })}>
          <option value="desc">Highest first</option>
          <option value="asc">Lowest first</option>
        </select>
      </section>

      <ErrorNote message={list.error || summary.error || actionError} />
      {list.loading && !page && <Loading text="Loading meals…" />}
      {page && page.items.length === 0 && <Empty title="Nothing logged for this view">Use “Add a meal” to start this day.</Empty>}

      <div className="stack">
        {page?.items.map((meal) =>
          editingId === meal.id ? (
            <MealForm key={meal.id} initial={meal} date={filters.date} submitLabel="Save changes" onSave={(payload) => handleUpdate(meal.id, payload)} onCancel={() => setEditingId(null)} />
          ) : (
            <article key={meal.id} className="panel item">
              <span className="item-icon" aria-hidden="true">
                {MEAL_EMOJI[meal.meal_type]}
              </span>
              <div className="item-main">
                <h2>{meal.name}</h2>
                <div className="chip-row">
                  <span className="tag">{label(meal.meal_type)}</span>
                  <span className="tag">{meal.calories} kcal</span>
                  <span className="tag">P {meal.protein_g} g</span>
                  <span className="tag">C {meal.carbs_g} g</span>
                  <span className="tag">F {meal.fat_g} g</span>
                </div>
                {meal.notes && <p className="muted small">{meal.notes}</p>}
              </div>
              <div className="item-actions">
                <button type="button" className="btn btn-ghost btn-small" onClick={() => setEditingId(meal.id)}>
                  Edit
                </button>
                <button type="button" className="btn btn-danger btn-small" onClick={() => handleDelete(meal)}>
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
