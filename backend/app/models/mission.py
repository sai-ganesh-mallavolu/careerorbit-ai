from datetime import date, datetime
from typing import TYPE_CHECKING

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Index,
    SmallInteger,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.database import Base

if TYPE_CHECKING:
    from app.models.roadmap import RoadmapTask
    from app.models.user import User


class DailyMission(Base):
    __tablename__ = "daily_missions"
    __table_args__ = (
        UniqueConstraint(
            "user_id",
            "mission_date",
            "order_index",
            name="uq_daily_missions_user_date_order",
        ),
        Index(
            "ix_daily_missions_user_date",
            "user_id",
            "mission_date",
        ),
        CheckConstraint(
            "duration_minutes >= 5 AND duration_minutes <= 240",
            name="ck_daily_missions_duration_range",
        ),
        CheckConstraint(
            "order_index >= 1",
            name="ck_daily_missions_order_positive",
        ),
    )

    id: Mapped[int] = mapped_column(
        primary_key=True,
        autoincrement=True,
    )

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )

    roadmap_task_id: Mapped[int | None] = mapped_column(
        ForeignKey("roadmap_tasks.id", ondelete="SET NULL"),
        index=True,
        nullable=True,
        default=None,
    )

    mission_date: Mapped[date] = mapped_column(
        Date,
        index=True,
        nullable=False,
    )

    title: Mapped[str] = mapped_column(
        String(180),
        nullable=False,
    )

    description: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    category: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
    )

    skill_name: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
    )

    priority: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
    )

    duration_minutes: Mapped[int] = mapped_column(
        SmallInteger,
        nullable=False,
    )

    order_index: Mapped[int] = mapped_column(
        SmallInteger,
        nullable=False,
    )

    is_completed: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False,
    )

    completed_at: Mapped[datetime | None] = mapped_column(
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

    user: Mapped["User"] = relationship("User")
    roadmap_task: Mapped["RoadmapTask | None"] = relationship("RoadmapTask")