import json
from pathlib import Path

SCHEMA = "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"


def bearer(token):
    return {"type": "bearer", "bearer": [{"key": "token", "value": token, "type": "string"}]}


def request(name, method, path, status, body=None, query=None, auth="default", pre=None, tests=None, description=""):
    url = {
        "raw": "{{base_url}}" + path + ("?" + "&".join(f"{k}={v}" for k, v in query.items()) if query else ""),
        "host": ["{{base_url}}"],
        "path": [part for part in path.split("/") if part],
    }
    if query:
        url["query"] = [{"key": k, "value": v} for k, v in query.items()]
    req = {"method": method, "header": [], "url": url, "description": description}
    if body is not None:
        req["header"].append({"key": "Content-Type", "value": "application/json"})
        req["body"] = {"mode": "raw", "raw": json.dumps(body, indent=2), "options": {"raw": {"language": "json"}}}
    if auth == "none":
        req["auth"] = {"type": "noauth"}
    elif auth != "default":
        req["auth"] = bearer(auth)
    script = [f'pm.test("Status is {status}", function () {{ pm.response.to.have.status({status}); }});']
    script += tests or []
    events = [{"listen": "test", "script": {"type": "text/javascript", "exec": script}}]
    if pre:
        events.insert(0, {"listen": "prerequest", "script": {"type": "text/javascript", "exec": pre}})
    return {"name": name, "event": events, "request": req}


def folder(name, items, description=""):
    return {"name": name, "description": description, "item": items}


def save(var, expr):
    return f'pm.collectionVariables.set("{var}", {expr});'


def check(text, expr):
    return f'pm.test("{text}", function () {{ {expr} }});'


STAMP = [
    "const stamp = Date.now() + Math.floor(Math.random() * 1000);",
    'pm.collectionVariables.set("email", "bloom." + stamp + "@example.com");',
    'pm.collectionVariables.set("password", "Pw-" + stamp + "-Aa1!");',
    'pm.collectionVariables.set("other_email", "bloom.other." + stamp + "@example.com");',
]

WORKOUT = {"date": "2025-03-10", "title": "Morning flow", "type": "yoga", "duration_min": 35, "calories_burned": 140, "intensity": 2, "notes": "Gentle start"}
MEAL = {"date": "2025-03-10", "meal_type": "breakfast", "name": "Berry oatmeal", "calories": 320, "protein_g": 11, "carbs_g": 52, "fat_g": 7}
MEASURE = {"date": "2025-03-10", "weight_kg": 61.4, "height_cm": 168, "waist_cm": 71, "hips_cm": 96, "chest_cm": 88, "body_fat_pct": 24.5}
CREDENTIALS = {"email": "{{email}}", "password": "{{password}}"}

items = [
    folder("Auth", [
        request("Register", "POST", "/auth/register", 201, {"email": "{{email}}", "username": "Bloomer", "password": "{{password}}"}, auth="none", pre=STAMP,
                tests=[check("Returns the new user without a password", 'const u = pm.response.json(); pm.expect(u.email).to.eql(pm.collectionVariables.get("email")); pm.expect(u).to.not.have.property("password_hash"); pm.expect(u.role).to.eql("user");')]),
        request("Register with a taken email", "POST", "/auth/register", 409, {"email": "{{email}}", "username": "Bloomer", "password": "{{password}}"}, auth="none"),
        request("Register with invalid data", "POST", "/auth/register", 422, {"email": "nope", "username": "a", "password": "short"}, auth="none",
                tests=[check("Lists the invalid fields", 'const fields = pm.response.json().detail.map(d => d.loc[d.loc.length - 1]); pm.expect(fields).to.include.members(["email", "username", "password"]);')]),
        request("Log in", "POST", "/auth/login", 200, CREDENTIALS, auth="none",
                tests=[check("Returns both tokens", 'const t = pm.response.json(); pm.expect(t.access).to.be.a("string"); pm.expect(t.refresh).to.be.a("string");'),
                       save("access_token", "pm.response.json().access"), save("refresh_token", "pm.response.json().refresh")]),
        request("Log in with a wrong password", "POST", "/auth/login", 401, {"email": "{{email}}", "password": "wrong-password"}, auth="none"),
        request("Refresh the access token", "POST", "/auth/refresh", 200, {"refresh": "{{refresh_token}}"}, auth="none",
                tests=[save("access_token", "pm.response.json().access")]),
        request("Refresh with an access token", "POST", "/auth/refresh", 401, {"refresh": "{{access_token}}"}, auth="none"),
    ]),
    folder("Profile", [
        request("Get my profile", "GET", "/me", 200, tests=[check("Is the logged in user", 'pm.expect(pm.response.json().email).to.eql(pm.collectionVariables.get("email"));')]),
        request("Update goals and name", "PATCH", "/me", 200, {"username": "Bloomer Two", "water_goal_ml": 2400, "calorie_goal": 1900},
                tests=[check("Goals are saved", 'const u = pm.response.json(); pm.expect(u.water_goal_ml).to.eql(2400); pm.expect(u.calorie_goal).to.eql(1900);')]),
        request("Update with an empty body", "PATCH", "/me", 400, {}),
        request("Update with an out of range goal", "PATCH", "/me", 422, {"water_goal_ml": 5}),
        request("Change password with a wrong current password", "POST", "/me/change-password", 400, {"old_password": "not-my-password", "new_password": "AnotherPass1!"}),
        request("Access without a token", "GET", "/me", 401, auth="none"),
    ]),
    folder("Workouts", [
        request("Create a workout", "POST", "/workouts", 201, WORKOUT,
                tests=[check("Starts without exercises", 'pm.expect(pm.response.json().exercises).to.eql([]);'), save("workout_id", "pm.response.json().id")]),
        request("Create a workout with invalid data", "POST", "/workouts", 422, {**WORKOUT, "duration_min": 0, "type": "swimming"}),
        request("List workouts with filters, sort and pages", "GET", "/workouts", 200,
                query={"q": "morning", "type": "yoga", "date_from": "2025-03-01", "date_to": "2025-03-31", "sort": "duration", "order": "desc", "page": "1", "page_size": "5"},
                tests=[check("Has pagination fields", 'const p = pm.response.json(); pm.expect(p).to.include.keys("items", "total", "page", "page_size", "pages"); pm.expect(p.total).to.be.at.least(1);')]),
        request("List workouts with a bad filter", "GET", "/workouts", 422, query={"sort": "mood"}),
        request("Get a workout", "GET", "/workouts/{{workout_id}}", 200),
        request("Replace a workout", "PUT", "/workouts/{{workout_id}}", 200, {**WORKOUT, "title": "Evening stretch", "type": "stretching"},
                tests=[check("Title changed", 'pm.expect(pm.response.json().title).to.eql("Evening stretch");')]),
        request("Add an exercise to a workout", "POST", "/workouts/{{workout_id}}/exercises", 201, {"name": "Cat-cow", "sets": 3, "reps": 12, "weight_kg": None},
                tests=[save("exercise_id", "pm.response.json().id")]),
        request("Add an invalid exercise", "POST", "/workouts/{{workout_id}}/exercises", 422, {"name": "Cat-cow", "sets": 0, "reps": 12}),
        request("Update an exercise", "PUT", "/workouts/{{workout_id}}/exercises/{{exercise_id}}", 200, {"name": "Cat-cow", "sets": 4, "reps": 10, "weight_kg": 2.5},
                tests=[check("Sets updated", 'pm.expect(pm.response.json().sets).to.eql(4);')]),
        request("Workout detail includes its exercises", "GET", "/workouts/{{workout_id}}", 200, tests=[check("One exercise", 'pm.expect(pm.response.json().exercises.length).to.eql(1);')]),
        request("Delete an exercise", "DELETE", "/workouts/{{workout_id}}/exercises/{{exercise_id}}", 204),
        request("Delete a missing exercise", "DELETE", "/workouts/{{workout_id}}/exercises/{{exercise_id}}", 404),
    ]),
    folder("Meals", [
        request("Log a meal", "POST", "/meals", 201, MEAL, tests=[save("meal_id", "pm.response.json().id")]),
        request("Log a meal with invalid data", "POST", "/meals", 422, {**MEAL, "meal_type": "brunch", "calories": -1}),
        request("List meals for a day", "GET", "/meals", 200,
                query={"date": "2025-03-10", "meal_type": "breakfast", "q": "berry", "sort": "calories", "order": "desc", "page": "1", "page_size": "5"},
                tests=[check("Found the meal", 'pm.expect(pm.response.json().total).to.be.at.least(1);')]),
        request("Update a meal", "PUT", "/meals/{{meal_id}}", 200, {**MEAL, "name": "Berry porridge", "calories": 340},
                tests=[check("Calories updated", 'pm.expect(pm.response.json().calories).to.eql(340);')]),
        request("Delete a meal", "DELETE", "/meals/{{meal_id}}", 204),
        request("Update a deleted meal", "PUT", "/meals/{{meal_id}}", 404, MEAL),
    ]),
    folder("Water", [
        request("Add a glass of water", "POST", "/water", 201, {"date": "2025-03-10", "amount_ml": 250}, tests=[save("water_id", "pm.response.json().id")]),
        request("Add too much water", "POST", "/water", 422, {"date": "2025-03-10", "amount_ml": 9000}),
        request("List water for a day", "GET", "/water", 200, query={"date": "2025-03-10", "sort": "amount", "order": "asc", "page": "1", "page_size": "10"},
                tests=[check("Has the entry", 'pm.expect(pm.response.json().total).to.be.at.least(1);')]),
        request("Delete a water entry", "DELETE", "/water/{{water_id}}", 204),
    ]),
    folder("Measurements", [
        request("Add measurements", "POST", "/measurements", 201, MEASURE, tests=[save("measurement_id", "pm.response.json().id")]),
        request("Add measurements for the same date", "POST", "/measurements", 409, MEASURE),
        request("Add invalid measurements", "POST", "/measurements", 422, {**MEASURE, "date": "2025-03-11", "weight_kg": 5}),
        request("List measurements", "GET", "/measurements", 200, query={"date_from": "2025-03-01", "date_to": "2025-03-31", "sort": "weight", "order": "asc", "page": "1", "page_size": "10"}),
        request("Update measurements", "PUT", "/measurements/{{measurement_id}}", 200, {**MEASURE, "weight_kg": 60.9},
                tests=[check("Weight updated", 'pm.expect(pm.response.json().weight_kg).to.eql(60.9);')]),
    ]),
    folder("Stats", [
        request("Daily summary", "GET", "/stats/daily", 200, query={"date": "2025-03-10"},
                tests=[check("Combines workouts and weight", 'const s = pm.response.json(); pm.expect(s.workouts_count).to.eql(1); pm.expect(s.latest_weight_kg).to.eql(60.9); pm.expect(s.water_goal_ml).to.eql(2400);')]),
        request("Weekly summary", "GET", "/stats/weekly", 200, query={"end": "2025-03-10", "days": "7"},
                tests=[check("Seven days in order", 'const w = pm.response.json(); pm.expect(w.length).to.eql(7); pm.expect(w[6].date).to.eql("2025-03-10");')]),
        request("Weekly summary with too few days", "GET", "/stats/weekly", 422, query={"days": "1"}),
    ]),
    folder("Exercise library and tools", [
        request("Browse the library without logging in", "GET", "/exercises", 200, query={"q": "squat", "muscle_group": "legs", "sort": "name", "order": "asc", "page": "1", "page_size": "6"}, auth="none",
                tests=[check("Returns a page of exercises", 'pm.expect(pm.response.json().items).to.be.an("array");')]),
        request("Library filter with a bad value", "GET", "/exercises", 422, query={"category": "flying"}, auth="none"),
        request("Add to the library without logging in", "POST", "/exercises", 401, {"name": "Wall sit", "category": "strength", "muscle_group": "legs", "difficulty": "beginner"}, auth="none"),
        request("Add to the library as a regular user", "POST", "/exercises", 403, {"name": "Wall sit", "category": "strength", "muscle_group": "legs", "difficulty": "beginner"}),
        request("Calculate BMI and daily needs", "POST", "/tools/calculate", 200, {"weight_kg": 60, "height_cm": 165, "age": 25, "sex": "female", "activity": "moderate"}, auth="none",
                tests=[check("Returns the estimates", 'const c = pm.response.json(); pm.expect(c.bmi).to.eql(22); pm.expect(c.daily_calories).to.be.above(1500);')]),
    ]),
    folder("Permissions", [
        request("Register a second user", "POST", "/auth/register", 201, {"email": "{{other_email}}", "username": "Other", "password": "{{password}}"}, auth="none"),
        request("Log in as the second user", "POST", "/auth/login", 200, {"email": "{{other_email}}", "password": "{{password}}"}, auth="none",
                tests=[save("other_access_token", "pm.response.json().access")]),
        request("Read someone else's workout", "GET", "/workouts/{{workout_id}}", 403, auth="{{other_access_token}}"),
        request("Edit someone else's workout", "PUT", "/workouts/{{workout_id}}", 403, WORKOUT, auth="{{other_access_token}}"),
        request("Delete someone else's workout", "DELETE", "/workouts/{{workout_id}}", 403, auth="{{other_access_token}}"),
        request("The second user sees an empty list", "GET", "/workouts", 200, auth="{{other_access_token}}",
                tests=[check("No workouts", 'pm.expect(pm.response.json().total).to.eql(0);')]),
        request("Delete the second account", "DELETE", "/me", 204, auth="{{other_access_token}}"),
    ]),
    folder("Clean up and log out", [
        request("Delete a workout", "DELETE", "/workouts/{{workout_id}}", 204),
        request("Get the deleted workout", "GET", "/workouts/{{workout_id}}", 404),
        request("Log out", "POST", "/auth/logout", 204, {"refresh": "{{refresh_token}}"}, auth="none"),
        request("Refresh after logging out", "POST", "/auth/refresh", 401, {"refresh": "{{refresh_token}}"}, auth="none"),
        request("Delete my account", "DELETE", "/me", 204),
        request("Use the token of a deleted account", "GET", "/me", 401),
    ]),
]

collection = {
    "info": {
        "name": "Bloom API",
        "description": "Run the whole collection with the Collection Runner against a running API. Every run registers fresh users with generated credentials.",
        "schema": SCHEMA,
    },
    "auth": bearer("{{access_token}}"),
    "variable": [{"key": "base_url", "value": "http://localhost:8000"}]
    + [{"key": k, "value": ""} for k in (
        "email", "password", "other_email", "access_token", "refresh_token", "other_access_token",
        "workout_id", "exercise_id", "meal_id", "water_id", "measurement_id",
    )],
    "item": items,
}

output = Path(__file__).with_name("Bloom.postman_collection.json")
output.write_text(json.dumps(collection, indent=2) + "\n", encoding="utf-8")
print(sum(len(f["item"]) for f in items), "requests written to", output.name)
