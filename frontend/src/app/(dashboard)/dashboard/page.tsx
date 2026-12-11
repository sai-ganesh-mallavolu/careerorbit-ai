"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { useAuth } from "@/context/AuthContext";
import { ApiError, api } from "@/lib/api";

type SkillPriority = "High" | "Medium" | "Low";
type SkillGapStatus = "met" | "partial" | "missing";
type MissionCategory = "Learn" | "Practice" | "Build" | "Review";
type MilestoneStatus = "Completed" | "Current" | "Upcoming";

interface DashboardUserSummary {
    full_name: string;
    first_name: string;
    avatar_initial: string;
    today_date: string;
}

interface DashboardOrbitMetric {
    label: string;
    value: number;
}

interface DashboardOrbitScoreCard {
    orbit_score: number;
    points_gained: number;
    status_label: string;
    status_tip: string;
    metrics: DashboardOrbitMetric[];
}

interface DashboardCareerGoalCard {
    career_slug: string;
    career_title: string;
    career_category: string | null;
    has_active_roadmap: boolean;
    roadmap_progress_percentage: number;
    current_week: number | null;
    total_weeks: number;
    weeks_remaining: number;
    current_phase_title: string | null;
}

interface DashboardSkillGapItem {
    skill_id: number;
    name: string;
    current_proficiency: number;
    required_proficiency: number;
    readiness_percentage: number;
    priority: SkillPriority;
    status: SkillGapStatus;
}

interface DashboardSkillGapOverview {
    overall_readiness_percentage: number;
    open_gaps_count: number;
    skills: DashboardSkillGapItem[];
}

interface DailyMissionItem {
    id: number;
    roadmap_task_id: number | null;
    mission_date: string;
    title: string;
    description: string;
    category: MissionCategory;
    skill_name: string;
    priority: SkillPriority;
    duration_minutes: number;
    duration_label: string;
    order_index: number;
    is_completed: boolean;
    completed_at: string | null;
}

interface DailyMissionsSummary {
    mission_date: string;
    completed_count: number;
    total_count: number;
    remaining_count: number;
    completion_percentage: number;
    completed_minutes: number;
    total_minutes: number;
}

interface DashboardMissionsCard {
    current_streak_days: number;
    summary: DailyMissionsSummary;
    missions: DailyMissionItem[];
}

interface JourneyMilestoneItem {
    number: string;
    title: string;
    description: string;
    status: MilestoneStatus;
}

interface DashboardResponse {
    user: DashboardUserSummary;
    orbit_score: DashboardOrbitScoreCard;
    career_goal: DashboardCareerGoalCard;
    skill_gap_overview: DashboardSkillGapOverview;
    missions_card: DashboardMissionsCard;
    journey_steps: JourneyMilestoneItem[];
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

function formatDisplayDate(isoDate: string): string {
    const parsed = new Date(`${isoDate}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) {
        return isoDate;
    }
    return parsed.toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
    });
}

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

function OrbitRing({ score }: { score: number }) {
    const radius = 46;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (score / 100) * circumference;

    return (
        <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
            <svg
                viewBox="0 0 112 112"
                className="h-full w-full -rotate-90"
                aria-hidden="true"
            >
                <circle
                    cx="56"
                    cy="56"
                    r={radius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="10"
                    className="text-primary-light"
                />
                <circle
                    cx="56"
                    cy="56"
                    r={radius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                    className="text-primary transition-all duration-500"
                />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <p className="text-3xl font-bold text-text-primary">{score}</p>
                <p className="text-[10px] font-medium uppercase tracking-wide text-text-muted">
                    out of 100
                </p>
            </div>
        </div>
    );
}

function Sidebar({
    isOpen,
    onClose,
    isAdmin,
}: {
    isOpen: boolean;
    onClose: () => void;
    isAdmin: boolean;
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

                    <nav className="space-y-1" aria-label="Dashboard navigation">
                        {navigationItems.map((item) => {
                            const isActive = item.href === "/dashboard";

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

                        {isAdmin && (
                            <div className="pt-3">
                                <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                                    Administration
                                </p>
                                <Link
                                    href="/admin"
                                    onClick={onClose}
                                    className="flex items-center justify-between rounded-xl border border-indigo-200/80 bg-indigo-50/70 px-3 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-indigo-100/80"
                                >
                                    <span className="flex items-center gap-3">
                                        <span
                                            className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-base text-primary shadow-sm"
                                            aria-hidden="true"
                                        >
                                            ✦
                                        </span>
                                        <span>Admin Console</span>
                                    </span>
                                    <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                                        Admin
                                    </span>
                                </Link>
                            </div>
                        )}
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
    avatarInitial,
    onMenuClick,
}: {
    avatarInitial: string;
    onMenuClick: () => void;
}) {
    return (
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-white/95 px-4 backdrop-blur-md lg:hidden">
            <button
                type="button"
                onClick={onMenuClick}
                aria-label="Open dashboard navigation"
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
                {avatarInitial}
            </Link>
        </header>
    );
}

function DashboardHeader({
    user,
    isAdmin,
}: {
    user: DashboardUserSummary;
    isAdmin: boolean;
}) {
    return (
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
                <p className="text-sm font-medium text-primary">
                    {formatDisplayDate(user.today_date)}
                </p>

                <h1 className="mt-1 text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
                    Welcome back, {user.first_name} 👋
                </h1>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-text-secondary sm:text-base">
                    Keep moving forward. Your next career milestone is within reach.
                </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
                {isAdmin && (
                    <Link
                        href="/admin"
                        className="inline-flex w-fit items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-indigo-100"
                    >
                        Admin Panel
                    </Link>
                )}

                <Link
                    href="/roadmap"
                    className="inline-flex w-fit items-center justify-center rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-primary-dark hover:shadow-md"
                >
                    View My Roadmap
                    <span className="ml-2">→</span>
                </Link>
            </div>
        </div>
    );
}

function OrbitScoreCard({ card }: { card: DashboardOrbitScoreCard }) {
    return (
        <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-text-primary">
                            Orbit Score
                        </span>

                        {card.points_gained > 0 ? (
                            <span className="rounded-full bg-success-light px-2.5 py-1 text-[11px] font-semibold text-success">
                                +{card.points_gained} pts
                            </span>
                        ) : (
                            <span className="rounded-full bg-ai-light px-2.5 py-1 text-[11px] font-semibold text-ai">
                                LIVE
                            </span>
                        )}
                    </div>

                    <p className="mt-2 max-w-md text-sm leading-6 text-text-secondary">
                        Your live career-readiness indicator calculated from your
                        skills, roadmap progress, daily consistency, and profile.
                    </p>
                </div>

                <div className="flex items-center gap-5">
                    <OrbitRing score={card.orbit_score} />

                    <div className="hidden sm:block">
                        <p className="text-sm font-semibold text-text-primary">
                            {card.status_label}
                        </p>
                        <p className="mt-1 max-w-[180px] text-xs leading-5 text-text-muted">
                            {card.status_tip}
                        </p>
                    </div>
                </div>
            </div>

            <div className="mt-6 grid gap-4 border-t border-border pt-5 sm:grid-cols-2 lg:grid-cols-4">
                {card.metrics.map((metric) => (
                    <div key={metric.label}>
                        <div className="mb-2 flex justify-between text-xs">
                            <span className="text-text-secondary">
                                {metric.label}
                            </span>
                            <span className="font-semibold text-text-primary">
                                {metric.value}%
                            </span>
                        </div>

                        <ProgressBar value={metric.value} />
                    </div>
                ))}
            </div>
        </section>
    );
}

function CareerGoalCard({ goal }: { goal: DashboardCareerGoalCard }) {
    return (
        <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-start justify-between gap-4">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                        Current Career Goal
                    </p>

                    <h2 className="mt-2 text-xl font-bold text-text-primary">
                        {goal.career_title}
                    </h2>

                    <p className="mt-1 text-sm text-text-secondary">
                        {goal.career_category ?? "Personalized career path"}
                    </p>
                </div>

                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-light text-xl text-primary">
                    &lt;/&gt;
                </div>
            </div>

            {goal.has_active_roadmap ? (
                <div className="mt-5 rounded-xl bg-slate-50 p-4">
                    <div className="flex items-center justify-between">
                        <span className="text-sm text-text-secondary">
                            Roadmap Progress
                            {goal.current_phase_title
                                ? ` • ${goal.current_phase_title}`
                                : ""}
                        </span>

                        <span className="text-sm font-bold text-primary">
                            {goal.roadmap_progress_percentage}%
                        </span>
                    </div>

                    <div className="mt-3">
                        <ProgressBar value={goal.roadmap_progress_percentage} />
                    </div>

                    <div className="mt-3 flex items-center justify-between text-xs text-text-muted">
                        <span>
                            Week {goal.current_week ?? 1} of {goal.total_weeks}
                        </span>
                        <span>
                            {goal.weeks_remaining} week
                            {goal.weeks_remaining === 1 ? "" : "s"} remaining
                        </span>
                    </div>
                </div>
            ) : (
                <div className="mt-5 rounded-xl border border-primary/15 bg-primary-light/40 p-4">
                    <p className="text-sm font-semibold text-text-primary">
                        No active roadmap yet
                    </p>
                    <p className="mt-1 text-xs leading-5 text-text-secondary">
                        Generate your personalized weekly roadmap to unlock task
                        tracking and roadmap-synced missions.
                    </p>
                    <Link
                        href="/roadmap"
                        className="mt-3 inline-flex text-xs font-semibold text-primary hover:text-primary-dark"
                    >
                        Generate My Roadmap →
                    </Link>
                </div>
            )}

            <Link
                href="/career"
                className="mt-5 inline-flex text-sm font-semibold text-primary hover:text-primary-dark"
            >
                View career path
                <span className="ml-1">→</span>
            </Link>
        </section>
    );
}

function SkillGapOverview({
    overview,
}: {
    overview: DashboardSkillGapOverview;
}) {
    return (
        <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-start justify-between gap-4">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                        Skill Gap Overview • {overview.overall_readiness_percentage}% Ready
                    </p>

                    <h2 className="mt-2 text-xl font-bold text-text-primary">
                        {overview.open_gaps_count > 0
                            ? `${overview.open_gaps_count} skill gap${overview.open_gaps_count === 1 ? "" : "s"} to focus on`
                            : "All target skills on track"}
                    </h2>
                </div>

                <Link
                    href="/skill-gap"
                    className="hidden text-sm font-semibold text-primary hover:text-primary-dark sm:block"
                >
                    View all
                </Link>
            </div>

            <div className="mt-5 space-y-5">
                {overview.skills.map((skill) => (
                    <div key={skill.skill_id}>
                        <div className="mb-2 flex items-center justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-2">
                                <span className="truncate text-sm font-semibold text-text-primary">
                                    {skill.name}
                                </span>

                                <span
                                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${skill.priority === "High"
                                            ? "bg-danger-light text-danger"
                                            : skill.priority === "Medium"
                                                ? "bg-warning-light text-warning"
                                                : "bg-success-light text-success"
                                        }`}
                                >
                                    {skill.priority}
                                </span>
                            </div>

                            <span className="shrink-0 text-xs text-text-muted">
                                {skill.current_proficiency}/{skill.required_proficiency}
                            </span>
                        </div>

                        <ProgressBar value={skill.readiness_percentage} />
                    </div>
                ))}
            </div>

            <Link
                href="/skill-gap"
                className="mt-6 inline-flex text-sm font-semibold text-primary hover:text-primary-dark sm:hidden"
            >
                View full skill gap analysis
                <span className="ml-1">→</span>
            </Link>
        </section>
    );
}

function MissionsCard({
    card,
    togglingId,
    onToggleMission,
}: {
    card: DashboardMissionsCard;
    togglingId: number | null;
    onToggleMission: (mission: DailyMissionItem) => void;
}) {
    return (
        <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <div className="flex items-center gap-2">
                        <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                            Today&apos;s Missions
                        </p>

                        <span className="rounded-full bg-success-light px-2.5 py-1 text-[11px] font-semibold text-success">
                            {card.current_streak_days} day
                            {card.current_streak_days === 1 ? "" : "s"} streak
                        </span>
                    </div>

                    <h2 className="mt-2 text-xl font-bold text-text-primary">
                        Small actions. Consistent growth.
                    </h2>
                </div>

                <Link
                    href="/missions"
                    className="text-sm font-semibold text-primary hover:text-primary-dark"
                >
                    View missions →
                </Link>
            </div>

            <div className="mt-5 space-y-3">
                {card.missions.map((mission, index) => {
                    const busy = togglingId === mission.id;

                    return (
                        <button
                            key={mission.id}
                            type="button"
                            disabled={busy}
                            onClick={() => onToggleMission(mission)}
                            className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-all disabled:opacity-60 ${mission.is_completed
                                    ? "border-success/20 bg-success-light/50"
                                    : "border-border bg-white hover:border-primary/30 hover:bg-primary-light/30"
                                }`}
                        >
                            <span
                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border text-sm font-bold ${mission.is_completed
                                        ? "border-success bg-success text-white"
                                        : "border-border bg-slate-50 text-text-muted"
                                    }`}
                            >
                                {mission.is_completed ? "✓" : index + 1}
                            </span>

                            <span className="min-w-0 flex-1">
                                <span
                                    className={`block text-sm font-semibold ${mission.is_completed
                                            ? "text-success line-through"
                                            : "text-text-primary"
                                        }`}
                                >
                                    {mission.title}
                                </span>

                                <span className="mt-0.5 block truncate text-xs text-text-muted">
                                    {mission.description}
                                </span>
                            </span>

                            <span className="hidden shrink-0 text-xs font-medium text-text-muted sm:block">
                                {mission.duration_label}
                            </span>
                        </button>
                    );
                })}
            </div>

            <div className="mt-5 rounded-xl bg-primary-light p-4">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-sm font-semibold text-text-primary">
                            Daily completion
                        </p>

                        <p className="mt-1 text-xs text-text-secondary">
                            {card.summary.completed_count} of{" "}
                            {card.summary.total_count} missions completed (
                            {card.summary.completed_minutes}/
                            {card.summary.total_minutes} min)
                        </p>
                    </div>

                    <span className="text-lg font-bold text-primary">
                        {card.summary.completion_percentage}%
                    </span>
                </div>
            </div>
        </section>
    );
}

function CareerJourneyCard({
    steps,
}: {
    steps: JourneyMilestoneItem[];
}) {
    return (
        <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-start justify-between gap-4">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                        Career Journey
                    </p>

                    <h2 className="mt-2 text-xl font-bold text-text-primary">
                        Your path so far
                    </h2>
                </div>

                <Link
                    href="/progress"
                    className="text-sm font-semibold text-primary hover:text-primary-dark"
                >
                    Progress →
                </Link>
            </div>

            <div className="mt-6">
                {steps.map((step, index) => (
                    <div key={step.number} className="flex gap-4">
                        <div className="flex flex-col items-center">
                            <div
                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${step.status === "Completed"
                                        ? "bg-success text-white"
                                        : step.status === "Current"
                                            ? "bg-primary text-white"
                                            : "bg-slate-100 text-text-muted"
                                    }`}
                            >
                                {step.status === "Completed" ? "✓" : step.number}
                            </div>

                            {index < steps.length - 1 && (
                                <div className="my-1 h-10 w-px bg-border" />
                            )}
                        </div>

                        <div className="pb-6">
                            <div className="flex flex-wrap items-center gap-2">
                                <p className="text-sm font-semibold text-text-primary">
                                    {step.title}
                                </p>

                                <span
                                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${step.status === "Completed"
                                            ? "bg-success-light text-success"
                                            : step.status === "Current"
                                                ? "bg-primary-light text-primary"
                                                : "bg-slate-100 text-text-muted"
                                        }`}
                                >
                                    {step.status}
                                </span>
                            </div>

                            <p className="mt-1 text-xs text-text-muted">
                                {step.description}
                            </p>
                        </div>
                    </div>
                ))}
            </div>
        </section>
    );
}

function QuickActions() {
    const actions = [
        {
            title: "Explore Careers",
            description: "Discover paths that fit your profile.",
            href: "/career",
            icon: "◎",
        },
        {
            title: "Check Skill Gaps",
            description: "See what skills you should build next.",
            href: "/skill-gap",
            icon: "◇",
        },
        {
            title: "Simulate Career Twin",
            description: "Test how study pace boosts your Orbit Score.",
            href: "/career-twin",
            icon: "◉",
        },
    ];

    return (
        <section>
            <div className="mb-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                    Quick Actions
                </p>

                <h2 className="mt-1 text-lg font-bold text-text-primary">
                    Continue your journey
                </h2>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
                {actions.map((action) => (
                    <Link
                        key={action.href}
                        href={action.href}
                        className="group rounded-2xl border border-border bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md"
                    >
                        <div className="flex items-start gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-light text-lg text-primary">
                                {action.icon}
                            </div>

                            <div>
                                <p className="text-sm font-semibold text-text-primary group-hover:text-primary">
                                    {action.title}
                                </p>

                                <p className="mt-1 text-xs leading-5 text-text-muted">
                                    {action.description}
                                </p>
                            </div>
                        </div>
                    </Link>
                ))}
            </div>
        </section>
    );
}

export default function DashboardPage() {
    const router = useRouter();
    const {
        user: authUser,
        isAuthenticated,
        isLoading: authLoading,
    } = useAuth();

    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [loading, setLoading] = useState(true);
    const [togglingId, setTogglingId] = useState<number | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [data, setData] = useState<DashboardResponse | null>(null);

    const loadDashboard = useCallback(async () => {
        const res = await api.get<DashboardResponse>("/api/v1/dashboard");
        setData(res);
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
                await loadDashboard();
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
                    setError(err.message);
                } else {
                    setError("Unable to load your CareerOrbit dashboard.");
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
    }, [authLoading, isAuthenticated, loadDashboard, router]);

    const handleToggleMission = async (mission: DailyMissionItem) => {
        setError(null);
        setTogglingId(mission.id);
        try {
            await api.patch(`/api/v1/missions/${mission.id}`, {
                is_completed: !mission.is_completed,
            });
            await loadDashboard();
        } catch (err) {
            setError(
                err instanceof ApiError
                    ? err.message
                    : "Could not update mission status.",
            );
        } finally {
            setTogglingId(null);
        }
    };

    if (authLoading || loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-background px-4">
                <p className="text-sm font-medium text-text-secondary">
                    Loading your CareerOrbit command center...
                </p>
            </div>
        );
    }

    const isAdmin = Boolean(authUser?.is_admin);

    return (
        <div className="min-h-screen bg-background">
            <Sidebar
                isOpen={isSidebarOpen}
                onClose={() => setIsSidebarOpen(false)}
                isAdmin={isAdmin}
            />

            <div className="min-h-screen lg:pl-64">
                <MobileHeader
                    avatarInitial={data?.user.avatar_initial ?? "P"}
                    onMenuClick={() => setIsSidebarOpen(true)}
                />

                <main className="min-h-screen">
                    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
                        {error && (
                            <div
                                role="alert"
                                className="mb-6 rounded-xl border border-danger/20 bg-danger-light px-4 py-3 text-sm font-medium text-danger"
                            >
                                {error}
                            </div>
                        )}

                        {data && (
                            <>
                                <DashboardHeader
                                    user={data.user}
                                    isAdmin={isAdmin}
                                />

                                <div className="mt-8 space-y-6">
                                    <OrbitScoreCard card={data.orbit_score} />

                                    <div className="grid gap-6 lg:grid-cols-2">
                                        <CareerGoalCard goal={data.career_goal} />
                                        <SkillGapOverview
                                            overview={data.skill_gap_overview}
                                        />
                                    </div>

                                    <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
                                        <MissionsCard
                                            card={data.missions_card}
                                            togglingId={togglingId}
                                            onToggleMission={(m) =>
                                                void handleToggleMission(m)
                                            }
                                        />
                                        <CareerJourneyCard
                                            steps={data.journey_steps}
                                        />
                                    </div>

                                    <QuickActions />

                                    <div className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
                                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                            <div>
                                                <p className="text-sm font-semibold text-text-primary">
                                                    Keep your momentum going
                                                </p>

                                                <p className="mt-1 text-sm leading-6 text-text-secondary">
                                                    Consistency matters more than doing
                                                    everything at once. Complete today&apos;s
                                                    missions and keep building your career orbit.
                                                </p>
                                            </div>

                                            <Link
                                                href="/missions"
                                                className="inline-flex shrink-0 items-center justify-center rounded-xl border border-primary px-4 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-primary-light"
                                            >
                                                Start a Mission
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                </main>
            </div>
        </div>
    );
}