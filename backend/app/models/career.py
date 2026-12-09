from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import (
    JSON,
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    SmallInteger,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.database import Base

if TYPE_CHECKING:
    from app.models.skill import Skill


class CareerRole(Base):
    __tablename__ = "career_roles"
    __table_args__ = (
        CheckConstraint(
            "min_months >= 1 AND max_months >= min_months AND max_months <= 36",
            name="ck_career_roles_months_range",
        ),
    )

    id: Mapped[int] = mapped_column(
        primary_key=True,
        autoincrement=True,
    )

    slug: Mapped[str] = mapped_column(
        String(80),
        unique=True,
        index=True,
        nullable=False,
    )

    title: Mapped[str] = mapped_column(
        String(120),
        unique=True,
        index=True,
        nullable=False,
    )

    category: Mapped[str] = mapped_column(
        String(80),
        index=True,
        nullable=False,
    )

    description: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )

    demand_level: Mapped[str] = mapped_column(
        String(30),
        default="High",
        nullable=False,
    )

    typical_timeline: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
    )

    min_months: Mapped[int] = mapped_column(
        SmallInteger,
        nullable=False,
    )

    max_months: Mapped[int] = mapped_column(
        SmallInteger,
        nullable=False,
    )

    interest_keywords: Mapped[list[str]] = mapped_column(
        JSON,
        nullable=False,
        default=list,
    )

    is_active: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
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

    role_skills: Mapped[list["CareerRoleSkill"]] = relationship(
        "CareerRoleSkill",
        back_populates="career_role",
        cascade="all, delete-orphan",
    )


class CareerRoleSkill(Base):
    __tablename__ = "career_role_skills"
    __table_args__ = (
        UniqueConstraint(
            "career_role_id",
            "skill_id",
            name="uq_career_role_skills_role_skill",
        ),
        CheckConstraint(
            "required_proficiency >= 1 AND required_proficiency <= 5",
            name="ck_career_role_skills_proficiency_range",
        ),
        CheckConstraint(
            "weight >= 1 AND weight <= 5",
            name="ck_career_role_skills_weight_range",
        ),
    )

    id: Mapped[int] = mapped_column(
        primary_key=True,
        autoincrement=True,
    )

    career_role_id: Mapped[int] = mapped_column(
        ForeignKey("career_roles.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )

    skill_id: Mapped[int] = mapped_column(
        ForeignKey("skills.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )

    required_proficiency: Mapped[int] = mapped_column(
        SmallInteger,
        nullable=False,
    )

    priority: Mapped[str] = mapped_column(
        String(20),
        default="High",
        nullable=False,
    )

    weight: Mapped[int] = mapped_column(
        SmallInteger,
        default=3,
        nullable=False,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    career_role: Mapped["CareerRole"] = relationship(
        "CareerRole",
        back_populates="role_skills",
    )

    skill: Mapped["Skill"] = relationship(
        "Skill",
        back_populates="career_role_skills",
    )