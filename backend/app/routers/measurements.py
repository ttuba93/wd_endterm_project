import datetime as dt
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user, get_owned
from ..models import Measurement, User
from ..pagination import PageParams, check_range, order_clause, paginate
from ..schemas import MeasurementIn, MeasurementOut, Page

router = APIRouter(prefix="/measurements", tags=["Measurements"])

SORT_COLUMNS = {"date": Measurement.date, "weight": Measurement.weight_kg, "waist": Measurement.waist_cm}


def ensure_date_free(db: Session, user: User, date: dt.date, exclude_id: int | None = None) -> None:
    stmt = select(Measurement.id).where(Measurement.user_id == user.id, Measurement.date == date)
    if exclude_id is not None:
        stmt = stmt.where(Measurement.id != exclude_id)
    if db.scalar(stmt):
        raise HTTPException(status.HTTP_409_CONFLICT, "A measurement for this date already exists")


@router.get("", response_model=Page[MeasurementOut])
def list_measurements(
    date_from: dt.date | None = None,
    date_to: dt.date | None = None,
    sort: Literal["date", "weight", "waist"] = "date",
    order: Literal["asc", "desc"] = "desc",
    pages: PageParams = Depends(),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    check_range(date_from, date_to)
    stmt = select(Measurement).where(Measurement.user_id == user.id)
    if date_from:
        stmt = stmt.where(Measurement.date >= date_from)
    if date_to:
        stmt = stmt.where(Measurement.date <= date_to)
    return paginate(db, stmt.order_by(*order_clause(SORT_COLUMNS[sort], order, Measurement)), pages)


@router.post("", response_model=MeasurementOut, status_code=status.HTTP_201_CREATED)
def create_measurement(data: MeasurementIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    ensure_date_free(db, user, data.date)
    item = Measurement(user_id=user.id, **data.model_dump())
    db.add(item)
    db.commit()
    return item


@router.put("/{measurement_id}", response_model=MeasurementOut)
def update_measurement(
    measurement_id: int, data: MeasurementIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    item = get_owned(db, Measurement, measurement_id, user)
    ensure_date_free(db, user, data.date, exclude_id=item.id)
    for field, value in data.model_dump().items():
        setattr(item, field, value)
    db.commit()
    return item


@router.delete("/{measurement_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_measurement(measurement_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.delete(get_owned(db, Measurement, measurement_id, user))
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
