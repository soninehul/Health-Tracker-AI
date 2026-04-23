from datetime import date
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models import BlogEntry, User
from app.schemas import BlogEntryCreate, BlogEntryOut, BlogEntryUpdate

router = APIRouter(prefix="/blog", tags=["blog"])


@router.get("", response_model=list[BlogEntryOut])
def list_entries(
    current: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
    start: date | None = Query(default=None),
    end: date | None = Query(default=None),
):
    q = select(BlogEntry).where(BlogEntry.user_id == current.id).order_by(BlogEntry.entry_date.desc())
    if start is not None:
        q = q.where(BlogEntry.entry_date >= start)
    if end is not None:
        q = q.where(BlogEntry.entry_date <= end)
    return list(db.scalars(q).all())


@router.post("", response_model=BlogEntryOut, status_code=status.HTTP_201_CREATED)
def create_entry(
    payload: BlogEntryCreate,
    current: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    row = BlogEntry(
        user_id=current.id,
        title=payload.title,
        content=payload.content,
        entry_date=payload.entry_date,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


@router.patch("/{entry_id}", response_model=BlogEntryOut)
def update_entry(
    entry_id: UUID,
    payload: BlogEntryUpdate,
    current: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    row = db.get(BlogEntry, entry_id)
    if not row or row.user_id != current.id:
        raise HTTPException(status_code=404, detail="Entry not found")
    data = payload.model_dump(exclude_unset=True)
    for k, v in data.items():
        setattr(row, k, v)
    db.commit()
    db.refresh(row)
    return row


@router.delete("/{entry_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_entry(
    entry_id: UUID,
    current: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
):
    row = db.get(BlogEntry, entry_id)
    if not row or row.user_id != current.id:
        raise HTTPException(status_code=404, detail="Entry not found")
    db.delete(row)
    db.commit()
    return None
