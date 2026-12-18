from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import require_admin
from ..models import Exercise
from ..pagination import PageParams, order_clause, paginate
from ..schemas import Difficulty, ExerciseIn, ExerciseOut, MuscleGroup, Page, WorkoutType

router = APIRouter(prefix="/exercises", tags=["Exercise library"])

SORT_COLUMNS = {"name": Exercise.name, "category": Exercise.category, "muscle_group": Exercise.muscle_group}


def get_or_404(db: Session, exercise_id: int) -> Exercise:
    item = db.get(Exercise, exercise_id)
    if item is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"Exercise {exercise_id} not found")
    return item


def ensure_name_free(db: Session, name: str, exclude_id: int | None = None) -> None:
    stmt = select(Exercise.id).where(Exercise.name.ilike(name))
    if exclude_id is not None:
        stmt = stmt.where(Exercise.id != exclude_id)
    if db.scalar(stmt):
        raise HTTPException(status.HTTP_409_CONFLICT, "An exercise with this name already exists")


def to_columns(data: ExerciseIn) -> dict:
    return {
        "name": data.name.strip(),
        "category": data.category.value,
        "muscle_group": data.muscle_group.value,
        "difficulty": data.difficulty.value,
        "description": data.description,
    }


@router.get("", response_model=Page[ExerciseOut])
def list_exercises(
    q: str | None = Query(default=None, max_length=80),
    category: WorkoutType | None = None,
    muscle_group: MuscleGroup | None = None,
    difficulty: Difficulty | None = None,
    sort: Literal["name", "category", "muscle_group"] = "name",
    order: Literal["asc", "desc"] = "asc",
    pages: PageParams = Depends(),
    db: Session = Depends(get_db),
):
    stmt = select(Exercise)
    if q and q.strip():
        pattern = f"%{q.strip()}%"
        stmt = stmt.where(or_(Exercise.name.ilike(pattern), Exercise.description.ilike(pattern)))
    if category:
        stmt = stmt.where(Exercise.category == category.value)
    if muscle_group:
        stmt = stmt.where(Exercise.muscle_group == muscle_group.value)
    if difficulty:
        stmt = stmt.where(Exercise.difficulty == difficulty.value)
    return paginate(db, stmt.order_by(*order_clause(SORT_COLUMNS[sort], order, Exercise)), pages)


@router.post("", response_model=ExerciseOut, status_code=status.HTTP_201_CREATED, dependencies=[Depends(require_admin)])
def create_exercise(data: ExerciseIn, db: Session = Depends(get_db)):
    ensure_name_free(db, data.name.strip())
    item = Exercise(**to_columns(data))
    db.add(item)
    db.commit()
    return item


@router.put("/{exercise_id}", response_model=ExerciseOut, dependencies=[Depends(require_admin)])
def update_exercise(exercise_id: int, data: ExerciseIn, db: Session = Depends(get_db)):
    item = get_or_404(db, exercise_id)
    ensure_name_free(db, data.name.strip(), exclude_id=item.id)
    for field, value in to_columns(data).items():
        setattr(item, field, value)
    db.commit()
    return item


@router.delete(
    "/{exercise_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=[Depends(require_admin)]
)
def delete_exercise(exercise_id: int, db: Session = Depends(get_db)):
    db.delete(get_or_404(db, exercise_id))
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
