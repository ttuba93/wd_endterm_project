import datetime as dt
from typing import Literal

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user, get_owned
from ..models import Meal, User
from ..pagination import PageParams, check_range, order_clause, paginate
from ..schemas import MealIn, MealOut, MealType, Page

router = APIRouter(prefix="/meals", tags=["Meals"])

SORT_COLUMNS = {"date": Meal.date, "calories": Meal.calories, "name": Meal.name, "protein": Meal.protein_g}


def to_columns(data: MealIn) -> dict:
    values = data.model_dump(mode="python")
    values["meal_type"] = data.meal_type.value
    return values


@router.get("", response_model=Page[MealOut])
def list_meals(
    q: str | None = Query(default=None, max_length=100),
    meal_type: MealType | None = None,
    date: dt.date | None = None,
    date_from: dt.date | None = None,
    date_to: dt.date | None = None,
    sort: Literal["date", "calories", "name", "protein"] = "date",
    order: Literal["asc", "desc"] = "desc",
    pages: PageParams = Depends(),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    check_range(date_from, date_to)
    stmt = select(Meal).where(Meal.user_id == user.id)
    if q and q.strip():
        pattern = f"%{q.strip()}%"
        stmt = stmt.where(or_(Meal.name.ilike(pattern), Meal.notes.ilike(pattern)))
    if meal_type:
        stmt = stmt.where(Meal.meal_type == meal_type.value)
    if date:
        stmt = stmt.where(Meal.date == date)
    if date_from:
        stmt = stmt.where(Meal.date >= date_from)
    if date_to:
        stmt = stmt.where(Meal.date <= date_to)
    return paginate(db, stmt.order_by(*order_clause(SORT_COLUMNS[sort], order, Meal)), pages)


@router.post("", response_model=MealOut, status_code=status.HTTP_201_CREATED)
def create_meal(data: MealIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    meal = Meal(user_id=user.id, **to_columns(data))
    db.add(meal)
    db.commit()
    return meal


@router.put("/{meal_id}", response_model=MealOut)
def update_meal(meal_id: int, data: MealIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    meal = get_owned(db, Meal, meal_id, user)
    for field, value in to_columns(data).items():
        setattr(meal, field, value)
    db.commit()
    return meal


@router.delete("/{meal_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_meal(meal_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.delete(get_owned(db, Meal, meal_id, user))
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
