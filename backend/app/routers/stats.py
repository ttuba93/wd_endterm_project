import datetime as dt

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user
from ..models import Measurement, Meal, User, WaterLog, Workout
from ..schemas import DailyStats, DayPoint

router = APIRouter(prefix="/stats", tags=["Stats"])


@router.get("/daily", response_model=DailyStats)
def daily_stats(
    date: dt.date | None = None,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    day = date or dt.date.today()
    water = db.scalar(
        select(func.coalesce(func.sum(WaterLog.amount_ml), 0)).where(WaterLog.user_id == user.id, WaterLog.date == day)
    )
    meals = db.execute(
        select(
            func.coalesce(func.sum(Meal.calories), 0),
            func.coalesce(func.sum(Meal.protein_g), 0.0),
            func.coalesce(func.sum(Meal.carbs_g), 0.0),
            func.coalesce(func.sum(Meal.fat_g), 0.0),
        ).where(Meal.user_id == user.id, Meal.date == day)
    ).one()
    workouts = db.execute(
        select(
            func.count(Workout.id),
            func.coalesce(func.sum(Workout.duration_min), 0),
            func.coalesce(func.sum(Workout.calories_burned), 0),
        ).where(Workout.user_id == user.id, Workout.date == day)
    ).one()
    weight = db.scalar(
        select(Measurement.weight_kg)
        .where(Measurement.user_id == user.id, Measurement.date <= day)
        .order_by(Measurement.date.desc())
        .limit(1)
    )
    return DailyStats(
        date=day,
        water_ml=int(water),
        water_goal_ml=user.water_goal_ml,
        calories_in=int(meals[0]),
        calorie_goal=user.calorie_goal,
        protein_g=round(float(meals[1]), 1),
        carbs_g=round(float(meals[2]), 1),
        fat_g=round(float(meals[3]), 1),
        workouts_count=int(workouts[0]),
        workout_minutes=int(workouts[1]),
        calories_burned=int(workouts[2]),
        latest_weight_kg=weight,
    )


@router.get("/weekly", response_model=list[DayPoint])
def weekly_stats(
    end: dt.date | None = None,
    days: int = Query(default=7, ge=2, le=31),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    last = end or dt.date.today()
    first = last - dt.timedelta(days=days - 1)
    water = dict(
        db.execute(
            select(WaterLog.date, func.sum(WaterLog.amount_ml))
            .where(WaterLog.user_id == user.id, WaterLog.date.between(first, last))
            .group_by(WaterLog.date)
        ).all()
    )
    meals = dict(
        db.execute(
            select(Meal.date, func.sum(Meal.calories))
            .where(Meal.user_id == user.id, Meal.date.between(first, last))
            .group_by(Meal.date)
        ).all()
    )
    workouts = {
        row[0]: (row[1], row[2])
        for row in db.execute(
            select(Workout.date, func.sum(Workout.duration_min), func.sum(Workout.calories_burned))
            .where(Workout.user_id == user.id, Workout.date.between(first, last))
            .group_by(Workout.date)
        ).all()
    }
    points = []
    for offset in range(days):
        day = first + dt.timedelta(days=offset)
        minutes, burned = workouts.get(day, (0, 0))
        points.append(
            DayPoint(
                date=day,
                water_ml=int(water.get(day, 0)),
                calories_in=int(meals.get(day, 0)),
                calories_burned=int(burned or 0),
                workout_minutes=int(minutes or 0),
            )
        )
    return points
