import { useState } from "react";
import BarChart from "../components/BarChart.jsx";
import DayNav from "../components/DayNav.jsx";
import Pagination from "../components/Pagination.jsx";
import ProgressBar from "../components/ProgressBar.jsx";
import { Empty, ErrorNote, Loading } from "../components/Notice.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useAsync } from "../hooks/useAsync.js";
import { useSubmit } from "../hooks/useSubmit.js";
import { useUrlState } from "../hooks/useUrlState.js";
import { statsService } from "../services/statsService.js";
import { waterService } from "../services/waterService.js";
import { todayISO } from "../utils.js";

const DEFAULTS = { date: todayISO(), sort: "time", order: "desc", page: "1" };
const QUICK_AMOUNTS = [150, 250, 330, 500];

export default function Water() {
  const { user } = useAuth();
  const [filters, setFilters] = useUrlState(DEFAULTS);
  const [custom, setCustom] = useState("");
  const [actionError, setActionError] = useState("");

  const list = useAsync(
    () => waterService.list({ date: filters.date, sort: filters.sort, order: filters.order, page: filters.page, page_size: 8 }),
    [filters.date, filters.sort, filters.order, filters.page],
  );
  const summary = useAsync(() => statsService.daily(filters.date), [filters.date]);
  const week = useAsync(() => statsService.weekly(filters.date, 7), [filters.date]);

  function refresh() {
    list.reload();
    summary.reload();
    week.reload();
  }

  const add = useSubmit(async (amount) => {
    await waterService.add({ date: filters.date, amount_ml: amount });
    setCustom("");
    refresh();
  });

  async function handleDelete(log) {
    setActionError("");
    try {
      await waterService.remove(log.id);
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
          <h1>Water</h1>
          <p className="muted">Every glass counts.</p>
        </div>
      </header>

      <DayNav date={filters.date} onChange={(value) => setFilters({ date: value })} />

      {totals && (
        <section className="panel summary">
          <div>
            <strong className="big">
              {totals.water_ml} <small>of {totals.water_goal_ml} ml</small>
            </strong>
            <ProgressBar value={totals.water_ml} max={totals.water_goal_ml} color="var(--sky-deep)" label="Water against your goal" />
            <p className="muted small">
              {totals.water_ml >= totals.water_goal_ml
                ? "Goal reached. Lovely."
                : `${totals.water_goal_ml - totals.water_ml} ml to go.`}
            </p>
          </div>
          <div>
            <p className="field-label">Add water</p>
            <div className="chip-row">
              {QUICK_AMOUNTS.map((amount) => (
                <button key={amount} type="button" className="chip" disabled={add.busy} onClick={() => add.submit(amount)}>
                  +{amount} ml
                </button>
              ))}
            </div>
            <form
              className="inline-form"
              onSubmit={(event) => {
                event.preventDefault();
                add.submit(Number(custom));
              }}
            >
              <input className="input input-narrow" type="number" min="50" max="2000" step="10" required aria-label="Custom amount in ml" placeholder="ml" value={custom} onChange={(event) => setCustom(event.target.value)} />
              <button className="btn btn-small" disabled={add.busy}>
                Add custom amount
              </button>
            </form>
          </div>
        </section>
      )}

      <ErrorNote message={add.error || list.error || summary.error || actionError} />

      {week.data && (
        <section className="panel">
          <h2>The seven days up to this day</h2>
          <BarChart points={week.data} valueKey="water_ml" color="var(--sky-deep)" goal={user.water_goal_ml} unit="ml" title="Water per day for the seven days up to the selected day" />
        </section>
      )}

      <section className="filters panel" aria-label="Sort water entries">
        <select className="input" aria-label="Sort by" value={filters.sort} onChange={(event) => setFilters({ sort: event.target.value })}>
          <option value="time">Sort by time</option>
          <option value="amount">Sort by amount</option>
        </select>
        <select className="input" aria-label="Order" value={filters.order} onChange={(event) => setFilters({ order: event.target.value })}>
          <option value="desc">Highest or latest first</option>
          <option value="asc">Lowest or earliest first</option>
        </select>
      </section>

      {list.loading && !page && <Loading text="Loading entries…" />}
      {page && page.items.length === 0 && <Empty title="No water logged for this day">Tap an amount above when you take a sip.</Empty>}

      {page && page.items.length > 0 && (
      <ul className="rows panel">
        {page.items.map((log) => (
          <li key={log.id} className="row">
            <div className="row-main">
              <strong>{log.amount_ml} ml</strong>
              <span className="muted small">{new Date(log.created_at).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</span>
            </div>
            <button type="button" className="btn btn-danger btn-small" onClick={() => handleDelete(log)}>
              Delete
            </button>
          </li>
        ))}
      </ul>
      )}

      {page && <Pagination page={page.page} pages={page.pages} total={page.total} onChange={(value) => setFilters({ page: value })} />}
    </>
  );
}
