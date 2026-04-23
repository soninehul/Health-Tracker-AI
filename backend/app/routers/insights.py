from datetime import date, timedelta
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models import BlogEntry, HealthGoal, HealthMetric, User, WeeklyInsight
from app.schemas import WeeklyInsightOut
from app.services.openai_service import generate_weekly_insight

router = APIRouter(prefix="/insights", tags=["insights"])


def _week_start(d: date) -> date:
    return d - timedelta(days=d.weekday())


@router.get("/weekly", response_model=list[WeeklyInsightOut])
def list_insights(
    current: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    limit: int = Query(default=12, ge=1, le=52),
):
    q = (
        select(WeeklyInsight)
        .where(WeeklyInsight.user_id == current.id)
        .order_by(WeeklyInsight.week_start.desc())
        .limit(limit)
    )
    return list(db.scalars(q).all())


@router.post("/weekly/generate", response_model=WeeklyInsightOut)
def generate_for_week(
    current: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    week_start: date | None = Query(
        default=None,
        description="Monday of the week; defaults to current ISO week Monday.",
    ),
):
    ws = week_start or _week_start(date.today())
    if ws.weekday() != 0:
        raise HTTPException(status_code=400, detail="week_start must be a Monday")
    we = ws + timedelta(days=6)
    month_start = date.today() - timedelta(days=30)

    metrics_week = list(
        db.scalars(
            select(HealthMetric).where(
                HealthMetric.user_id == current.id,
                HealthMetric.entry_date >= ws,
                HealthMetric.entry_date <= we,
            )
        ).all()
    )
    blogs_week = list(
        db.scalars(
            select(BlogEntry).where(
                BlogEntry.user_id == current.id,
                BlogEntry.entry_date >= ws,
                BlogEntry.entry_date <= we,
            )
        ).all()
    )
    metrics_month = list(
        db.scalars(
            select(HealthMetric).where(
                HealthMetric.user_id == current.id,
                HealthMetric.entry_date >= month_start,
            )
        ).all()
    )
    blogs_month = list(
        db.scalars(
            select(BlogEntry).where(
                BlogEntry.user_id == current.id,
                BlogEntry.entry_date >= month_start,
            )
        ).all()
    )
    goal = db.scalar(
        select(HealthGoal)
        .where(HealthGoal.user_id == current.id, HealthGoal.is_active.is_(True))
        .order_by(HealthGoal.created_at.desc())
        .limit(1)
    )

    summary, guidelines = generate_weekly_insight(ws, metrics_week, blogs_week, goal, metrics_month, blogs_month)

    existing = db.scalar(
        select(WeeklyInsight).where(WeeklyInsight.user_id == current.id, WeeklyInsight.week_start == ws)
    )
    if existing:
        existing.summary = summary
        existing.guidelines = guidelines
        db.commit()
        db.refresh(existing)
        return existing

    row = WeeklyInsight(user_id=current.id, week_start=ws, summary=summary, guidelines=guidelines)
    db.add(row)
    db.commit()
    db.refresh(row)
    return row
