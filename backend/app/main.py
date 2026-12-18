import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError, OperationalError

from . import config
from .database import Base, SessionLocal, engine
from .routers import auth, exercises, me, meals, measurements, stats, tools, water, workouts
from .seed import seed_catalog


def init_db() -> None:
    for _ in range(30):
        try:
            Base.metadata.create_all(engine)
            break
        except OperationalError:
            time.sleep(1)
    else:
        raise RuntimeError("Database is not reachable")
    with SessionLocal() as db:
        seed_catalog(db)


@asynccontextmanager
async def lifespan(app: FastAPI):
    if not config.JWT_SECRET:
        raise RuntimeError("JWT_SECRET is not set")
    init_db()
    yield


app = FastAPI(
    title="Bloom API",
    description="Track workouts, meals, water and body measurements",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(IntegrityError)
async def integrity_error_handler(request: Request, exc: IntegrityError):
    return JSONResponse(status_code=409, content={"detail": "Conflict with existing data"})


for module in (auth, me, workouts, meals, water, measurements, exercises, stats, tools):
    app.include_router(module.router)


@app.get("/", tags=["Health"])
def root():
    return {"service": "Bloom API", "docs": "/docs"}
