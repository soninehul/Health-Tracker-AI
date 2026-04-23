from datetime import date, timedelta
from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models import HealthGoal, HealthMetric, User
from app.schemas import DashboardStats, GoalTypeSchema

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("/stats", response_model=DashboardStats)
def dashboard_stats(current: Annotated[User, Depends(get_current_user)], db: Annotated[Session, Depends(get_db)]):
    latest = db.scalar(
        select(HealthMetric)
        .where(HealthMetric.user_id == current.id)
        .order_by(HealthMetric.entry_date.desc())
        .limit(1)
    )
    week_ago = date.today() - timedelta(days=7)
    count_7 = db.scalar(
        select(func.count())
        .select_from(HealthMetric)
        .where(HealthMetric.user_id == current.id, HealthMetric.entry_date >= week_ago)
    )
    goal_for_dashboard = db.scalar(
        select(HealthGoal)
        .where(HealthGoal.user_id == current.id)
        .order_by(HealthGoal.is_active.desc(), HealthGoal.created_at.desc())
        .limit(1)
    )
    return DashboardStats(
        latest_weight_kg=latest.weight_kg if latest else None,
        latest_calories=latest.calories if latest else None,
        latest_sleep_hours=latest.sleep_hours if latest else None,
        latest_steps=latest.steps if latest else None,
        last_metric_date=latest.entry_date if latest else None,
        active_goal_title=goal_for_dashboard.title if goal_for_dashboard else None,
        active_goal_type=GoalTypeSchema(goal_for_dashboard.goal_type.value) if goal_for_dashboard else None,
        entries_last_7_days=int(count_7 or 0),
    )
