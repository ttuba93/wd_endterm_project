import datetime as dt
from typing import Literal

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user, get_owned
from ..models import User, WaterLog
from ..pagination import PageParams, check_range, order_clause, paginate
from ..schemas import Page, WaterIn, WaterOut

router = APIRouter(prefix="/water", tags=["Water"])

SORT_COLUMNS = {"date": WaterLog.date, "amount": WaterLog.amount_ml, "time": WaterLog.created_at}


@router.get("", response_model=Page[WaterOut])
def list_water(
    date: dt.date | None = None,
    date_from: dt.date | None = None,
    date_to: dt.date | None = None,
    sort: Literal["date", "amount", "time"] = "time",
    order: Literal["asc", "desc"] = "desc",
    pages: PageParams = Depends(),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    check_range(date_from, date_to)
    stmt = select(WaterLog).where(WaterLog.user_id == user.id)
    if date:
        stmt = stmt.where(WaterLog.date == date)
    if date_from:
        stmt = stmt.where(WaterLog.date >= date_from)
    if date_to:
        stmt = stmt.where(WaterLog.date <= date_to)
    return paginate(db, stmt.order_by(*order_clause(SORT_COLUMNS[sort], order, WaterLog)), pages)


@router.post("", response_model=WaterOut, status_code=status.HTTP_201_CREATED)
def add_water(data: WaterIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    log = WaterLog(user_id=user.id, **data.model_dump())
    db.add(log)
    db.commit()
    db.refresh(log)
    return log


@router.delete("/{log_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_water(log_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.delete(get_owned(db, WaterLog, log_id, user))
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
