"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { useAuth } from "@/context/AuthContext";
import { ApiError, api } from "@/lib/api";

type PhaseStatus = "Completed" | "Current" | "Upcoming";
type WeekStatus = "Completed" | "In Progress" | "Upcoming";

interface RoadmapTaskResponse {
    id: number;
    title: string;
    skill_name: string | null;
    order_index: number;
    is_completed: boolean;
    completed_at: string | null;
}

interface RoadmapWeekResponse {
    id: number;
    week_number: number;
    week_label: string;
    title: string;
    description: string;
    status: WeekStatus;
    progress_percentage: number;
    completed_tasks_count: number;
    total_tasks_count: number;
    tasks: RoadmapTaskResponse[];
}

interface RoadmapPhaseResponse {
    id: number;
    phase_number: number;
    number: string;
    slug: string;
    title: string;
    weeks_label: string;
    start_week: number;
    end_week: number;
    description: string;
    status: PhaseStatus;
    progress_percentage: number;
    completed_tasks_count: number;
    total_tasks_count: number;
    skills: string[];
    milestones: string[];
    weeks: RoadmapWeekResponse[];
}

interface RoadmapProjectMilestone {
    title: string;
    description: string;
    start_week: number;
    start_label: string;
    duration_weeks: number;
    duration_label: string;
    outcome: string;
}

interface RoadmapResponse {
    id: number;
    career_role_id: number | null;
    career_slug: string;
    career_title: string;
    title: string;
    description: string;
    total_weeks: number;
    total_phases: number;
    current_week: number;
    current_phase_number: number;
    overall_progress_percentage: number;
    completed_tasks_count: number;
    total_tasks_count: number;
    daily_learning_minutes: number;
    is_active: boolean;
    project: RoadmapProjectMilestone;
    phases: RoadmapPhaseResponse[];
    created_at: string;
    updated_at: string;
}

interface RoadmapGenerateResponse {
    message: string;
    roadmap: RoadmapResponse;
}

const navigationItems = [
    { label: "Dashboard", href: "/dashboard", icon: "⌂" },
    { label: "Career Path", href: "/career", icon: "◎" },
    { label: "Skill Gap", href: "/skill-gap", icon: "◇" },
    { label: "Roadmap", href: "/roadmap", icon: "→" },
    { label: "Career Twin", href: "/career-twin", icon: "◉" },
    { label: "Daily Missions", href: "/missions", icon: "✓" },
    { label: "Progress", href: "/progress", icon: "↗" },
    { label: "Profile", href: "/profile", icon: "○" },
];

function ProgressBar({
    value,
    max = 100,
}: {
    value: number;
    max?: number;
}) {
    const percentage = Math.min((value / max) * 100, 100);

    return (
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
                className="h-full rounded-full bg-primary transition-all duration-300"
                style={{ width: `${percentage}%` }}
            />
        </div>
    );
}

function StatusBadge({ status }: { status: PhaseStatus | WeekStatus | string }) {
    const styles: Record<string, string> = {
        Completed: "bg-success-light text-success",
        Current: "bg-primary-light text-primary",
        Upcoming: "bg-slate-100 text-text-muted",
        "In Progress": "bg-primary-light text-primary",
    };

    return (
        <span
            className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${styles[status] ?? "bg-slate-100 text-text-muted"
                }`}
        >
            {status}
        </span>
    );
}

function Sidebar({
    isOpen,
    onClose,
}: {
    isOpen: boolean;
    onClose: () => void;
}) {
    return (
        <>
            {isOpen && (
                <button
                    type="button"
                    aria-label="Close sidebar"
                    onClick={onClose}
                    className="fixed inset-0 z-40 bg-slate-900/30 lg:hidden"
                />
            )}

            <aside
                className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-border bg-white transition-transform duration-200 ${isOpen ? "translate-x-0" : "-translate-x-full"
                    } lg:translate-x-0`}
            >
                <div className="flex h-16 shrink-0 items-center border-b border-border px-5">
                    <Link
                        href="/"
                        onClick={onClose}
                        className="flex items-center gap-2"
                    >
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white shadow-sm">
                            <span className="text-lg font-bold">C</span>
                        </div>

                        <span className="text-lg font-bold tracking-tight text-text-primary">
                            CareerOrbit
                            <span className="text-primary"> AI</span>
                        </span>
                    </Link>
                </div>

                <div className="flex-1 overflow-y-auto px-3 py-5">
                    <p className="px-3 pb-3 text-xs font-semibold uppercase tracking-wider text-text-muted">
                        Workspace
                    </p>

                    <nav className="space-y-1" aria-label="Roadmap navigation">
                        {navigationItems.map((item) => {
                            const isActive = item.href === "/roadmap";

                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={onClose}
                                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${isActive
                                        ? "bg-primary-light text-primary"
                                        : "text-text-secondary hover:bg-slate-50 hover:text-text-primary"
                                        }`}
                                >
                                    <span
                                        className={`flex h-8 w-8 items-center justify-center rounded-lg text-base ${isActive
                                            ? "bg-white text-primary shadow-sm"
                                            : "bg-slate-50 text-text-muted"
                                            }`}
                                        aria-hidden="true"
                                    >
                                        {item.icon}
                                    </span>

                                    <span>{item.label}</span>
                                </Link>
                            );
                        })}
                    </nav>
                </div>

                <div className="shrink-0 border-t border-border p-4">
                    <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-xs font-semibold text-text-primary">
                            CareerOrbit AI
                        </p>

                        <p className="mt-1 text-xs leading-5 text-text-muted">
                            Your career journey, clearly mapped.
                        </p>
                    </div>
                </div>
            </aside>
        </>
    );
}

function MobileHeader({
    onMenuClick,
}: {
    onMenuClick: () => void;
}) {
    return (
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-white/95 px-4 backdrop-blur-md lg:hidden">
            <button
                type="button"
                onClick={onMenuClick}
                aria-label="Open navigation"
                className="flex h-10 w-10 items-center justify-center rounded-lg text-text-secondary hover:bg-slate-100"
            >
                <span className="sr-only">Open navigation</span>

                <span className="flex flex-col gap-1.5">
                    <span className="block h-0.5 w-5 bg-current" />
                    <span className="block h-0.5 w-5 bg-current" />
                    <span className="block h-0.5 w-5 bg-current" />
                </span>
            </button>

            <Link href="/" className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white">
                    <span className="font-bold">C</span>
                </div>

                <span className="text-base font-bold text-text-primary">
                    CareerOrbit<span className="text-primary"> AI</span>
                </span>
            </Link>

            <Link
                href="/profile"
                aria-label="Open profile"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-light text-sm font-bold text-primary"
            >
                P
            </Link>
        </header>
    );
}

function RoadmapSummary({
    roadmap,
    generating,
    onRegenerate,
}: {
    roadmap: RoadmapResponse;
    generating: boolean;
    onRegenerate: () => void;
}) {
    return (
        <section className="rounded-2xl border border-primary/20 bg-primary-light/50 p-5 sm:p-6">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-xl text-primary shadow-sm">
                        →
                    </div>

                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                            Active Roadmap
                        </p>

                        <h2 className="mt-1 text-lg font-bold text-text-primary">
                            {roadmap.title}
                        </h2>

                        <p className="mt-1 text-sm leading-6 text-text-secondary">
                            {roadmap.description}
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:w-auto">
                    <div className="rounded-xl bg-white p-3 text-center shadow-sm">
                        <p className="text-lg font-bold text-text-primary">
                            {roadmap.overall_progress_percentage}%
                        </p>
                        <p className="mt-1 text-[10px] text-text-muted">
                            Complete
                        </p>
                    </div>

                    <div className="rounded-xl bg-white p-3 text-center shadow-sm">
                        <p className="text-lg font-bold text-text-primary">
                            {roadmap.current_week}
                        </p>
                        <p className="mt-1 text-[10px] text-text-muted">Week</p>
                    </div>

                    <div className="rounded-xl bg-white p-3 text-center shadow-sm">
                        <p className="text-lg font-bold text-text-primary">
                            {roadmap.total_weeks}
                        </p>
                        <p className="mt-1 text-[10px] text-text-muted">Weeks</p>
                    </div>

                    <div className="rounded-xl bg-white p-3 text-center shadow-sm">
                        <p className="text-lg font-bold text-text-primary">
                            {roadmap.completed_tasks_count}/{roadmap.total_tasks_count}
                        </p>
                        <p className="mt-1 text-[10px] text-text-muted">Tasks</p>
                    </div>
                </div>
            </div>

            <div className="mt-6 border-t border-primary/10 pt-5">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-text-secondary">
                        Overall roadmap progress ({roadmap.daily_learning_minutes} min/day pace)
                    </span>

                    <div className="flex items-center gap-3">
                        <span className="font-bold text-primary">
                            {roadmap.overall_progress_percentage}%
                        </span>

                        <button
                            type="button"
                            disabled={generating}
                            onClick={onRegenerate}
                            className="rounded-lg border border-primary/30 bg-white px-2.5 py-1 text-[11px] font-semibold text-primary transition-colors hover:bg-primary-light disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {generating ? "Regenerating..." : "Regenerate Plan"}
                        </button>
                    </div>
                </div>

                <ProgressBar value={roadmap.overall_progress_percentage} />
            </div>
        </section>
    );
}

function PhaseCard({
    phase,
    selected,
    onSelect,
}: {
    phase: RoadmapPhaseResponse;
    selected: boolean;
    onSelect: () => void;
}) {
    return (
        <button
            type="button"
            onClick={onSelect}
            className={`w-full rounded-2xl border bg-white p-5 text-left shadow-sm transition-all sm:p-6 ${selected
                ? "border-primary ring-2 ring-primary/10"
                : "border-border hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md"
                }`}
        >
            <div className="flex items-start gap-4">
                <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${phase.status === "Completed"
                        ? "bg-success text-white"
                        : phase.status === "Current"
                            ? "bg-primary text-white"
                            : "bg-slate-100 text-text-muted"
                        }`}
                >
                    {phase.status === "Completed" ? "✓" : phase.number}
                </div>

                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-text-primary">
                            {phase.title}
                        </h3>

                        <StatusBadge status={phase.status} />
                    </div>

                    <p className="mt-1 text-xs font-medium text-text-muted">
                        {phase.weeks_label}
                    </p>
                </div>
            </div>

            <p className="mt-4 text-sm leading-6 text-text-secondary">
                {phase.description}
            </p>

            <div className="mt-5">
                <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="text-text-muted">
                        Phase progress ({phase.completed_tasks_count}/{phase.total_tasks_count})
                    </span>

                    <span className="font-semibold text-text-primary">
                        {phase.progress_percentage}%
                    </span>
                </div>

                <ProgressBar value={phase.progress_percentage} />
            </div>

            <div className="mt-5">
                <p className="text-xs font-semibold text-text-primary">
                    Core skills
                </p>

                <div className="mt-2 flex flex-wrap gap-2">
                    {phase.skills.map((skill) => (
                        <span
                            key={skill}
                            className="rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium text-text-secondary"
                        >
                            {skill}
                        </span>
                    ))}
                </div>
            </div>
        </button>
    );
}

function PhaseDetails({ phase }: { phase: RoadmapPhaseResponse }) {
    return (
        <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <span className="rounded-full bg-primary-light px-3 py-1 text-xs font-semibold text-primary">
                        PHASE {phase.number}
                    </span>

                    <h2 className="mt-3 text-xl font-bold text-text-primary sm:text-2xl">
                        {phase.title}
                    </h2>

                    <p className="mt-1 text-sm font-medium text-text-muted">
                        {phase.weeks_label}
                    </p>
                </div>

                <StatusBadge status={phase.status} />
            </div>

            <p className="mt-5 max-w-3xl text-sm leading-6 text-text-secondary">
                {phase.description}
            </p>

            <div className="mt-6 grid gap-6 md:grid-cols-2">
                <div>
                    <h3 className="text-sm font-bold text-text-primary">
                        Phase milestones
                    </h3>

                    <div className="mt-4 space-y-3">
                        {phase.milestones.map((milestone, index) => (
                            <div key={milestone} className="flex items-start gap-3">
                                <span
                                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${phase.status === "Completed"
                                        ? "bg-success-light text-success"
                                        : "bg-primary-light text-primary"
                                        }`}
                                >
                                    {phase.status === "Completed" ? "✓" : index + 1}
                                </span>

                                <p className="pt-1 text-sm leading-5 text-text-secondary">
                                    {milestone}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>

                <div>
                    <h3 className="text-sm font-bold text-text-primary">
                        Skills in this phase
                    </h3>

                    <div className="mt-4 space-y-3">
                        {phase.skills.map((skill) => (
                            <div
                                key={skill}
                                className="flex items-center justify-between rounded-xl border border-border px-4 py-3"
                            >
                                <span className="text-sm font-medium text-text-primary">
                                    {skill}
                                </span>

                                <span className="text-xs text-text-muted">
                                    {phase.status === "Completed"
                                        ? "Completed"
                                        : phase.status === "Current"
                                            ? "Focus"
                                            : "Upcoming"}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
}

function WeeklyPlan({
    phase,
    togglingTaskId,
    onToggleTask,
}: {
    phase: RoadmapPhaseResponse;
    togglingTaskId: number | null;
    onToggleTask: (task: RoadmapTaskResponse) => void;
}) {
    const [expandedWeekId, setExpandedWeekId] = useState<number | null>(
        phase.weeks[0]?.id ?? null,
    );

    useEffect(() => {
        const activeWeek =
            phase.weeks.find((w) => w.status === "In Progress") ??
            phase.weeks[0];
        setExpandedWeekId(activeWeek?.id ?? null);
    }, [phase.id, phase.weeks]);

    return (
        <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
            <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                    Weekly Plan — {phase.title}
                </p>

                <h2 className="mt-2 text-xl font-bold text-text-primary">
                    Phase {phase.number} weekly breakdown
                </h2>

                <p className="mt-1 text-sm leading-6 text-text-secondary">
                    Click any task to mark it complete and update your live roadmap
                    progress.
                </p>
            </div>

            <div className="mt-6 space-y-3">
                {phase.weeks.map((week) => {
                    const expanded = expandedWeekId === week.id;

                    return (
                        <div
                            key={week.id}
                            className={`overflow-hidden rounded-xl border transition-colors ${expanded
                                ? "border-primary/30 bg-primary-light/20"
                                : "border-border bg-white"
                                }`}
                        >
                            <button
                                type="button"
                                onClick={() =>
                                    setExpandedWeekId(expanded ? null : week.id)
                                }
                                className="flex w-full items-center gap-3 p-4 text-left"
                                aria-expanded={expanded}
                            >
                                <span
                                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${expanded
                                        ? "bg-primary text-white"
                                        : "bg-slate-100 text-text-muted"
                                        }`}
                                >
                                    {week.week_number}
                                </span>

                                <span className="min-w-0 flex-1">
                                    <span className="block text-sm font-semibold text-text-primary">
                                        {week.week_label}: {week.title}
                                    </span>

                                    <span className="mt-1 block text-xs text-text-muted">
                                        {week.completed_tasks_count}/{week.total_tasks_count} tasks •{" "}
                                        {week.progress_percentage}% complete
                                    </span>
                                </span>

                                <StatusBadge status={week.status} />

                                <span className="ml-1 text-sm text-text-muted">
                                    {expanded ? "−" : "+"}
                                </span>
                            </button>

                            {expanded && (
                                <div className="border-t border-primary/10 px-4 pb-4 pt-4">
                                    <p className="text-sm leading-6 text-text-secondary">
                                        {week.description}
                                    </p>

                                    <div className="mt-4">
                                        <div className="mb-2 flex items-center justify-between text-xs">
                                            <span className="text-text-muted">
                                                Week progress
                                            </span>

                                            <span className="font-semibold text-primary">
                                                {week.progress_percentage}%
                                            </span>
                                        </div>

                                        <ProgressBar value={week.progress_percentage} />
                                    </div>

                                    <div className="mt-5 space-y-2">
                                        {week.tasks.map((task) => {
                                            const busy = togglingTaskId === task.id;
                                            return (
                                                <button
                                                    key={task.id}
                                                    type="button"
                                                    disabled={busy}
                                                    onClick={() => onToggleTask(task)}
                                                    className={`flex w-full items-start gap-3 rounded-lg border p-3 text-left transition-all disabled:opacity-60 ${task.is_completed
                                                        ? "border-success/20 bg-success-light/40"
                                                        : "border-border bg-white hover:border-primary/30"
                                                        }`}
                                                >
                                                    <span
                                                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${task.is_completed
                                                            ? "bg-success text-white"
                                                            : "bg-slate-100 text-text-muted"
                                                            }`}
                                                    >
                                                        {task.is_completed
                                                            ? "✓"
                                                            : task.order_index}
                                                    </span>

                                                    <span className="min-w-0 flex-1">
                                                        <span
                                                            className={`block text-xs font-medium leading-5 ${task.is_completed
                                                                ? "text-success line-through"
                                                                : "text-text-primary"
                                                                }`}
                                                        >
                                                            {task.title}
                                                        </span>

                                                        {task.skill_name && (
                                                            <span className="mt-0.5 block text-[10px] text-text-muted">
                                                                {task.skill_name}
                                                            </span>
                                                        )}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </section>
    );
}

function ProjectMilestone({ project }: { project: RoadmapProjectMilestone }) {
    return (
        <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-ai-light text-lg text-ai">
                    ✦
                </div>

                <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                        Capstone Project
                    </p>

                    <h2 className="mt-2 text-xl font-bold text-text-primary">
                        {project.title}
                    </h2>

                    <p className="mt-2 text-sm leading-6 text-text-secondary">
                        {project.description}
                    </p>
                </div>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[11px] font-medium text-text-muted">
                        Starts
                    </p>

                    <p className="mt-1 text-sm font-bold text-text-primary">
                        {project.start_label}
                    </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[11px] font-medium text-text-muted">
                        Duration
                    </p>

                    <p className="mt-1 text-sm font-bold text-text-primary">
                        {project.duration_label}
                    </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-[11px] font-medium text-text-muted">
                        Outcome
                    </p>

                    <p className="mt-1 text-sm font-bold text-text-primary">
                        {project.outcome}
                    </p>
                </div>
            </div>
        </section>
    );
}

export default function RoadmapPage() {
    const router = useRouter();
    const { isAuthenticated, isLoading: authLoading } = useAuth();

    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);
    const [togglingTaskId, setTogglingTaskId] = useState<number | null>(null);
    const [roadmap, setRoadmap] = useState<RoadmapResponse | null>(null);
    const [selectedPhaseNumber, setSelectedPhaseNumber] = useState<number>(1);
    const [feedback, setFeedback] = useState<{
        type: "success" | "error";
        text: string;
    } | null>(null);

    const fetchRoadmap = useCallback(async () => {
        const res = await api.get<RoadmapResponse>("/api/v1/roadmap");
        setRoadmap(res);
        setSelectedPhaseNumber((prev) =>
            res.phases.some((p) => p.phase_number === prev)
                ? prev
                : res.current_phase_number,
        );
    }, []);

    useEffect(() => {
        if (!authLoading && !isAuthenticated) {
            router.replace("/login");
        }
    }, [authLoading, isAuthenticated, router]);

    useEffect(() => {
        if (authLoading || !isAuthenticated) {
            return;
        }

        let cancelled = false;

        async function init() {
            try {
                await fetchRoadmap();
            } catch (err) {
                if (cancelled) {
                    return;
                }
                if (err instanceof ApiError) {
                    if (err.status === 401) {
                        router.replace("/login");
                        return;
                    }
                    if (err.status === 404 && err.code === "PROFILE_NOT_FOUND") {
                        router.replace("/onboarding");
                        return;
                    }
                    if (err.status === 404 && err.code === "ROADMAP_NOT_FOUND") {
                        setRoadmap(null);
                        return;
                    }
                    setFeedback({ type: "error", text: err.message });
                } else {
                    setFeedback({
                        type: "error",
                        text: "Unable to load your roadmap.",
                    });
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        void init();

        return () => {
            cancelled = true;
        };
    }, [authLoading, isAuthenticated, fetchRoadmap, router]);

    const handleGenerateRoadmap = async () => {
        setFeedback(null);
        setGenerating(true);
        try {
            const res = await api.post<RoadmapGenerateResponse>(
                "/api/v1/roadmap/generate",
                {},
            );
            setRoadmap(res.roadmap);
            setSelectedPhaseNumber(res.roadmap.current_phase_number);
            setFeedback({
                type: "success",
                text: res.message || "Your personalized roadmap is ready.",
            });
        } catch (err) {
            setFeedback({
                type: "error",
                text:
                    err instanceof ApiError
                        ? err.message
                        : "Could not generate roadmap.",
            });
        } finally {
            setGenerating(false);
        }
    };

    const handleToggleTask = async (task: RoadmapTaskResponse) => {
        setFeedback(null);
        setTogglingTaskId(task.id);
        try {
            await api.patch(`/api/v1/roadmap/tasks/${task.id}`, {
                is_completed: !task.is_completed,
            });
            await fetchRoadmap();
        } catch (err) {
            setFeedback({
                type: "error",
                text:
                    err instanceof ApiError
                        ? err.message
                        : "Could not update task status.",
            });
        } finally {
            setTogglingTaskId(null);
        }
    };

    if (authLoading || loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-background px-4">
                <p className="text-sm font-medium text-text-secondary">
                    Loading your career roadmap...
                </p>
            </div>
        );
    }

    const selectedPhase =
        roadmap?.phases.find((p) => p.phase_number === selectedPhaseNumber) ??
        roadmap?.phases[0];

    return (
        <div className="min-h-screen bg-background">
            <Sidebar
                isOpen={isSidebarOpen}
                onClose={() => setIsSidebarOpen(false)}
            />

            <div className="min-h-screen lg:pl-64">
                <MobileHeader onMenuClick={() => setIsSidebarOpen(true)} />

                <main className="min-h-screen">
                    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
                        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                            <div>
                                <p className="text-sm font-medium text-primary">
                                    AI Roadmap Generator
                                </p>

                                <h1 className="mt-1 text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
                                    Your career roadmap, step by step.
                                </h1>

                                <p className="mt-2 max-w-2xl text-sm leading-6 text-text-secondary sm:text-base">
                                    A structured learning journey tailored to your target
                                    career, skill gaps, and daily study pace.
                                </p>
                            </div>

                            <span className="w-fit rounded-full bg-ai-light px-3 py-1.5 text-xs font-semibold text-ai">
                                PERSONALIZED ROADMAP
                            </span>
                        </div>

                        {feedback && (
                            <div
                                role="status"
                                className={`mt-6 rounded-xl border px-4 py-3 text-sm font-medium ${feedback.type === "success"
                                    ? "border-success/20 bg-success-light text-success"
                                    : "border-danger/20 bg-danger-light text-danger"
                                    }`}
                            >
                                {feedback.text}
                            </div>
                        )}

                        {!roadmap ? (
                            <section className="mt-8 rounded-2xl border border-primary/20 bg-white p-8 text-center shadow-sm sm:p-12">
                                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-light text-2xl text-primary">
                                    →
                                </div>

                                <h2 className="mt-4 text-2xl font-bold text-text-primary">
                                    Generate your personalized roadmap
                                </h2>

                                <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-text-secondary">
                                    We&apos;ll organize your target career&apos;s priority skill
                                    gaps, weekly tasks, and capstone project into an actionable
                                    plan matched to your daily study time.
                                </p>

                                <button
                                    type="button"
                                    disabled={generating}
                                    onClick={() => void handleGenerateRoadmap()}
                                    className="mt-6 inline-flex items-center justify-center rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-primary-dark hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {generating
                                        ? "Generating your roadmap..."
                                        : "Generate My Roadmap →"}
                                </button>
                            </section>
                        ) : (
                            <div className="mt-8 space-y-6">
                                <RoadmapSummary
                                    roadmap={roadmap}
                                    generating={generating}
                                    onRegenerate={() => void handleGenerateRoadmap()}
                                />

                                <section>
                                    <div className="mb-4">
                                        <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                                            Roadmap Phases
                                        </p>

                                        <div className="mt-1 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                                            <h2 className="text-xl font-bold text-text-primary">
                                                Your {roadmap.total_weeks}-week career journey
                                            </h2>

                                            <p className="text-xs text-text-muted">
                                                Select a phase to inspect its weekly tasks.
                                            </p>
                                        </div>
                                    </div>

                                    <div className="grid gap-4 md:grid-cols-2">
                                        {roadmap.phases.map((phase) => (
                                            <PhaseCard
                                                key={phase.id}
                                                phase={phase}
                                                selected={
                                                    phase.phase_number ===
                                                    selectedPhase?.phase_number
                                                }
                                                onSelect={() =>
                                                    setSelectedPhaseNumber(phase.phase_number)
                                                }
                                            />
                                        ))}
                                    </div>
                                </section>

                                {selectedPhase && (
                                    <>
                                        <PhaseDetails phase={selectedPhase} />

                                        <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
                                            <WeeklyPlan
                                                phase={selectedPhase}
                                                togglingTaskId={togglingTaskId}
                                                onToggleTask={(task) =>
                                                    void handleToggleTask(task)
                                                }
                                            />
                                            <ProjectMilestone project={roadmap.project} />
                                        </div>
                                    </>
                                )}

                                <section className="rounded-2xl border border-primary/20 bg-primary-light p-5 sm:p-6">
                                    <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                                        <div>
                                            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                                                Keep moving
                                            </p>

                                            <h2 className="mt-2 text-xl font-bold text-text-primary">
                                                Your next step is already mapped.
                                            </h2>

                                            <p className="mt-1 max-w-2xl text-sm leading-6 text-text-secondary">
                                                Complete today&apos;s daily missions to stay synced
                                                with your roadmap and grow your Orbit Score.
                                            </p>
                                        </div>

                                        <Link
                                            href="/missions"
                                            className="inline-flex shrink-0 items-center justify-center rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-primary-dark hover:shadow-md"
                                        >
                                            View Daily Missions
                                            <span className="ml-2">→</span>
                                        </Link>
                                    </div>
                                </section>
                            </div>
                        )}
                    </div>
                </main>
            </div>
        </div>
    );
}