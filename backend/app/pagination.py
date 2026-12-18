import math

from fastapi import HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session


class PageParams:
    def __init__(
        self,
        page: int = Query(1, ge=1),
        page_size: int = Query(10, ge=1, le=50),
    ):
        self.page = page
        self.page_size = page_size


def paginate(db: Session, stmt, params: PageParams) -> dict:
    total = db.scalar(select(func.count()).select_from(stmt.order_by(None).subquery())) or 0
    items = db.scalars(stmt.offset((params.page - 1) * params.page_size).limit(params.page_size)).all()
    return {
        "items": items,
        "total": total,
        "page": params.page,
        "page_size": params.page_size,
        "pages": max(1, math.ceil(total / params.page_size)),
    }


def order_clause(column, order: str, model):
    primary = column.asc() if order == "asc" else column.desc()
    tiebreak = model.id.asc() if order == "asc" else model.id.desc()
    return primary, tiebreak


def check_range(date_from, date_to) -> None:
    if date_from and date_to and date_from > date_to:
        raise HTTPException(422, "date_from must not be after date_to")
