export function toISO(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function todayISO() {
  return toISO(new Date());
}

export function shiftDay(iso, delta) {
  const [y, m, d] = iso.split("-").map(Number);
  return toISO(new Date(y, m - 1, d + delta));
}

export function formatDate(iso, options = { day: "numeric", month: "short", year: "numeric" }) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", options);
}

export function numberOrNull(value) {
  if (value === "" || value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isNaN(n) ? null : n;
}

export function numberOr(value, fallback = 0) {
  const n = numberOrNull(value);
  return n === null ? fallback : n;
}

export function label(value) {
  return String(value).replace(/_/g, " ");
}

export const WORKOUT_TYPES = ["cardio", "strength", "yoga", "pilates", "stretching", "dance", "walking", "other"];
export const MEAL_TYPES = ["breakfast", "lunch", "dinner", "snack"];
export const MUSCLE_GROUPS = ["full_body", "legs", "glutes", "core", "arms", "back", "chest", "shoulders"];
export const DIFFICULTIES = ["beginner", "intermediate", "advanced"];

export const TYPE_EMOJI = {
  cardio: "🏃‍♀️",
  strength: "🏋️‍♀️",
  yoga: "🧘‍♀️",
  pilates: "🤸‍♀️",
  stretching: "🙆‍♀️",
  dance: "💃",
  walking: "🚶‍♀️",
  other: "✨",
};

export const MEAL_EMOJI = { breakfast: "🥣", lunch: "🥗", dinner: "🍝", snack: "🍓" };
