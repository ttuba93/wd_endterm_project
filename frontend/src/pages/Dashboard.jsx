import { Link } from "react-router-dom";
import BarChart from "../components/BarChart.jsx";
import BloomRings from "../components/BloomRings.jsx";
import { ErrorNote, Loading } from "../components/Notice.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useAsync } from "../hooks/useAsync.js";
import { useSubmit } from "../hooks/useSubmit.js";
import { statsService } from "../services/statsService.js";
import { waterService } from "../services/waterService.js";
import { formatDate, todayISO } from "../utils.js";

const MOVE_TARGET_MIN = 30;
const QUICK_AMOUNTS = [150, 250, 500];

export default function Dashboard() {
  const { user } = useAuth();
  const today = todayISO();
  const daily = useAsync(() => statsService.daily(today), [today]);
  const weekly = useAsync(() => statsService.weekly(today, 7), [today]);
  const addWater = useSubmit(async (amount) => {
    await waterService.add({ date: today, amount_ml: amount });
    daily.reload();
    weekly.reload();
  });

  const stats = daily.data;

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Hi, {user.username}</h1>
          <p className="muted">{formatDate(today, { weekday: "long", day: "numeric", month: "long" })}</p>
        </div>
        <Link to="/workouts?new=1" className="btn">
          Log a workout
        </Link>
      </header>

      <ErrorNote message={daily.error || weekly.error || addWater.error} />
      {daily.loading && !stats && <Loading text="Gathering your day…" />}

      {stats && (
        <section className="panel today">
          <div className="today-rings">
            <BloomRings
              water={stats.water_ml / stats.water_goal_ml}
              food={stats.calories_in / stats.calorie_goal}
              move={stats.workout_minutes / MOVE_TARGET_MIN}
            />
          </div>
          <div className="today-numbers">
            <div className="stat stat-sky">
              <span className="stat-name">Water</span>
              <strong>
                {stats.water_ml} <small>of {stats.water_goal_ml} ml</small>
              </strong>
              <div className="chip-row">
                {QUICK_AMOUNTS.map((amount) => (
                  <button key={amount} type="button" className="chip" disabled={addWater.busy} onClick={() => addWater.submit(amount)}>
                    +{amount} ml
                  </button>
                ))}
              </div>
            </div>
            <div className="stat stat-peach">
              <span className="stat-name">Food</span>
              <strong>
                {stats.calories_in} <small>of {stats.calorie_goal} kcal</small>
              </strong>
              <span className="muted small">
                Protein {stats.protein_g} g, carbs {stats.carbs_g} g, fat {stats.fat_g} g
              </span>
            </div>
            <div className="stat stat-lilac">
              <span className="stat-name">Movement</span>
              <strong>
                {stats.workout_minutes} <small>of {MOVE_TARGET_MIN} min</small>
              </strong>
              <span className="muted small">
                {stats.workouts_count === 0
                  ? "No workouts yet today"
                  : `${stats.workouts_count} workout${stats.workouts_count > 1 ? "s" : ""}, ${stats.calories_burned} kcal burned`}
              </span>
            </div>
            <div className="stat stat-mint">
              <span className="stat-name">Weight</span>
              <strong>{stats.latest_weight_kg ? `${stats.latest_weight_kg} kg` : "Not logged"}</strong>
              <Link to="/body" className="small">
                {stats.latest_weight_kg ? "Update measurements" : "Add your first measurement"}
              </Link>
            </div>
          </div>
        </section>
      )}

      {weekly.data && (
        <section className="chart-grid" aria-label="Last seven days">
          <article className="panel">
            <h2>Water this week</h2>
            <BarChart points={weekly.data} valueKey="water_ml" color="var(--sky-deep)" goal={user.water_goal_ml} unit="ml" title="Water per day for the last seven days" />
          </article>
          <article className="panel">
            <h2>Calories eaten</h2>
            <BarChart points={weekly.data} valueKey="calories_in" color="var(--peach-deep)" goal={user.calorie_goal} unit="kcal" title="Calories eaten per day for the last seven days" />
          </article>
          <article className="panel">
            <h2>Active minutes</h2>
            <BarChart points={weekly.data} valueKey="workout_minutes" color="var(--lilac-deep)" goal={MOVE_TARGET_MIN} unit="min" title="Workout minutes per day for the last seven days" />
          </article>
        </section>
      )}
    </>
  );
}
