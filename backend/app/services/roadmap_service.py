from datetime import datetime, timezone

from sqlalchemy import select, update
from sqlalchemy.orm import Session, selectinload

from app.core.exceptions import NotFoundError
from app.core.logging import get_logger
from app.models.roadmap import Roadmap, RoadmapPhase, RoadmapTask, RoadmapWeek
from app.models.user import User
from app.schemas.roadmap import (
    PhaseStatus,
    RoadmapGenerateResponse,
    RoadmapPhaseResponse,
    RoadmapProjectMilestone,
    RoadmapResponse,
    RoadmapTaskResponse,
    RoadmapTaskToggleResponse,
    RoadmapWeekResponse,
    WeekStatus,
)
from app.schemas.skill_gap import SkillGapItem
from app.services import skill_gap_service

logger = get_logger(__name__)

# Career-specific capstone project blueprints for Phase 3 (Practical Experience)
CAREER_CAPSTONE_PROJECTS: dict[str, tuple[str, str, str]] = {
    "software-engineer": (
        "Build a Full-Stack Career Project",
        "Design, implement, test, and deploy a full-stack web application with authentication, relational persistence, and clean API documentation.",
        "Portfolio project",
    ),
    "frontend-developer": (
        "Build a Production React & TypeScript Web App",
        "Create a responsive, accessible multi-page web app with reusable components, API integration, and strong Lighthouse performance.",
        "Live deployed web app",
    ),
    "backend-developer": (
        "Build a Secure REST API & Database Service",
        "Architect a modular backend service with session/JWT auth, normalized PostgreSQL schema, automated tests, and Docker deployment.",
        "Production API service",
    ),
    "full-stack-developer": (
        "Ship an End-to-End SaaS Starter Product",
        "Combine a modern React frontend with a secure backend API, database migrations, and automated CI checks.",
        "Deployed full-stack app",
    ),
    "data-analyst": (
        "Build an Executive Business Intelligence Dashboard",
        "Clean a multi-table business dataset in SQL and Python, derive KPIs, and present an interactive Power BI dashboard with insights.",
        "Analytics case study",
    ),
    "data-scientist": (
        "Build an End-to-End Predictive Modeling Case Study",
        "Run exploratory data analysis, statistical validation, feature engineering, and model evaluation with a clear business readout.",
        "ML case study & notebook",
    ),
    "data-engineer": (
        "Build an Automated ETL Data Pipeline & Warehouse",
        "Ingest raw datasets with Python, transform and validate tables with SQL/Spark, and orchestrate idempotent warehouse loads.",
        "Production data pipeline",
    ),
    "ai-ml-engineer": (
        "Build & Deploy an AI-Powered Application",
        "Train or integrate an ML/LLM workflow behind a tested API with evaluation metrics, guardrails, and containerized deployment.",
        "Deployed AI application",
    ),
    "cloud-engineer": (
        "Deploy a High-Availability Cloud Architecture",
        "Provision containerized services on cloud infrastructure with networking, IAM least privilege, logging, and automated backups.",
        "Cloud architecture repo",
    ),
    "devops-engineer": (
        "Build a Containerized CI/CD Delivery Pipeline",
        "Dockerize a multi-service app, automate linting/tests/builds in CI/CD, and deploy with health probes and rollback safety.",
        "Automated DevOps stack",
    ),
    "cybersecurity-engineer": (
        "Perform a Full Web App Security Assessment Lab",
        "Audit a sample application against OWASP Top 10, document reproducible findings, and implement verified security hardening fixes.",
        "Security audit report",
    ),
    "business-analyst": (
        "Deliver a Data-Backed Product Strategy Proposal",
        "Translate business goals into user stories, SQL-backed KPI analysis, process diagrams, and a stakeholder presentation.",
        "Business strategy deck",
    ),
}


def _choose_weeks_per_phase(estimated_weeks_to_close: int) -> int:
    """Choose a balanced 4-phase plan length (8, 12, or 16 weeks) from skill gap effort."""
    if estimated_weeks_to_close <= 6:
        return 2  # 8-week accelerated plan
    if estimated_weeks_to_close <= 12:
        return 3  # 12-week standard plan
    return 4  # 16-week comprehensive plan


def _build_skill_week_tasks(
    skill_item: SkillGapItem,
    phase_index: int,
) -> tuple[str, str, list[tuple[str, str]]]:
    """Return (week_title, week_description, list[(task_title, skill_name)])."""
    skill_name = skill_item.name
    if phase_index == 1:
        title = f"{skill_name} Foundations"
        description = (
            f"Build core mastery in {skill_name} (current Level {skill_item.current_proficiency} "
            f"to target Level {skill_item.required_proficiency})."
        )
        tasks = [
            (
                f"Review core {skill_name} concepts and complete structured notes",
                skill_name,
            ),
            (
                skill_item.action,
                skill_name,
            ),
            (
                f"Complete a hands-on {skill_name} mini-exercise and push it to GitHub",
                skill_name,
            ),
        ]
        return title, description, tasks

    title = f"Applied {skill_name} Mastery"
    description = (
        f"Deepen practical fluency in {skill_name} through real-world problem solving "
        f"and intermediate exercises."
    )
    tasks = [
        (
            f"Practice intermediate {skill_name} scenarios aligned with real interviews",
            skill_name,
        ),
        (
            f"Apply {skill_name} inside a small feature module with clean structure",
            skill_name,
        ),
        (
            f"Self-review your {skill_name} work and document key takeaways",
            skill_name,
        ),
    ]
    return title, description, tasks


def _build_project_week_tasks(
    career_title: str,
    project_title: str,
    offset: int,
    core_skill_names: list[str],
) -> tuple[str, str, list[tuple[str, str | None]]]:
    primary_skill = core_skill_names[0] if core_skill_names else None
    secondary_skill = core_skill_names[1] if len(core_skill_names) > 1 else primary_skill

    templates: list[tuple[str, str, list[tuple[str, str | None]]]] = [
        (
            "Project Architecture & Setup",
            f"Scope {project_title}, define requirements, and initialize a clean repository.",
            [
                (f"Define core features and architecture for {project_title}", primary_skill),
                ("Set up project repository, environment config, and data schema", primary_skill),
                ("Implement the first vertical slice end to end", primary_skill),
            ],
        ),
        (
            "Core Feature Implementation",
            f"Build the primary {career_title} workflows and integrate your core skills.",
            [
                (f"Implement main business logic using {primary_skill or 'core skills'}", primary_skill),
                (f"Integrate {secondary_skill or 'supporting tools'} and handle edge cases", secondary_skill),
                ("Commit clean milestones and verify core user flows locally", secondary_skill),
            ],
        ),
        (
            "Testing, Quality & Edge Cases",
            "Add automated checks, harden validation, and refine performance and UX.",
            [
                ("Write automated tests covering happy paths and failure cases", primary_skill),
                ("Fix bugs, tighten security/validation, and refactor messy modules", secondary_skill),
                ("Document setup instructions and architecture in README.md", None),
            ],
        ),
        (
            "Deployment & Portfolio Walkthrough",
            "Deploy the project live and prepare a concise demo for recruiters.",
            [
                ("Deploy the project to a live environment and verify health checks", secondary_skill),
                ("Record screenshots/demo notes explaining technical trade-offs", None),
                ("Publish project link to your portfolio and resume", None),
            ],
        ),
    ]
    return templates[offset % len(templates)]


def _build_readiness_week_tasks(
    career_title: str,
    offset: int,
    core_skill_names: list[str],
) -> tuple[str, str, list[tuple[str, str | None]]]:
    primary_skill = core_skill_names[0] if core_skill_names else None
    secondary_skill = core_skill_names[1] if len(core_skill_names) > 1 else primary_skill

    templates: list[tuple[str, str, list[tuple[str, str | None]]]] = [
        (
            "Portfolio & Resume Alignment",
            f"Align your resume, GitHub profile, and projects for {career_title} roles.",
            [
                (f"Tailor resume bullets to highlight measurable {career_title} impact", None),
                ("Pin top repositories with clean READMEs and live links", primary_skill),
                ("Prepare a 2-minute walkthrough of your capstone project", None),
            ],
        ),
        (
            "Technical Interview Drills",
            f"Practice timed {career_title} technical questions and core fundamentals.",
            [
                (f"Solve timed {primary_skill or 'technical'} interview problems", primary_skill),
                (f"Review common {secondary_skill or 'domain'} interview questions", secondary_skill),
                ("Write down weak spots from practice sessions and revise them", primary_skill),
            ],
        ),
        (
            "Mock Interviews & Communication",
            "Build confidence explaining technical decisions, trade-offs, and debugging steps.",
            [
                ("Complete a mock technical interview and note feedback", "Communication"),
                ("Practice STAR-format answers for teamwork and project challenges", "Communication"),
                ("Refine system/architecture explanations for clarity and brevity", primary_skill),
            ],
        ),
        (
            "Targeted Applications & Review",
            f"Apply strategically to {career_title} opportunities and close final readiness gaps.",
            [
                (f"Shortlist and apply to 10 relevant {career_title} openings", None),
                ("Re-check your skill proficiencies and update your CareerOrbit profile", primary_skill),
                ("Run a final review of your core concepts and interview checklist", secondary_skill),
            ],
        ),
    ]
    return templates[offset % len(templates)]


def _load_active_roadmap_model(db: Session, user_id: int) -> Roadmap | None:
    return db.scalar(
        select(Roadmap)
        .options(
            selectinload(Roadmap.phases)
            .selectinload(RoadmapPhase.weeks)
            .selectinload(RoadmapWeek.tasks)
        )
        .where(
            Roadmap.user_id == user_id,
            Roadmap.is_active.is_(True),
        )
        .order_by(Roadmap.id.desc())
    )


def _serialize_roadmap(roadmap: Roadmap) -> RoadmapResponse:
    sorted_phases = sorted(roadmap.phases, key=lambda p: p.phase_number)

    # First pass: compute raw counts and identify current_week / current_phase
    week_counts: dict[int, tuple[int, int, int]] = {}
    phase_counts: dict[int, tuple[int, int, int]] = {}
    total_completed = 0
    total_tasks = 0
    current_week: int | None = None
    current_phase_number: int | None = None

    for phase in sorted_phases:
        p_completed = 0
        p_total = 0
        sorted_weeks = sorted(phase.weeks, key=lambda w: w.week_number)
        for week in sorted_weeks:
            w_total = len(week.tasks)
            w_completed = sum(1 for t in week.tasks if t.is_completed)
            w_pct = round((w_completed / w_total) * 100) if w_total > 0 else 0
            week_counts[week.id] = (w_completed, w_total, w_pct)

            p_completed += w_completed
            p_total += w_total

            if current_week is None and w_pct < 100:
                current_week = week.week_number
                current_phase_number = phase.phase_number

        p_pct = round((p_completed / p_total) * 100) if p_total > 0 else 0
        phase_counts[phase.id] = (p_completed, p_total, p_pct)
        total_completed += p_completed
        total_tasks += p_total

    if current_week is None:
        current_week = roadmap.total_weeks
    if current_phase_number is None:
        current_phase_number = sorted_phases[-1].phase_number if sorted_phases else 1

    overall_pct = round((total_completed / total_tasks) * 100) if total_tasks > 0 else 0

    phase_responses: list[RoadmapPhaseResponse] = []
    for phase in sorted_phases:
        p_completed, p_total, p_pct = phase_counts[phase.id]
        if p_pct == 100 and p_total > 0:
            phase_status: PhaseStatus = "Completed"
        elif phase.phase_number == current_phase_number:
            phase_status = "Current"
        else:
            phase_status = "Upcoming"

        week_responses: list[RoadmapWeekResponse] = []
        for week in sorted(phase.weeks, key=lambda w: w.week_number):
            w_completed, w_total, w_pct = week_counts[week.id]
            if w_pct == 100 and w_total > 0:
                week_status: WeekStatus = "Completed"
            elif week.week_number == current_week or w_completed > 0:
                week_status = "In Progress"
            else:
                week_status = "Upcoming"

            sorted_tasks = sorted(week.tasks, key=lambda t: t.order_index)
            week_responses.append(
                RoadmapWeekResponse(
                    id=week.id,
                    week_number=week.week_number,
                    week_label=f"Week {week.week_number}",
                    title=week.title,
                    description=week.description,
                    status=week_status,
                    progress_percentage=w_pct,
                    completed_tasks_count=w_completed,
                    total_tasks_count=w_total,
                    tasks=[
                        RoadmapTaskResponse(
                            id=task.id,
                            title=task.title,
                            skill_name=task.skill_name,
                            order_index=task.order_index,
                            is_completed=task.is_completed,
                            completed_at=task.completed_at,
                        )
                        for task in sorted_tasks
                    ],
                )
            )

        weeks_label = (
            f"Week {phase.start_week}"
            if phase.start_week == phase.end_week
            else f"Weeks {phase.start_week}–{phase.end_week}"
        )

        phase_responses.append(
            RoadmapPhaseResponse(
                id=phase.id,
                phase_number=phase.phase_number,
                number=f"{phase.phase_number:02d}",
                slug=phase.slug,
                title=phase.title,
                weeks_label=weeks_label,
                start_week=phase.start_week,
                end_week=phase.end_week,
                description=phase.description,
                status=phase_status,
                progress_percentage=p_pct,
                completed_tasks_count=p_completed,
                total_tasks_count=p_total,
                skills=list(phase.skills or []),
                milestones=list(phase.milestones or []),
                weeks=week_responses,
            )
        )

    duration_label = (
        f"{roadmap.project_duration_weeks} week"
        if roadmap.project_duration_weeks == 1
        else f"{roadmap.project_duration_weeks} weeks"
    )

    return RoadmapResponse(
        id=roadmap.id,
        career_role_id=roadmap.career_role_id,
        career_slug=roadmap.career_slug,
        career_title=roadmap.career_title,
        title=roadmap.title,
        description=roadmap.description,
        total_weeks=roadmap.total_weeks,
        total_phases=len(phase_responses),
        current_week=current_week,
        current_phase_number=current_phase_number,
        overall_progress_percentage=overall_pct,
        completed_tasks_count=total_completed,
        total_tasks_count=total_tasks,
        daily_learning_minutes=roadmap.daily_learning_minutes,
        is_active=roadmap.is_active,
        project=RoadmapProjectMilestone(
            title=roadmap.project_title,
            description=roadmap.project_description,
            start_week=roadmap.project_start_week,
            start_label=f"Week {roadmap.project_start_week}",
            duration_weeks=roadmap.project_duration_weeks,
            duration_label=duration_label,
            outcome=roadmap.project_outcome,
        ),
        phases=phase_responses,
        created_at=roadmap.created_at,
        updated_at=roadmap.updated_at,
    )


def get_active_roadmap(db: Session, user: User) -> RoadmapResponse:
    """Return the authenticated user's active roadmap with live progress metrics."""
    roadmap = _load_active_roadmap_model(db, user.id)
    if roadmap is None:
        raise NotFoundError(
            message="No active roadmap found. Generate your personalized roadmap first.",
            code="ROADMAP_NOT_FOUND",
        )
    return _serialize_roadmap(roadmap)


def generate_roadmap(
    db: Session,
    user: User,
    career_slug: str | None = None,
) -> RoadmapGenerateResponse:
    """Generate and persist a personalized 4-phase roadmap from the user's skill gaps."""
    gap_analysis = skill_gap_service.get_skill_gap_analysis(
        db=db,
        user=user,
        career_slug=career_slug,
    )
    career = gap_analysis.career
    summary = gap_analysis.summary
    all_skills = gap_analysis.skills

    weeks_per_phase = _choose_weeks_per_phase(summary.estimated_weeks_to_close)
    total_weeks = weeks_per_phase * 4
    project_start_week = (weeks_per_phase * 2) + 1

    project_title, project_desc, project_outcome = CAREER_CAPSTONE_PROJECTS.get(
        career.slug,
        (
            f"Build a Practical {career.title} Capstone Project",
            f"Apply your core {career.title} skills to build, test, and publish a portfolio-ready project.",
            "Portfolio project",
        ),
    )

    # Prioritize open gaps first; fall back to role's core skills if all gaps are already met
    open_gaps = [item for item in all_skills if item.gap > 0]
    focus_pool = open_gaps if open_gaps else all_skills
    core_skill_names = [item.name for item in all_skills]

    # Archive any existing active roadmaps for this user
    db.execute(
        update(Roadmap)
        .where(Roadmap.user_id == user.id, Roadmap.is_active.is_(True))
        .values(is_active=False)
    )

    roadmap = Roadmap(
        user_id=user.id,
        career_role_id=career.career_role_id,
        career_slug=career.slug,
        career_title=career.title,
        title=f"{career.title} — {total_weeks} Week Plan",
        description=(
            f"Personalized {total_weeks}-week roadmap for {career.title}, tailored to your "
            f"{summary.daily_learning_time} daily learning pace and top skill gaps."
        ),
        total_weeks=total_weeks,
        daily_learning_minutes=summary.daily_learning_minutes,
        is_active=True,
        project_title=project_title,
        project_description=project_desc,
        project_start_week=project_start_week,
        project_duration_weeks=weeks_per_phase,
        project_outcome=project_outcome,
    )
    db.add(roadmap)
    db.flush()

    phase_blueprints = [
        (
            1,
            "foundation",
            "Foundation",
            f"Close your foundational {career.title} gaps and establish daily coding and study consistency.",
        ),
        (
            2,
            "core-development",
            "Core Development",
            f"Strengthen high-priority {career.title} skills through structured drills and applied workflows.",
        ),
        (
            3,
            "practical-experience",
            "Practical Experience",
            f"Turn your technical knowledge into proof of work by building {project_title}.",
        ),
        (
            4,
            "career-readiness",
            "Career Readiness",
            f"Polish your portfolio, practice technical interviews, and prepare for {career.title} roles.",
        ),
    ]

    for phase_num, phase_slug, phase_title, phase_desc in phase_blueprints:
        start_week = ((phase_num - 1) * weeks_per_phase) + 1
        end_week = phase_num * weeks_per_phase

        # Determine skills & milestones for this phase
        if phase_num == 1:
            phase_skill_items = [
                focus_pool[i % len(focus_pool)] for i in range(weeks_per_phase)
            ]
            phase_skills = list(dict.fromkeys(item.name for item in phase_skill_items))
            phase_milestones = [
                f"Build solid fundamentals in {name}" for name in phase_skills[:3]
            ]
        elif phase_num == 2:
            phase_skill_items = [
                focus_pool[(i + weeks_per_phase) % len(focus_pool)]
                for i in range(weeks_per_phase)
            ]
            phase_skills = list(dict.fromkeys(item.name for item in phase_skill_items))
            phase_milestones = [
                f"Apply {name} in intermediate practice modules"
                for name in phase_skills[:3]
            ]
        elif phase_num == 3:
            phase_skills = list(dict.fromkeys([*core_skill_names[:3], "Projects"]))
            phase_milestones = [
                f"Design and build {project_title}",
                "Add automated testing and clean documentation",
                "Deploy your project and publish it to your portfolio",
            ]
        else:
            phase_skills = list(
                dict.fromkeys([*core_skill_names[:2], "Interview Skills", "Communication"])
            )
            phase_milestones = [
                "Finalize resume and portfolio project walkthroughs",
                f"Complete timed {career.title} technical interview practice",
                "Run mock interviews and submit targeted applications",
            ]

        phase = RoadmapPhase(
            roadmap_id=roadmap.id,
            phase_number=phase_num,
            slug=phase_slug,
            title=phase_title,
            description=phase_desc,
            start_week=start_week,
            end_week=end_week,
            skills=phase_skills,
            milestones=phase_milestones,
        )
        db.add(phase)
        db.flush()

        for offset in range(weeks_per_phase):
            week_num = start_week + offset
            if phase_num == 1:
                skill_item = focus_pool[offset % len(focus_pool)]
                w_title, w_desc, w_tasks = _build_skill_week_tasks(skill_item, phase_index=1)
            elif phase_num == 2:
                skill_item = focus_pool[(offset + weeks_per_phase) % len(focus_pool)]
                w_title, w_desc, w_tasks = _build_skill_week_tasks(skill_item, phase_index=2)
            elif phase_num == 3:
                w_title, w_desc, w_tasks = _build_project_week_tasks(
                    career_title=career.title,
                    project_title=project_title,
                    offset=offset,
                    core_skill_names=core_skill_names,
                )
            else:
                w_title, w_desc, w_tasks = _build_readiness_week_tasks(
                    career_title=career.title,
                    offset=offset,
                    core_skill_names=core_skill_names,
                )

            week = RoadmapWeek(
                phase_id=phase.id,
                week_number=week_num,
                title=w_title,
                description=w_desc,
            )
            db.add(week)
            db.flush()

            for idx, (task_title, task_skill) in enumerate(w_tasks, start=1):
                db.add(
                    RoadmapTask(
                        week_id=week.id,
                        title=task_title,
                        skill_name=task_skill,
                        order_index=idx,
                        is_completed=False,
                        completed_at=None,
                    )
                )

    db.commit()

    logger.info(
        "Generated personalized roadmap",
        extra={
            "user_id": user.id,
            "roadmap_id": roadmap.id,
            "career_slug": career.slug,
            "total_weeks": total_weeks,
        },
    )

    loaded = _load_active_roadmap_model(db, user.id)
    assert loaded is not None
    return RoadmapGenerateResponse(
        message=f"Generated your {total_weeks}-week {career.title} roadmap.",
        roadmap=_serialize_roadmap(loaded),
    )


def toggle_roadmap_task(
    db: Session,
    user: User,
    task_id: int,
    is_completed: bool,
) -> RoadmapTaskToggleResponse:
    """Toggle completion status of a task belonging to the authenticated user's active roadmap."""
    task = db.scalar(
        select(RoadmapTask)
        .join(RoadmapWeek, RoadmapTask.week_id == RoadmapWeek.id)
        .join(RoadmapPhase, RoadmapWeek.phase_id == RoadmapPhase.id)
        .join(Roadmap, RoadmapPhase.roadmap_id == Roadmap.id)
        .where(
            RoadmapTask.id == task_id,
            Roadmap.user_id == user.id,
            Roadmap.is_active.is_(True),
        )
    )
    if task is None:
        raise NotFoundError(
            message="Roadmap task not found.",
            code="ROADMAP_TASK_NOT_FOUND",
        )

    task.is_completed = is_completed
    task.completed_at = datetime.now(timezone.utc) if is_completed else None
    db.commit()
    db.refresh(task)

    loaded = _load_active_roadmap_model(db, user.id)
    assert loaded is not None
    serialized = _serialize_roadmap(loaded)

    week_progress = 0
    phase_progress = 0
    for phase in serialized.phases:
        for week in phase.weeks:
            if any(t.id == task.id for t in week.tasks):
                week_progress = week.progress_percentage
                phase_progress = phase.progress_percentage
                break

    action_text = "completed" if is_completed else "marked as incomplete"
    return RoadmapTaskToggleResponse(
        message=f"Task {action_text}.",
        task=RoadmapTaskResponse(
            id=task.id,
            title=task.title,
            skill_name=task.skill_name,
            order_index=task.order_index,
            is_completed=task.is_completed,
            completed_at=task.completed_at,
        ),
        week_progress_percentage=week_progress,
        phase_progress_percentage=phase_progress,
        overall_progress_percentage=serialized.overall_progress_percentage,
        current_week=serialized.current_week,
    )