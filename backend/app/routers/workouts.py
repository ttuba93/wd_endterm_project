import datetime as dt
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session, selectinload

from ..database import get_db
from ..deps import get_current_user, get_owned
from ..models import User, Workout, WorkoutExercise
from ..pagination import PageParams, check_range, order_clause, paginate
from ..schemas import Page, WorkoutExerciseIn, WorkoutExerciseOut, WorkoutIn, WorkoutOut, WorkoutType

router = APIRouter(prefix="/workouts", tags=["Workouts"])

SORT_COLUMNS = {
    "date": Workout.date,
    "duration": Workout.duration_min,
    "calories": Workout.calories_burned,
    "title": Workout.title,
}


def get_exercise_or_404(db: Session, workout: Workout, exercise_id: int) -> WorkoutExercise:
    exercise = db.get(WorkoutExercise, exercise_id)
    if exercise is None or exercise.workout_id != workout.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"Exercise {exercise_id} not found in this workout")
    return exercise


@router.get("", response_model=Page[WorkoutOut])
def list_workouts(
    q: str | None = Query(default=None, max_length=80),
    type: WorkoutType | None = None,
    date_from: dt.date | None = None,
    date_to: dt.date | None = None,
    sort: Literal["date", "duration", "calories", "title"] = "date",
    order: Literal["asc", "desc"] = "desc",
    pages: PageParams = Depends(),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    check_range(date_from, date_to)
    stmt = select(Workout).where(Workout.user_id == user.id).options(selectinload(Workout.exercises))
    if q and q.strip():
        pattern = f"%{q.strip()}%"
        stmt = stmt.where(or_(Workout.title.ilike(pattern), Workout.notes.ilike(pattern)))
    if type:
        stmt = stmt.where(Workout.type == type.value)
    if date_from:
        stmt = stmt.where(Workout.date >= date_from)
    if date_to:
        stmt = stmt.where(Workout.date <= date_to)
    return paginate(db, stmt.order_by(*order_clause(SORT_COLUMNS[sort], order, Workout)), pages)


@router.post("", response_model=WorkoutOut, status_code=status.HTTP_201_CREATED)
def create_workout(data: WorkoutIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    workout = Workout(user_id=user.id, **data.model_dump(mode="python"))
    workout.type = data.type.value
    db.add(workout)
    db.commit()
    return workout


@router.get("/{workout_id}", response_model=WorkoutOut)
def get_workout(workout_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return get_owned(db, Workout, workout_id, user)


@router.put("/{workout_id}", response_model=WorkoutOut)
def update_workout(
    workout_id: int, data: WorkoutIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    workout = get_owned(db, Workout, workout_id, user)
    for field, value in data.model_dump(mode="python").items():
        setattr(workout, field, value)
    workout.type = data.type.value
    db.commit()
    return workout


@router.delete("/{workout_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_workout(workout_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.delete(get_owned(db, Workout, workout_id, user))
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{workout_id}/exercises", response_model=WorkoutExerciseOut, status_code=status.HTTP_201_CREATED)
def add_exercise(
    workout_id: int, data: WorkoutExerciseIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    workout = get_owned(db, Workout, workout_id, user)
    exercise = WorkoutExercise(workout_id=workout.id, **data.model_dump())
    db.add(exercise)
    db.commit()
    return exercise


@router.put("/{workout_id}/exercises/{exercise_id}", response_model=WorkoutExerciseOut)
def update_exercise(
    workout_id: int,
    exercise_id: int,
    data: WorkoutExerciseIn,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    workout = get_owned(db, Workout, workout_id, user)
    exercise = get_exercise_or_404(db, workout, exercise_id)
    for field, value in data.model_dump().items():
        setattr(exercise, field, value)
    db.commit()
    return exercise


@router.delete("/{workout_id}/exercises/{exercise_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_exercise(
    workout_id: int, exercise_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    workout = get_owned(db, Workout, workout_id, user)
    db.delete(get_exercise_or_404(db, workout, exercise_id))
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
