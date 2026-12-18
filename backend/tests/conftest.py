import os

os.environ["DATABASE_URL"] = "sqlite:///./test.db"
os.environ["JWT_SECRET"] = "test-secret-for-pytest-only-0123456789abcdef"
os.environ["ADMIN_EMAILS"] = "admin@example.com"

import pytest
from fastapi.testclient import TestClient

from app.database import Base, engine
from app.main import app


@pytest.fixture()
def client():
    Base.metadata.drop_all(engine)
    with TestClient(app) as c:
        yield c


def register_and_login(client, email, username="Tester", password="Sup3rSecret!"):
    r = client.post("/auth/register", json={"email": email, "username": username, "password": password})
    assert r.status_code == 201, r.text
    r = client.post("/auth/login", json={"email": email, "password": password})
    assert r.status_code == 200, r.text
    tokens = r.json()
    return {"Authorization": f"Bearer {tokens['access']}"}, tokens


@pytest.fixture()
def auth(client):
    headers, _ = register_and_login(client, "ann@example.com")
    return headers


@pytest.fixture()
def other(client):
    headers, _ = register_and_login(client, "bob@example.com", "Bob")
    return headers


@pytest.fixture()
def admin(client):
    headers, _ = register_and_login(client, "admin@example.com", "Admin")
    return headers
