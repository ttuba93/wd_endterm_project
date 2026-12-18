import { formatDate, shiftDay, todayISO } from "../utils.js";

export default function DayNav({ date, onChange }) {
  const today = todayISO();
  return (
    <div className="day-nav">
      <button type="button" className="btn btn-ghost btn-small" onClick={() => onChange(shiftDay(date, -1))}>
        Previous day
      </button>
      <div className="day-nav-center">
        <strong>{date === today ? "Today" : formatDate(date, { weekday: "long", day: "numeric", month: "long" })}</strong>
        <input
          type="date"
          className="input input-compact"
          value={date}
          max={today}
          aria-label="Choose day"
          onChange={(event) => event.target.value && onChange(event.target.value)}
        />
      </div>
      <button
        type="button"
        className="btn btn-ghost btn-small"
        disabled={date >= today}
        onClick={() => onChange(shiftDay(date, 1))}
      >
        Next day
      </button>
    </div>
  );
}
