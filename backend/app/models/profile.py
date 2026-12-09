from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import (
    JSON,
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.database import Base

if TYPE_CHECKING:
    from app.models.user import User


class UserProfile(Base):
    __tablename__ = "user_profiles"
    __table_args__ = (
        CheckConstraint(
            "graduation_year >= 1980 AND graduation_year <= 2045",
            name="ck_user_profiles_graduation_year",
        ),
        CheckConstraint(
            "daily_learning_minutes >= 15 AND daily_learning_minutes <= 960",
            name="ck_user_profiles_daily_learning_minutes",
        ),
    )

    id: Mapped[int] = mapped_column(
        primary_key=True,
        autoincrement=True,
    )

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        index=True,
        nullable=False,
    )

    full_name: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
    )

    education_level: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
    )

    field_of_study: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
    )

    degree: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True,
        default=None,
    )

    branch: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True,
        default=None,
    )

    graduation_year: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    location: Mapped[str | None] = mapped_column(
        String(120),
        nullable=True,
        default=None,
    )

    career_interests: Mapped[list[str]] = mapped_column(
        JSON,
        nullable=False,
        default=list,
    )

    target_career: Mapped[str] = mapped_column(
        String(120),
        index=True,
        nullable=False,
    )

    daily_learning_time: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
    )

    daily_learning_minutes: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    career_goal: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    onboarding_completed: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False,
    )

    onboarding_completed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
        default=None,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    user: Mapped["User"] = relationship(
        "User",
        back_populates="profile",
    )