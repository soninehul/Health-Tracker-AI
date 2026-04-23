from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models import HealthGoal, HealthGoalType, User
from app.schemas import GoalTypeSchema, HealthGoalCreate, HealthGoalOut, HealthGoalUpdate

router = APIRouter(prefix="/goals", tags=["goals"])


@router.get("", response_model=list[HealthGoalOut])
def list_goals(current: Annotated[User, Depends(get_current_user)], db: Annotated[Session, Depends(get_db)]):
    q = select(HealthGoal).where(HealthGoal.user_id == current.id).order_by(HealthGoal.created_at.desc())
    return list(db.scalars(q).all())


@router.post("", response_model=HealthGoalOut, status_code=status.HTTP_201_CREATED)
def create_goal(
    payload: HealthGoalCreate,
    current: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    if payload.is_active:
        for g in db.scalars(select(HealthGoal).where(HealthGoal.user_id == current.id, HealthGoal.is_active)).all():
            g.is_active = False
    row = HealthGoal(
        user_id=current.id,
        goal_type=HealthGoalType(payload.goal_type.value),
        title=payload.title,
        description=payload.description,
        is_active=payload.is_active,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


@router.patch("/{goal_id}", response_model=HealthGoalOut)
def update_goal(
    goal_id: UUID,
    payload: HealthGoalUpdate,
    current: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    row = db.get(HealthGoal, goal_id)
    if not row or row.user_id != current.id:
        raise HTTPException(status_code=404, detail="Goal not found")
    data = payload.model_dump(exclude_unset=True)
    if data.get("is_active") is True:
        for g in db.scalars(select(HealthGoal).where(HealthGoal.user_id == current.id, HealthGoal.is_active)).all():
            if g.id != row.id:
                g.is_active = False
    if payload.goal_type is not None:
        row.goal_type = HealthGoalType(payload.goal_type.value)
        data.pop("goal_type", None)
    for k, v in data.items():
        setattr(row, k, v)
    db.commit()
    db.refresh(row)
    return row


@router.delete("/{goal_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_goal(
    goal_id: UUID,
    current: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    row = db.get(HealthGoal, goal_id)
    if not row or row.user_id != current.id:
        raise HTTPException(status_code=404, detail="Goal not found")
    db.delete(row)
    db.commit()
    return None
