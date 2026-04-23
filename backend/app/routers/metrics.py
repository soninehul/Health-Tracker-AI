from datetime import date
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models import HealthMetric, User
from app.schemas import HealthMetricCreate, HealthMetricOut, HealthMetricUpdate

router = APIRouter(prefix="/metrics", tags=["metrics"])


@router.get("", response_model=list[HealthMetricOut])
def list_metrics(
    current: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    start: date | None = Query(default=None),
    end: date | None = Query(default=None),
):
    q = select(HealthMetric).where(HealthMetric.user_id == current.id).order_by(HealthMetric.entry_date.desc())
    if start is not None:
        q = q.where(HealthMetric.entry_date >= start)
    if end is not None:
        q = q.where(HealthMetric.entry_date <= end)
    return list(db.scalars(q).all())


@router.post("", response_model=HealthMetricOut, status_code=status.HTTP_201_CREATED)
def create_metric(
    payload: HealthMetricCreate,
    current: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    existing = db.scalar(
        select(HealthMetric).where(
            HealthMetric.user_id == current.id,
            HealthMetric.entry_date == payload.entry_date,
        )
    )
    if existing:
        raise HTTPException(status_code=400, detail="Metric for this date already exists; use edit to update.")
    row = HealthMetric(
        user_id=current.id,
        entry_date=payload.entry_date,
        weight_kg=payload.weight_kg,
        calories=payload.calories,
        sleep_hours=payload.sleep_hours,
        steps=payload.steps,
        notes=payload.notes,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


@router.patch("/{metric_id}", response_model=HealthMetricOut)
def update_metric(
    metric_id: UUID,
    payload: HealthMetricUpdate,
    current: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    row = db.get(HealthMetric, metric_id)
    if not row or row.user_id != current.id:
        raise HTTPException(status_code=404, detail="Metric not found")
    data = payload.model_dump(exclude_unset=True)
    for k, v in data.items():
        setattr(row, k, v)
    db.commit()
    db.refresh(row)
    return row


@router.delete("/{metric_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_metric(
    metric_id: UUID,
    current: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    row = db.get(HealthMetric, metric_id)
    if not row or row.user_id != current.id:
        raise HTTPException(status_code=404, detail="Metric not found")
    db.delete(row)
    db.commit()
    return None
