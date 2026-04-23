from datetime import date, datetime
from enum import Enum
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class GoalTypeSchema(str, Enum):
    lose_weight = "lose_weight"
    gain_muscle = "gain_muscle"
    recomp = "recomp"
    maintain = "maintain"
    general_wellness = "general_wellness"


class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    full_name: str | None = Field(default=None, max_length=255)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: EmailStr
    full_name: str | None
    created_at: datetime


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class HealthMetricBase(BaseModel):
    entry_date: date
    weight_kg: float | None = Field(default=None, ge=20, le=400)
    calories: int | None = Field(default=None, ge=0, le=20000)
    sleep_hours: float | None = Field(default=None, ge=0, le=24)
    steps: int | None = Field(default=None, ge=0, le=200000)
    notes: str | None = None


class HealthMetricCreate(HealthMetricBase):
    pass


class HealthMetricUpdate(BaseModel):
    weight_kg: float | None = Field(default=None, ge=20, le=400)
    calories: int | None = Field(default=None, ge=0, le=20000)
    sleep_hours: float | None = Field(default=None, ge=0, le=24)
    steps: int | None = Field(default=None, ge=0, le=200000)
    notes: str | None = None


class HealthMetricOut(HealthMetricBase):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    created_at: datetime
    updated_at: datetime


class HealthGoalCreate(BaseModel):
    goal_type: GoalTypeSchema
    title: str = Field(min_length=1, max_length=255)
    description: str | None = None
    is_active: bool = True


class HealthGoalUpdate(BaseModel):
    goal_type: GoalTypeSchema | None = None
    title: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = None
    is_active: bool | None = None


class HealthGoalOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    goal_type: GoalTypeSchema
    title: str
    description: str | None
    is_active: bool
    created_at: datetime


class BlogEntryCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    content: str = Field(min_length=1)
    entry_date: date


class BlogEntryUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    content: str | None = Field(default=None, min_length=1)
    entry_date: date | None = None


class BlogEntryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    title: str
    content: str
    entry_date: date
    created_at: datetime
    updated_at: datetime


class WeeklyInsightOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    week_start: date
    summary: str
    guidelines: str
    generated_at: datetime


class DashboardStats(BaseModel):
    latest_weight_kg: float | None
    latest_calories: int | None
    latest_sleep_hours: float | None
    latest_steps: int | None
    last_metric_date: date | None
    active_goal_title: str | None
    active_goal_type: GoalTypeSchema | None
    entries_last_7_days: int
