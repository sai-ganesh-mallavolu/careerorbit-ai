from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import (
    JSON,
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Integer,
    SmallInteger,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.database import Base

if TYPE_CHECKING:
    from app.models.career import CareerRole
    from app.models.user import User


class Roadmap(Base):
    __tablename__ = "roadmaps"
    __table_args__ = (
        CheckConstraint(
            "total_weeks >= 1 AND total_weeks <= 52",
            name="ck_roadmaps_total_weeks_range",
        ),
        CheckConstraint(
            "daily_learning_minutes >= 15 AND daily_learning_minutes <= 960",
            name="ck_roadmaps_daily_learning_minutes",
        ),
        CheckConstraint(
            "project_start_week >= 1 AND project_duration_weeks >= 1",
            name="ck_roadmaps_project_schedule",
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

    career_role_id: Mapped[int | None] = mapped_column(
        ForeignKey("career_roles.id", ondelete="SET NULL"),
        index=True,
        nullable=True,
        default=None,
    )

    career_slug: Mapped[str] = mapped_column(
        String(80),
        index=True,
        nullable=False,
    )

    career_title: Mapped[str] = mapped_column(
        String(120),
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

    total_weeks: Mapped[int] = mapped_column(
        SmallInteger,
        nullable=False,
    )

    daily_learning_minutes: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    is_active: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        index=True,
        nullable=False,
    )

    project_title: Mapped[str] = mapped_column(
        String(180),
        nullable=False,
    )

    project_description: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    project_start_week: Mapped[int] = mapped_column(
        SmallInteger,
        nullable=False,
    )

    project_duration_weeks: Mapped[int] = mapped_column(
        SmallInteger,
        nullable=False,
    )

    project_outcome: Mapped[str] = mapped_column(
        String(120),
        nullable=False,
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
    career_role: Mapped["CareerRole | None"] = relationship("CareerRole")

    phases: Mapped[list["RoadmapPhase"]] = relationship(
        "RoadmapPhase",
        back_populates="roadmap",
        cascade="all, delete-orphan",
        order_by="RoadmapPhase.phase_number",
    )


class RoadmapPhase(Base):
    __tablename__ = "roadmap_phases"
    __table_args__ = (
        UniqueConstraint(
            "roadmap_id",
            "phase_number",
            name="uq_roadmap_phases_roadmap_number",
        ),
        CheckConstraint(
            "phase_number >= 1 AND phase_number <= 10",
            name="ck_roadmap_phases_number_range",
        ),
        CheckConstraint(
            "start_week >= 1 AND end_week >= start_week",
            name="ck_roadmap_phases_weeks_range",
        ),
    )

    id: Mapped[int] = mapped_column(
        primary_key=True,
        autoincrement=True,
    )

    roadmap_id: Mapped[int] = mapped_column(
        ForeignKey("roadmaps.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )

    phase_number: Mapped[int] = mapped_column(
        SmallInteger,
        nullable=False,
    )

    slug: Mapped[str] = mapped_column(
        String(80),
        nullable=False,
    )

    title: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
    )

    description: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    start_week: Mapped[int] = mapped_column(
        SmallInteger,
        nullable=False,
    )

    end_week: Mapped[int] = mapped_column(
        SmallInteger,
        nullable=False,
    )

    skills: Mapped[list[str]] = mapped_column(
        JSON,
        nullable=False,
        default=list,
    )

    milestones: Mapped[list[str]] = mapped_column(
        JSON,
        nullable=False,
        default=list,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    roadmap: Mapped["Roadmap"] = relationship(
        "Roadmap",
        back_populates="phases",
    )

    weeks: Mapped[list["RoadmapWeek"]] = relationship(
        "RoadmapWeek",
        back_populates="phase",
        cascade="all, delete-orphan",
        order_by="RoadmapWeek.week_number",
    )


class RoadmapWeek(Base):
    __tablename__ = "roadmap_weeks"
    __table_args__ = (
        UniqueConstraint(
            "phase_id",
            "week_number",
            name="uq_roadmap_weeks_phase_week",
        ),
        CheckConstraint(
            "week_number >= 1 AND week_number <= 52",
            name="ck_roadmap_weeks_number_range",
        ),
    )

    id: Mapped[int] = mapped_column(
        primary_key=True,
        autoincrement=True,
    )

    phase_id: Mapped[int] = mapped_column(
        ForeignKey("roadmap_phases.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )

    week_number: Mapped[int] = mapped_column(
        SmallInteger,
        nullable=False,
    )

    title: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
    )

    description: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    phase: Mapped["RoadmapPhase"] = relationship(
        "RoadmapPhase",
        back_populates="weeks",
    )

    tasks: Mapped[list["RoadmapTask"]] = relationship(
        "RoadmapTask",
        back_populates="week",
        cascade="all, delete-orphan",
        order_by="RoadmapTask.order_index",
    )


class RoadmapTask(Base):
    __tablename__ = "roadmap_tasks"
    __table_args__ = (
        UniqueConstraint(
            "week_id",
            "order_index",
            name="uq_roadmap_tasks_week_order",
        ),
        CheckConstraint(
            "order_index >= 1",
            name="ck_roadmap_tasks_order_positive",
        ),
    )

    id: Mapped[int] = mapped_column(
        primary_key=True,
        autoincrement=True,
    )

    week_id: Mapped[int] = mapped_column(
        ForeignKey("roadmap_weeks.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )

    title: Mapped[str] = mapped_column(
        String(250),
        nullable=False,
    )

    skill_name: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True,
        default=None,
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

    week: Mapped["RoadmapWeek"] = relationship(
        "RoadmapWeek",
        back_populates="tasks",
    )