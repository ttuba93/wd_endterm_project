import datetime as dt

from .conftest import register_and_login

TODAY = dt.date.today().isoformat()


def workout(**overrides):
    body = {"title": "Morning run", "type": "cardio", "duration_min": 30, "calories_burned": 250, "intensity": 3}
    body.update(overrides)
    return body


def test_register_login_me_and_duplicate(client):
    headers, tokens = register_and_login(client, "Mixed.Case@example.com")
    me = client.get("/me", headers=headers).json()
    assert me["email"] == "mixed.case@example.com"
    assert me["role"] == "user"
    assert "password_hash" not in me
    dup = client.post(
        "/auth/register", json={"email": "mixed.case@example.com", "username": "x1", "password": "Sup3rSecret!"}
    )
    assert dup.status_code == 409
    bad = client.post("/auth/login", json={"email": "mixed.case@example.com", "password": "wrong-password"})
    assert bad.status_code == 401


def test_register_validation(client):
    r = client.post("/auth/register", json={"email": "not-an-email", "username": "a", "password": "short"})
    assert r.status_code == 422
    fields = {e["loc"][-1] for e in r.json()["detail"]}
    assert {"email", "username", "password"} <= fields


def test_protected_endpoints_require_token(client):
    for path in ["/me", "/workouts", "/meals", "/water", "/measurements", "/stats/daily", "/stats/weekly"]:
        assert client.get(path).status_code == 401, path
    assert client.get("/me", headers={"Authorization": "Bearer garbage"}).status_code == 401


def test_refresh_and_logout_revokes_token(client):
    headers, tokens = register_and_login(client, "ann@example.com")
    assert client.post("/auth/refresh", json={"refresh": tokens["access"]}).status_code == 401
    ok = client.post("/auth/refresh", json={"refresh": tokens["refresh"]})
    assert ok.status_code == 200
    assert client.get("/me", headers={"Authorization": f"Bearer {ok.json()['access']}"}).status_code == 200
    assert client.post("/auth/logout", json={"refresh": tokens["refresh"]}).status_code == 204
    assert client.post("/auth/refresh", json={"refresh": tokens["refresh"]}).status_code == 401


def test_profile_update_password_and_delete(client, auth):
    r = client.patch("/me", json={"water_goal_ml": 2500, "calorie_goal": 1800, "username": "Annie"}, headers=auth)
    assert r.status_code == 200 and r.json()["water_goal_ml"] == 2500
    assert client.patch("/me", json={}, headers=auth).status_code == 400
    assert client.patch("/me", json={"water_goal_ml": 10}, headers=auth).status_code == 422
    wrong = client.post("/me/change-password", json={"old_password": "nope", "new_password": "NewPassw0rd!"}, headers=auth)
    assert wrong.status_code == 400
    ok = client.post(
        "/me/change-password", json={"old_password": "Sup3rSecret!", "new_password": "NewPassw0rd!"}, headers=auth
    )
    assert ok.status_code == 204
    assert client.post("/auth/login", json={"email": "ann@example.com", "password": "NewPassw0rd!"}).status_code == 200
    assert client.delete("/me", headers=auth).status_code == 204
    assert client.get("/me", headers=auth).status_code == 401


def test_workout_crud_and_exercises(client, auth):
    created = client.post("/workouts", json=workout(notes="felt great"), headers=auth)
    assert created.status_code == 201
    wid = created.json()["id"]
    assert created.json()["exercises"] == []

    ex = client.post(f"/workouts/{wid}/exercises", json={"name": "Squat", "sets": 3, "reps": 12, "weight_kg": 20}, headers=auth)
    assert ex.status_code == 201
    eid = ex.json()["id"]
    assert client.post(f"/workouts/{wid}/exercises", json={"name": "Squat", "sets": 0, "reps": 12}, headers=auth).status_code == 422

    upd = client.put(f"/workouts/{wid}/exercises/{eid}", json={"name": "Squat", "sets": 4, "reps": 10}, headers=auth)
    assert upd.status_code == 200 and upd.json()["sets"] == 4

    detail = client.get(f"/workouts/{wid}", headers=auth).json()
    assert len(detail["exercises"]) == 1

    put = client.put(f"/workouts/{wid}", json=workout(title="Evening run", duration_min=45), headers=auth)
    assert put.status_code == 200 and put.json()["title"] == "Evening run"
    assert len(put.json()["exercises"]) == 1

    assert client.delete(f"/workouts/{wid}/exercises/{eid}", headers=auth).status_code == 204
    assert client.delete(f"/workouts/{wid}/exercises/{eid}", headers=auth).status_code == 404
    assert client.delete(f"/workouts/{wid}", headers=auth).status_code == 204
    assert client.get(f"/workouts/{wid}", headers=auth).status_code == 404


def test_workout_validation(client, auth):
    assert client.post("/workouts", json=workout(duration_min=0), headers=auth).status_code == 422
    assert client.post("/workouts", json=workout(type="swimming"), headers=auth).status_code == 422
    assert client.post("/workouts", json=workout(intensity=9), headers=auth).status_code == 422
    assert client.get("/workouts?type=swimming", headers=auth).status_code == 422
    assert client.get("/workouts?page=0", headers=auth).status_code == 422
    assert client.get("/workouts?date_from=2025-02-01&date_to=2025-01-01", headers=auth).status_code == 422


def test_ownership_returns_403(client, auth, other):
    wid = client.post("/workouts", json=workout(), headers=auth).json()["id"]
    assert client.get(f"/workouts/{wid}", headers=other).status_code == 403
    assert client.put(f"/workouts/{wid}", json=workout(), headers=other).status_code == 403
    assert client.delete(f"/workouts/{wid}", headers=other).status_code == 403
    assert client.post(f"/workouts/{wid}/exercises", json={"name": "x", "sets": 1, "reps": 1}, headers=other).status_code == 403
    mid = client.post("/meals", json={"meal_type": "lunch", "name": "Soup", "calories": 200}, headers=auth).json()["id"]
    assert client.delete(f"/meals/{mid}", headers=other).status_code == 403
    assert client.get("/workouts", headers=other).json()["total"] == 0


def test_workout_filter_search_sort_pagination(client, auth):
    for i in range(12):
        client.post(
            "/workouts",
            json=workout(
                title=f"Session {i:02d}",
                type="yoga" if i % 3 == 0 else "cardio",
                duration_min=10 + i,
                date=f"2025-03-{i + 1:02d}",
            ),
            headers=auth,
        )
    page1 = client.get("/workouts?page_size=5", headers=auth).json()
    assert page1["total"] == 12 and page1["pages"] == 3 and len(page1["items"]) == 5
    assert page1["items"][0]["date"] == "2025-03-12"
    page3 = client.get("/workouts?page_size=5&page=3", headers=auth).json()
    assert len(page3["items"]) == 2
    assert client.get("/workouts?type=yoga", headers=auth).json()["total"] == 4
    assert client.get("/workouts?q=session 07", headers=auth).json()["total"] == 1
    ranged = client.get("/workouts?date_from=2025-03-03&date_to=2025-03-05", headers=auth).json()
    assert ranged["total"] == 3
    asc = client.get("/workouts?sort=duration&order=asc&page_size=3", headers=auth).json()
    assert [w["duration_min"] for w in asc["items"]] == [10, 11, 12]
    assert client.get("/workouts?sort=nope", headers=auth).status_code == 422


def test_meals_crud_filters(client, auth):
    m1 = client.post("/meals", json={"date": "2025-04-01", "meal_type": "breakfast", "name": "Oatmeal", "calories": 300, "protein_g": 10}, headers=auth)
    assert m1.status_code == 201
    client.post("/meals", json={"date": "2025-04-01", "meal_type": "lunch", "name": "Salad", "calories": 450}, headers=auth)
    client.post("/meals", json={"date": "2025-04-02", "meal_type": "snack", "name": "Apple", "calories": 90}, headers=auth)
    assert client.post("/meals", json={"meal_type": "brunch", "name": "x", "calories": 1}, headers=auth).status_code == 422
    assert client.post("/meals", json={"meal_type": "lunch", "name": "x", "calories": -5}, headers=auth).status_code == 422
    assert client.get("/meals?date=2025-04-01", headers=auth).json()["total"] == 2
    assert client.get("/meals?meal_type=snack", headers=auth).json()["total"] == 1
    assert client.get("/meals?q=oat", headers=auth).json()["total"] == 1
    top = client.get("/meals?sort=calories&order=desc&page_size=1", headers=auth).json()
    assert top["items"][0]["name"] == "Salad" and top["pages"] == 3
    mid = m1.json()["id"]
    upd = client.put(f"/meals/{mid}", json={"date": "2025-04-01", "meal_type": "breakfast", "name": "Porridge", "calories": 320}, headers=auth)
    assert upd.status_code == 200 and upd.json()["name"] == "Porridge"
    assert client.delete(f"/meals/{mid}", headers=auth).status_code == 204
    assert client.put(f"/meals/{mid}", json={"meal_type": "lunch", "name": "x", "calories": 1}, headers=auth).status_code == 404


def test_water_and_daily_stats(client, auth):
    for amount in (250, 500, 300):
        assert client.post("/water", json={"date": "2025-05-01", "amount_ml": amount}, headers=auth).status_code == 201
    assert client.post("/water", json={"amount_ml": 10}, headers=auth).status_code == 422
    assert client.post("/water", json={"amount_ml": 5000}, headers=auth).status_code == 422
    listing = client.get("/water?date=2025-05-01&sort=amount&order=asc", headers=auth).json()
    assert [w["amount_ml"] for w in listing["items"]] == [250, 300, 500]
    client.post("/meals", json={"date": "2025-05-01", "meal_type": "lunch", "name": "Bowl", "calories": 600, "protein_g": 30.5}, headers=auth)
    client.post("/workouts", json=workout(date="2025-05-01", duration_min=40, calories_burned=300), headers=auth)
    client.post("/measurements", json={"date": "2025-04-28", "weight_kg": 61.5}, headers=auth)
    stats = client.get("/stats/daily?date=2025-05-01", headers=auth).json()
    assert stats["water_ml"] == 1050 and stats["water_goal_ml"] == 2000
    assert stats["calories_in"] == 600 and stats["protein_g"] == 30.5
    assert stats["workouts_count"] == 1 and stats["workout_minutes"] == 40 and stats["calories_burned"] == 300
    assert stats["latest_weight_kg"] == 61.5
    log_id = listing["items"][0]["id"]
    assert client.delete(f"/water/{log_id}", headers=auth).status_code == 204
    assert client.get("/stats/daily?date=2025-05-01", headers=auth).json()["water_ml"] == 800
    empty = client.get("/stats/daily?date=2020-01-01", headers=auth).json()
    assert empty["water_ml"] == 0 and empty["latest_weight_kg"] is None


def test_weekly_stats(client, auth):
    client.post("/water", json={"date": "2025-06-03", "amount_ml": 400}, headers=auth)
    client.post("/workouts", json=workout(date="2025-06-05", duration_min=20), headers=auth)
    week = client.get("/stats/weekly?end=2025-06-07&days=7", headers=auth).json()
    assert len(week) == 7 and week[0]["date"] == "2025-06-01" and week[-1]["date"] == "2025-06-07"
    assert week[2]["water_ml"] == 400 and week[4]["workout_minutes"] == 20
    assert client.get("/stats/weekly?days=1", headers=auth).status_code == 422


def test_measurements_crud_and_conflict(client, auth):
    body = {"date": "2025-07-01", "weight_kg": 60.2, "waist_cm": 70, "body_fat_pct": 24}
    created = client.post("/measurements", json=body, headers=auth)
    assert created.status_code == 201
    assert client.post("/measurements", json=body, headers=auth).status_code == 409
    other_day = client.post("/measurements", json={**body, "date": "2025-07-08", "weight_kg": 59.8}, headers=auth).json()
    assert client.put(f"/measurements/{other_day['id']}", json={**body, "date": "2025-07-01"}, headers=auth).status_code == 409
    upd = client.put(f"/measurements/{other_day['id']}", json={**body, "date": "2025-07-08", "weight_kg": 59.5}, headers=auth)
    assert upd.status_code == 200 and upd.json()["weight_kg"] == 59.5
    assert client.post("/measurements", json={"weight_kg": 5}, headers=auth).status_code == 422
    asc = client.get("/measurements?sort=weight&order=asc", headers=auth).json()
    assert asc["items"][0]["weight_kg"] == 59.5
    assert client.delete(f"/measurements/{created.json()['id']}", headers=auth).status_code == 204


def test_exercise_library_public_and_admin_only_writes(client, auth, admin):
    listing = client.get("/exercises?page_size=5")
    assert listing.status_code == 200 and listing.json()["total"] > 20
    assert len(listing.json()["items"]) == 5
    core = client.get("/exercises?muscle_group=core&difficulty=beginner").json()
    assert core["total"] > 0 and all(i["muscle_group"] == "core" for i in core["items"])
    assert client.get("/exercises?q=plank").json()["total"] >= 1
    assert client.get("/exercises?category=flying").status_code == 422

    body = {"name": "Wall sit", "category": "strength", "muscle_group": "legs", "difficulty": "beginner"}
    assert client.post("/exercises", json=body).status_code == 401
    assert client.post("/exercises", json=body, headers=auth).status_code == 403
    created = client.post("/exercises", json=body, headers=admin)
    assert created.status_code == 201
    assert client.post("/exercises", json=body, headers=admin).status_code == 409
    eid = created.json()["id"]
    assert client.put(f"/exercises/{eid}", json={**body, "difficulty": "intermediate"}, headers=auth).status_code == 403
    upd = client.put(f"/exercises/{eid}", json={**body, "difficulty": "intermediate"}, headers=admin)
    assert upd.status_code == 200 and upd.json()["difficulty"] == "intermediate"
    assert client.delete(f"/exercises/{eid}", headers=auth).status_code == 403
    assert client.delete(f"/exercises/{eid}", headers=admin).status_code == 204
    assert client.delete(f"/exercises/{eid}", headers=admin).status_code == 404


def test_public_calculator(client):
    body = {"weight_kg": 60, "height_cm": 165, "age": 25, "sex": "female", "activity": "moderate"}
    r = client.post("/tools/calculate", json=body)
    assert r.status_code == 200
    data = r.json()
    assert data["bmi"] == 22.0 and data["bmi_category"] == "healthy range"
    assert data["bmr"] == 1345 and data["daily_calories"] == 2085
    assert data["water_ml"] == 2000
    assert client.post("/tools/calculate", json={**body, "age": 3}).status_code == 422
