import { useState } from "react";
import LineChart from "../components/LineChart.jsx";
import MeasurementForm from "../components/MeasurementForm.jsx";
import Pagination from "../components/Pagination.jsx";
import { Empty, ErrorNote, Loading } from "../components/Notice.jsx";
import { useAsync } from "../hooks/useAsync.js";
import { useUrlState } from "../hooks/useUrlState.js";
import { measurementService } from "../services/measurementService.js";
import { formatDate } from "../utils.js";

const DEFAULTS = { date_from: "", date_to: "", sort: "date", order: "desc", page: "1", new: "" };

function value(number, unit) {
  return number === null || number === undefined ? "–" : `${number} ${unit}`;
}

export default function Body() {
  const [filters, setFilters] = useUrlState(DEFAULTS);
  const [editingId, setEditingId] = useState(null);
  const [actionError, setActionError] = useState("");
  const creating = filters.new === "1";

  const list = useAsync(
    () =>
      measurementService.list({
        date_from: filters.date_from,
        date_to: filters.date_to,
        sort: filters.sort,
        order: filters.order,
        page: filters.page,
        page_size: 8,
      }),
    [filters.date_from, filters.date_to, filters.sort, filters.order, filters.page],
  );
  const trend = useAsync(
    () => measurementService.list({ date_from: filters.date_from, date_to: filters.date_to, sort: "date", order: "asc", page_size: 50 }),
    [filters.date_from, filters.date_to],
  );

  function refresh() {
    list.reload();
    trend.reload();
  }

  async function handleCreate(payload) {
    await measurementService.create(payload);
    setFilters({ new: "" });
    refresh();
  }

  async function handleUpdate(id, payload) {
    await measurementService.update(id, payload);
    setEditingId(null);
    refresh();
  }

  async function handleDelete(item) {
    if (!window.confirm(`Delete the measurement from ${formatDate(item.date)}?`)) return;
    setActionError("");
    try {
      await measurementService.remove(item.id);
      if (list.data.items.length === 1 && Number(filters.page) > 1) setFilters({ page: Number(filters.page) - 1 });
      else refresh();
    } catch (error) {
      setActionError(error.message);
    }
  }

  const page = list.data;
  const series = trend.data?.items.map((item) => ({ date: item.date, value: item.weight_kg })) || [];
  const first = series[0];
  const last = series[series.length - 1];
  const change = first && last && series.length > 1 ? Math.round((last.value - first.value) * 10) / 10 : null;
  const latestWithHeight = page?.items.find((item) => item.height_cm);

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Body</h1>
          <p className="muted">Your measurements and how they change over time.</p>
        </div>
        {!creating && (
          <button type="button" className="btn" onClick={() => setFilters({ new: "1" })}>
            Add measurements
          </button>
        )}
      </header>

      {creating && (
        <MeasurementForm
          defaults={{ weight_kg: last?.value, height_cm: latestWithHeight?.height_cm }}
          submitLabel="Save measurements"
          onSave={handleCreate}
          onCancel={() => setFilters({ new: "" })}
        />
      )}

      {series.length > 1 && (
        <section className="panel">
          <div className="row-between">
            <h2>Weight trend</h2>
            {change !== null && (
              <span className="tag tag-strong">
                {change > 0 ? "+" : ""}
                {change} kg over this period
              </span>
            )}
          </div>
          <LineChart points={series} unit="kg" title="Weight over time" />
        </section>
      )}

      <section className="filters panel" aria-label="Filter measurements">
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
          <option value="weight">Sort by weight</option>
          <option value="waist">Sort by waist</option>
        </select>
        <select className="input" aria-label="Order" value={filters.order} onChange={(event) => setFilters({ order: event.target.value })}>
          <option value="desc">Highest or latest first</option>
          <option value="asc">Lowest or earliest first</option>
        </select>
      </section>

      <ErrorNote message={list.error || trend.error || actionError} />
      {list.loading && !page && <Loading text="Loading measurements…" />}
      {page && page.items.length === 0 && <Empty title="No measurements yet">Add your first entry to start a trend line.</Empty>}

      <div className="stack">
        {page?.items.map((item) =>
          editingId === item.id ? (
            <MeasurementForm key={item.id} initial={item} submitLabel="Save changes" onSave={(payload) => handleUpdate(item.id, payload)} onCancel={() => setEditingId(null)} />
          ) : (
            <article key={item.id} className="panel item">
              <span className="item-icon" aria-hidden="true">
                📏
              </span>
              <div className="item-main">
                <h2>{formatDate(item.date, { weekday: "short", day: "numeric", month: "long", year: "numeric" })}</h2>
                <div className="chip-row">
                  <span className="tag tag-strong">{item.weight_kg} kg</span>
                  <span className="tag">Waist {value(item.waist_cm, "cm")}</span>
                  <span className="tag">Hips {value(item.hips_cm, "cm")}</span>
                  <span className="tag">Chest {value(item.chest_cm, "cm")}</span>
                  <span className="tag">Body fat {value(item.body_fat_pct, "%")}</span>
                  <span className="tag">Height {value(item.height_cm, "cm")}</span>
                </div>
                {item.notes && <p className="muted small">{item.notes}</p>}
              </div>
              <div className="item-actions">
                <button type="button" className="btn btn-ghost btn-small" onClick={() => setEditingId(item.id)}>
                  Edit
                </button>
                <button type="button" className="btn btn-danger btn-small" onClick={() => handleDelete(item)}>
                  Delete
                </button>
              </div>
            </article>
          ),
        )}
      </div>

      {page && <Pagination page={page.page} pages={page.pages} total={page.total} onChange={(next) => setFilters({ page: next })} />}
    </>
  );
}
