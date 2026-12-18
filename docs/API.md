# Bloom API

Base URL: `http://localhost:8000`. JSON in, JSON out. Interactive docs at `/docs`.

## Conventions

Authentication uses `Authorization: Bearer <access token>`. Access tokens last 15 minutes by default, refresh tokens 7 days.

Errors use `{"detail": "message"}`. Validation errors (422) return `detail` as a list of `{loc, msg, type}` items.

| Status | Meaning |
|---|---|
| 200, 201, 204 | success, created, success without body |
| 400 | request is valid but cannot be applied (empty update, wrong current password) |
| 401 | missing, invalid, expired or revoked token, wrong login |
| 403 | the item belongs to another user, or the endpoint needs the admin role |
| 404 | item does not exist |
| 409 | duplicate (email, measurement date, exercise name) |
| 422 | validation failed |

Paged lists return `{"items": [], "total": 0, "page": 1, "page_size": 10, "pages": 1}`.
Every list accepts `page` (from 1) and `page_size` (1 to 50, default 10), `sort` and `order` (`asc` or `desc`).

Access rules: all data endpoints except the exercise library `GET`, `/tools/calculate` and the auth endpoints need a token. Users only reach their own workouts, meals, water entries and measurements. Writing to the exercise library needs the `admin` role.

## Auth

| Method | Path | Body | Success | Errors |
|---|---|---|---|---|
| POST | `/auth/register` | `email`, `username` (2-30), `password` (8-72 bytes) | 201 user | 409, 422 |
| POST | `/auth/login` | `email`, `password` | 200 `{access, refresh, token_type}` | 401, 422 |
| POST | `/auth/refresh` | `refresh` | 200 `{access, token_type}` | 401, 422 |
| POST | `/auth/logout` | `refresh` | 204, revokes the refresh token | 422 |

## Profile

| Method | Path | Body | Success | Errors |
|---|---|---|---|---|
| GET | `/me` | | 200 user | 401 |
| PATCH | `/me` | any of `username`, `water_goal_ml` (500-10000), `calorie_goal` (800-6000) | 200 user | 400, 401, 422 |
| POST | `/me/change-password` | `old_password`, `new_password` | 204 | 400, 401, 422 |
| DELETE | `/me` | | 204, deletes the account and all its data | 401 |

## Workouts

Fields: `date` (default today), `title` (1-80), `type` (cardio, strength, yoga, pilates, stretching, dance, walking, other), `duration_min` (1-600), `calories_burned` (0-5000), `intensity` (1-5), `notes` (max 500).

| Method | Path | Notes | Success | Errors |
|---|---|---|---|---|
| GET | `/workouts` | query: `q`, `type`, `date_from`, `date_to`, `sort` (date, duration, calories, title), `order`, `page`, `page_size` | 200 page | 401, 422 |
| POST | `/workouts` | full body | 201 workout | 401, 422 |
| GET | `/workouts/{id}` | includes `exercises` | 200 workout | 401, 403, 404 |
| PUT | `/workouts/{id}` | full body | 200 workout | 401, 403, 404, 422 |
| DELETE | `/workouts/{id}` | removes its exercises | 204 | 401, 403, 404 |
| POST | `/workouts/{id}/exercises` | `name` (1-80), `sets` (1-30), `reps` (1-500), `weight_kg` (optional, 0-500) | 201 exercise | 401, 403, 404, 422 |
| PUT | `/workouts/{id}/exercises/{exercise_id}` | same body | 200 exercise | 401, 403, 404, 422 |
| DELETE | `/workouts/{id}/exercises/{exercise_id}` | | 204 | 401, 403, 404 |

## Meals

Fields: `date` (default today), `meal_type` (breakfast, lunch, dinner, snack), `name` (1-100), `calories` (0-5000), `protein_g`, `carbs_g`, `fat_g` (default 0), `notes`.

| Method | Path | Notes | Success | Errors |
|---|---|---|---|---|
| GET | `/meals` | query: `q`, `meal_type`, `date`, `date_from`, `date_to`, `sort` (date, calories, name, protein), `order`, `page`, `page_size` | 200 page | 401, 422 |
| POST | `/meals` | full body | 201 meal | 401, 422 |
| PUT | `/meals/{id}` | full body | 200 meal | 401, 403, 404, 422 |
| DELETE | `/meals/{id}` | | 204 | 401, 403, 404 |

## Water

Fields: `date` (default today), `amount_ml` (50-2000).

| Method | Path | Notes | Success | Errors |
|---|---|---|---|---|
| GET | `/water` | query: `date`, `date_from`, `date_to`, `sort` (time, date, amount), `order`, `page`, `page_size` | 200 page | 401, 422 |
| POST | `/water` | full body | 201 entry | 401, 422 |
| DELETE | `/water/{id}` | | 204 | 401, 403, 404 |

## Measurements

Fields: `date` (default today, unique per user), `weight_kg` (20-400), optional `height_cm`, `waist_cm`, `hips_cm`, `chest_cm`, `body_fat_pct` (2-70), `notes`.

| Method | Path | Notes | Success | Errors |
|---|---|---|---|---|
| GET | `/measurements` | query: `date_from`, `date_to`, `sort` (date, weight, waist), `order`, `page`, `page_size` | 200 page | 401, 422 |
| POST | `/measurements` | full body | 201 measurement | 401, 409, 422 |
| PUT | `/measurements/{id}` | full body | 200 measurement | 401, 403, 404, 409, 422 |
| DELETE | `/measurements/{id}` | | 204 | 401, 403, 404 |

## Exercise library

Fields: `name` (2-80, unique), `category` (same values as workout type), `muscle_group` (full_body, legs, glutes, core, arms, back, chest, shoulders), `difficulty` (beginner, intermediate, advanced), `description`.

| Method | Path | Notes | Success | Errors |
|---|---|---|---|---|
| GET | `/exercises` | public. query: `q`, `category`, `muscle_group`, `difficulty`, `sort` (name, category, muscle_group), `order`, `page`, `page_size` | 200 page | 422 |
| POST | `/exercises` | admin only | 201 exercise | 401, 403, 409, 422 |
| PUT | `/exercises/{id}` | admin only | 200 exercise | 401, 403, 404, 409, 422 |
| DELETE | `/exercises/{id}` | admin only | 204 | 401, 403, 404 |

## Stats

| Method | Path | Notes | Success | Errors |
|---|---|---|---|---|
| GET | `/stats/daily` | query: `date` (default today). Returns water, calories, macros, workout minutes, calories burned, latest weight and your goals | 200 | 401, 422 |
| GET | `/stats/weekly` | query: `end` (default today), `days` (2-31, default 7). Returns one point per day | 200 list | 401, 422 |

## Tools

| Method | Path | Body | Success | Errors |
|---|---|---|---|---|
| POST | `/tools/calculate` | `weight_kg`, `height_cm`, `age` (10-100), `sex` (female, male), `activity` (sedentary, light, moderate, active). Public | 200 `{bmi, bmi_category, bmr, daily_calories, water_ml}` | 422 |
