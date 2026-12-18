import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import BloomRings from "../components/BloomRings.jsx";
import Field from "../components/Field.jsx";
import { ErrorNote } from "../components/Notice.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useSubmit } from "../hooks/useSubmit.js";
import { toolsService } from "../services/toolsService.js";

const FEATURES = [
  { icon: "🏋️‍♀️", title: "Workouts", text: "Save every session with its exercises, sets and weights, then see how your week adds up." },
  { icon: "🍓", title: "Meals", text: "Write down what you ate and watch calories and macros fill your day." },
  { icon: "💧", title: "Water", text: "Tap a glass each time you drink and keep a steady pace toward your goal." },
  { icon: "📏", title: "Measurements", text: "Record weight, waist, hips and more, and follow the trend on a calm chart." },
];

function Calculator() {
  const [form, setForm] = useState({ weight_kg: "60", height_cm: "165", age: "25", sex: "female", activity: "moderate" });
  const [result, setResult] = useState(null);
  const { submit, busy, error } = useSubmit(async () => {
    const data = await toolsService.calculate({
      weight_kg: Number(form.weight_kg),
      height_cm: Number(form.height_cm),
      age: Number(form.age),
      sex: form.sex,
      activity: form.activity,
    });
    setResult(data);
  });

  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  return (
    <section className="panel calc" aria-labelledby="calc-title">
      <h2 id="calc-title">What does your body need?</h2>
      <p className="muted">Try the calculator. No account needed.</p>
      <form
        className="form-grid"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <Field label="Weight (kg)">
          <input className="input" type="number" min="20" max="400" step="0.1" required value={form.weight_kg} onChange={set("weight_kg")} />
        </Field>
        <Field label="Height (cm)">
          <input className="input" type="number" min="80" max="250" required value={form.height_cm} onChange={set("height_cm")} />
        </Field>
        <Field label="Age">
          <input className="input" type="number" min="10" max="100" required value={form.age} onChange={set("age")} />
        </Field>
        <Field label="Sex">
          <select className="input" value={form.sex} onChange={set("sex")}>
            <option value="female">Female</option>
            <option value="male">Male</option>
          </select>
        </Field>
        <Field label="Activity level">
          <select className="input" value={form.activity} onChange={set("activity")}>
            <option value="sedentary">Mostly sitting</option>
            <option value="light">Light, 1 to 3 workouts a week</option>
            <option value="moderate">Moderate, 3 to 5 workouts a week</option>
            <option value="active">Very active, 6 or more a week</option>
          </select>
        </Field>
        <div className="form-actions">
          <button className="btn" disabled={busy}>
            {busy ? "Calculating…" : "Calculate"}
          </button>
        </div>
      </form>
      <ErrorNote message={error} />
      {result && (
        <dl className="results">
          <div>
            <dt>BMI</dt>
            <dd>
              {result.bmi}
              <small>{result.bmi_category}</small>
            </dd>
          </div>
          <div>
            <dt>Calories a day</dt>
            <dd>
              {result.daily_calories}
              <small>to maintain weight</small>
            </dd>
          </div>
          <div>
            <dt>Water a day</dt>
            <dd>
              {(result.water_ml / 1000).toFixed(2)} L<small>suggested</small>
            </dd>
          </div>
        </dl>
      )}
    </section>
  );
}

export default function Home() {
  const { user } = useAuth();
  if (user) return <Navigate to="/dashboard" replace />;

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <h1>Small habits, in full bloom.</h1>
          <p className="lead">
            Log your workouts, meals, water and body measurements in one soft, simple place, and see your day come together.
          </p>
          <div className="hero-actions">
            <Link to="/register" className="btn btn-large">
              Create a free account
            </Link>
            <Link to="/library" className="btn btn-ghost btn-large">
              Browse exercises
            </Link>
          </div>
        </div>
        <div className="hero-art">
          <BloomRings water={0.8} food={0.62} move={0.45} size={300} />
          <ul className="legend">
            <li>
              <i style={{ background: "var(--sky)" }} /> Water
            </li>
            <li>
              <i style={{ background: "var(--peach)" }} /> Food
            </li>
            <li>
              <i style={{ background: "var(--lilac)" }} /> Movement
            </li>
          </ul>
        </div>
      </section>

      <section className="feature-grid" aria-label="What you can track">
        {FEATURES.map((feature) => (
          <article key={feature.title} className="feature">
            <span className="feature-icon" aria-hidden="true">
              {feature.icon}
            </span>
            <h3>{feature.title}</h3>
            <p>{feature.text}</p>
          </article>
        ))}
      </section>

      <Calculator />
    </>
  );
}
