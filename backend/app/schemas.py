import datetime as dt
from enum import Enum
from typing import Generic, TypeVar

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

T = TypeVar("T")


class WorkoutType(str, Enum):
    cardio = "cardio"
    strength = "strength"
    yoga = "yoga"
    pilates = "pilates"
    stretching = "stretching"
    dance = "dance"
    walking = "walking"
    other = "other"


class MealType(str, Enum):
    breakfast = "breakfast"
    lunch = "lunch"
    dinner = "dinner"
    snack = "snack"


class Difficulty(str, Enum):
    beginner = "beginner"
    intermediate = "intermediate"
    advanced = "advanced"


class MuscleGroup(str, Enum):
    full_body = "full_body"
    legs = "legs"
    glutes = "glutes"
    core = "core"
    arms = "arms"
    back = "back"
    chest = "chest"
    shoulders = "shoulders"


class Sex(str, Enum):
    female = "female"
    male = "male"


class Activity(str, Enum):
    sedentary = "sedentary"
    light = "light"
    moderate = "moderate"
    active = "active"


class ORM(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class Page(BaseModel, Generic[T]):
    items: list[T]
    total: int
    page: int
    page_size: int
    pages: int


class RegisterIn(BaseModel):
    email: EmailStr
    username: str = Field(min_length=2, max_length=30)
    password: str = Field(min_length=8, max_length=72)

    @field_validator("username")
    @classmethod
    def strip_username(cls, value: str) -> str:
        value = value.strip()
        if len(value) < 2:
            raise ValueError("username must have at least 2 characters")
        return value

    @field_validator("password")
    @classmethod
    def password_bytes(cls, value: str) -> str:
        if len(value.encode()) > 72:
            raise ValueError("password must be at most 72 bytes")
        return value


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=72)


class RefreshIn(BaseModel):
    refresh: str = Field(min_length=1)


class TokenPair(BaseModel):
    access: str
    refresh: str
    token_type: str = "bearer"


class AccessToken(BaseModel):
    access: str
    token_type: str = "bearer"


class UserOut(ORM):
    id: int
    email: str
    username: str
    role: str
    water_goal_ml: int
    calorie_goal: int
    created_at: dt.datetime


class UserPatch(BaseModel):
    username: str | None = Field(default=None, min_length=2, max_length=30)
    water_goal_ml: int | None = Field(default=None, ge=500, le=10000)
    calorie_goal: int | None = Field(default=None, ge=800, le=6000)


class PasswordChange(BaseModel):
    old_password: str = Field(min_length=1, max_length=72)
    new_password: str = Field(min_length=8, max_length=72)

    @field_validator("new_password")
    @classmethod
    def password_bytes(cls, value: str) -> str:
        if len(value.encode()) > 72:
            raise ValueError("password must be at most 72 bytes")
        return value


class WorkoutExerciseIn(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    sets: int = Field(ge=1, le=30)
    reps: int = Field(ge=1, le=500)
    weight_kg: float | None = Field(default=None, ge=0, le=500)


class WorkoutExerciseOut(ORM, WorkoutExerciseIn):
    id: int
    workout_id: int


class WorkoutIn(BaseModel):
    date: dt.date = Field(default_factory=dt.date.today)
    title: str = Field(min_length=1, max_length=80)
    type: WorkoutType
    duration_min: int = Field(ge=1, le=600)
    calories_burned: int = Field(default=0, ge=0, le=5000)
    intensity: int = Field(default=3, ge=1, le=5)
    notes: str | None = Field(default=None, max_length=500)


class WorkoutOut(ORM):
    id: int
    date: dt.date
    title: str
    type: str
    duration_min: int
    calories_burned: int
    intensity: int
    notes: str | None
    exercises: list[WorkoutExerciseOut] = []


class MealIn(BaseModel):
    date: dt.date = Field(default_factory=dt.date.today)
    meal_type: MealType
    name: str = Field(min_length=1, max_length=100)
    calories: int = Field(ge=0, le=5000)
    protein_g: float = Field(default=0, ge=0, le=500)
    carbs_g: float = Field(default=0, ge=0, le=1000)
    fat_g: float = Field(default=0, ge=0, le=500)
    notes: str | None = Field(default=None, max_length=500)


class MealOut(ORM):
    id: int
    date: dt.date
    meal_type: str
    name: str
    calories: int
    protein_g: float
    carbs_g: float
    fat_g: float
    notes: str | None


class WaterIn(BaseModel):
    date: dt.date = Field(default_factory=dt.date.today)
    amount_ml: int = Field(ge=50, le=2000)


class WaterOut(ORM):
    id: int
    date: dt.date
    amount_ml: int
    created_at: dt.datetime


class MeasurementIn(BaseModel):
    date: dt.date = Field(default_factory=dt.date.today)
    weight_kg: float = Field(ge=20, le=400)
    height_cm: float | None = Field(default=None, ge=80, le=250)
    waist_cm: float | None = Field(default=None, ge=30, le=250)
    hips_cm: float | None = Field(default=None, ge=30, le=250)
    chest_cm: float | None = Field(default=None, ge=30, le=250)
    body_fat_pct: float | None = Field(default=None, ge=2, le=70)
    notes: str | None = Field(default=None, max_length=500)


class MeasurementOut(ORM):
    id: int
    date: dt.date
    weight_kg: float
    height_cm: float | None
    waist_cm: float | None
    hips_cm: float | None
    chest_cm: float | None
    body_fat_pct: float | None
    notes: str | None


class ExerciseIn(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    category: WorkoutType
    muscle_group: MuscleGroup
    difficulty: Difficulty
    description: str | None = Field(default=None, max_length=1000)


class ExerciseOut(ORM):
    id: int
    name: str
    category: str
    muscle_group: str
    difficulty: str
    description: str | None


class DailyStats(BaseModel):
    date: dt.date
    water_ml: int
    water_goal_ml: int
    calories_in: int
    calorie_goal: int
    protein_g: float
    carbs_g: float
    fat_g: float
    workouts_count: int
    workout_minutes: int
    calories_burned: int
    latest_weight_kg: float | None


class DayPoint(BaseModel):
    date: dt.date
    water_ml: int
    calories_in: int
    calories_burned: int
    workout_minutes: int


class CalcIn(BaseModel):
    weight_kg: float = Field(ge=20, le=400)
    height_cm: float = Field(ge=80, le=250)
    age: int = Field(ge=10, le=100)
    sex: Sex
    activity: Activity


class CalcOut(BaseModel):
    bmi: float
    bmi_category: str
    bmr: int
    daily_calories: int
    water_ml: int
