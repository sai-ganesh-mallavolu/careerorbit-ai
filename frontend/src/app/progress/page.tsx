"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useAuth } from "@/context/AuthContext";
import { ApiError, api } from "@/lib/api";

type ProgressTab = "Overview" | "Skills" | "Roadmap" | "Consistency";
type SkillPriority = "High" | "Medium" | "Low";
type SkillGapStatus = "met" | "partial" | "missing";
type PhaseStatus = "Completed" | "Current" | "Upcoming";
type MilestoneStatus = "Completed" | "Current" | "Upcoming";

interface OrbitScoreBreakdown {
    orbit_score: number;
    baseline_score: number;
    points_gained: number;
    skill_readiness_score: number;
    roadmap_progress_score: number;
    consistency_score: number;
    profile_completeness_score: number;
}

interface ProgressOverviewSummary {
    career_title: string;
    career_slug: string;
    orbit_score: number;
    points_gained: number;
    roadmap_progress_percentage: number;
    mission_completion_percentage: number;
    completed_missions_count: number;
    total_missions_count: number;
    completed_roadmap_tasks_count: number;
    total_roadmap_tasks_count: number;
    ready_skills_count: number;
    total_skills_analyzed: number;
    current_streak_days: number;
    longest_streak_days: number;
    total_learning_minutes: number;
}

interface WeeklyProgressPoint {
    week_number: number;
    week_label: string;
    short_label: string;
    progress_percentage: number;
    completed_tasks: number;
    total_tasks: number;
}

interface RecentActivityItem {
    source: "mission" | "roadmap_task";
    title: string;
    detail: string;
    completed_at: string;
    relative_time: string;
}

interface JourneyMilestoneItem {
    number: string;
    title: string;
    description: string;
    status: MilestoneStatus;
}

interface ProgressSkillItem {
    skill_id: number;
    name: string;
    category: string | null;
    current_proficiency: number;
    required_proficiency: number;
    gap: number;
    readiness_percentage: number;
    priority: SkillPriority;
    status: SkillGapStatus;
}

interface ProgressSkillsSection {
    overall_readiness_percentage: number;
    ready_skills_count: number;
    total_skills_count: number;
    strongest_skill: string | null;
    priority_focus_skill: string | null;
    skills: ProgressSkillItem[];
}

interface ProgressRoadmapPhaseItem {
    phase_number: number;
    number: string;
    title: string;
    weeks_label: string;
    progress_percentage: number;
    status: PhaseStatus;
    completed_tasks_count: number;
    total_tasks_count: number;
}

interface ProgressRoadmapSection {
    has_active_roadmap: boolean;
    roadmap_title: string | null;
    overall_progress_percentage: number;
    current_week: number | null;
    total_weeks: number;
    current_phase_title: string | null;
    phases: ProgressRoadmapPhaseItem[];
}

interface StreakDayItem {
    date: string;
    day_label: string;
    has_completed_mission: boolean;
    completed_count: number;
    is_today: boolean;
}

interface MissionStreakInfo {
    current_streak_days: number;
    longest_streak_days: number;
    completed_today: boolean;
    summary_text: string;
    last_7_days: StreakDayItem[];
}

interface ProgressConsistencySection {
    streak: MissionStreakInfo;
    mission_completion_percentage: number;
    completed_missions_count: number;
    total_missions_count: number;
    total_learning_minutes: number;
}

interface ProgressAnalyticsResponse {
    overview: ProgressOverviewSummary;
    score_breakdown: OrbitScoreBreakdown;
    weekly_progress: WeeklyProgressPoint[];
    recent_activity: RecentActivityItem[];
    milestones: JourneyMilestoneItem[];
    skills_tab: ProgressSkillsSection;
    roadmap_tab: ProgressRoadmapSection;
    consistency_tab: ProgressConsistencySection;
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

const progressTabs: ProgressTab[] = [
    "Overview",
    "Skills",
    "Roadmap",
    "Consistency",
];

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

                    <nav className="space-y-1" aria-label="Progress navigation">
                        {navigationItems.map((item) => {
                            const isActive = item.href === "/progress";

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

function ScoreRing({ score }: { score: number }) {
    const radius = 54;
    const circumference = 2 * Math.PI * radius;
    const progress = circumference - (score / 100) * circumference;

    return (
        <div className="relative h-40 w-40 shrink-0">
            <svg
                viewBox="0 0 128 128"
                className="h-full w-full -rotate-90"
                aria-hidden="true"
            >
                <circle
                    cx="64"
                    cy="64"
                    r={radius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="9"
                    className="text-slate-100"
                />

                <circle
                    cx="64"
                    cy="64"
                    r={radius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={progress}
                    className="text-primary transition-all duration-500"
                />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-bold text-text-primary">
                    {score}
                </span>

                <span className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                    Orbit Score
                </span>
            </div>
        </div>
    );
}

function OverviewHero({
    overview,
    breakdown,
}: {
    overview: ProgressOverviewSummary;
    breakdown: OrbitScoreBreakdown;
}) {
    return (
        <section className="rounded-2xl border border-primary/20 bg-primary-light/50 p-5 sm:p-6">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
                    <ScoreRing score={overview.orbit_score} />

                    <div className="text-center sm:text-left">
                        <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                            Current Career Readiness
                        </p>

                        <h2 className="mt-2 text-xl font-bold text-text-primary">
                            {overview.career_title}
                        </h2>

                        <div className="mt-3 flex items-center justify-center gap-2 sm:justify-start">
                            <span className="rounded-full bg-success-light px-2.5 py-1 text-xs font-semibold text-success">
                                +{overview.points_gained} points
                            </span>

                            <span className="text-xs text-text-muted">
                                from baseline ({breakdown.baseline_score})
                            </span>
                        </div>

                        <p className="mt-3 max-w-xl text-sm leading-6 text-text-secondary">
                            Calculated live from your skill readiness ({breakdown.skill_readiness_score}%),
                            roadmap progress ({breakdown.roadmap_progress_score}%), daily consistency (
                            {breakdown.consistency_score}%), and profile completeness (
                            {breakdown.profile_completeness_score}%).
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:w-auto">
                    <div className="rounded-xl bg-white p-3 text-center shadow-sm">
                        <p className="text-lg font-bold text-text-primary">
                            {overview.roadmap_progress_percentage}%
                        </p>
                        <p className="mt-1 text-[10px] text-text-muted">
                            Roadmap
                        </p>
                    </div>

                    <div className="rounded-xl bg-white p-3 text-center shadow-sm">
                        <p className="text-lg font-bold text-text-primary">
                            {overview.ready_skills_count}/{overview.total_skills_analyzed}
                        </p>
                        <p className="mt-1 text-[10px] text-text-muted">
                            Ready Skills
                        </p>
                    </div>

                    <div className="rounded-xl bg-white p-3 text-center shadow-sm">
                        <p className="text-lg font-bold text-text-primary">
                            {overview.completed_missions_count}
                        </p>
                        <p className="mt-1 text-[10px] text-text-muted">
                            Missions
                        </p>
                    </div>

                    <div className="rounded-xl bg-white p-3 text-center shadow-sm">
                        <p className="text-lg font-bold text-text-primary">
                            {overview.current_streak_days}
                        </p>
                        <p className="mt-1 text-[10px] text-text-muted">
                            Day Streak
                        </p>
                    </div>
                </div>
            </div>
        </section>
    );
}

function ProgressTabs({
    activeTab,
    onChange,
}: {
    activeTab: ProgressTab;
    onChange: (tab: ProgressTab) => void;
}) {
    return (
        <div className="overflow-x-auto">
            <div
                role="tablist"
                aria-label="Progress views"
                className="flex min-w-max gap-1 rounded-xl bg-slate-100 p-1"
            >
                {progressTabs.map((tab) => {
                    const active = tab === activeTab;

                    return (
                        <button
                            key={tab}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => onChange(tab)}
                            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${active
                                ? "bg-white text-primary shadow-sm"
                                : "text-text-muted hover:text-text-primary"
                                }`}
                        >
                            {tab}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

function MetricCard({
    label,
    value,
    badge,
    description,
}: {
    label: string;
    value: string;
    badge: string;
    description: string;
}) {
    return (
        <div className="rounded-2xl border border-border bg-white p-5 shadow-sm">
            <p className="text-xs font-medium text-text-muted">{label}</p>

            <div className="mt-2 flex items-end justify-between gap-3">
                <p className="text-2xl font-bold tracking-tight text-text-primary">
                    {value}
                </p>

                <span className="rounded-full bg-success-light px-2 py-1 text-[10px] font-semibold text-success">
                    {badge}
                </span>
            </div>

            <p className="mt-2 text-xs leading-5 text-text-secondary">
                {description}
            </p>
        </div>
    );
}

function WeeklyProgressChart({
    points,
}: {
    points: WeeklyProgressPoint[];
}) {
    return (
        <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-start justify-between gap-4">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                        Weekly Activity
                    </p>

                    <h2 className="mt-2 text-xl font-bold text-text-primary">
                        Roadmap completion trend
                    </h2>

                    <p className="mt-1 text-sm leading-6 text-text-secondary">
                        Task completion across your active roadmap weeks.
                    </p>
                </div>

                {points.length > 0 && (
                    <span className="rounded-full bg-primary-light px-2.5 py-1 text-[10px] font-semibold text-primary">
                        {points.length} weeks
                    </span>
                )}
            </div>

            {points.length > 0 ? (
                <>
                    <div className="mt-7">
                        <div className="flex h-52 items-end gap-2 sm:gap-4">
                            {points.map((item) => (
                                <div
                                    key={item.week_number}
                                    className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                                >
                                    <span className="text-[10px] font-semibold text-text-muted">
                                        {item.progress_percentage}%
                                    </span>

                                    <div className="flex h-36 w-full items-end justify-center rounded-lg bg-slate-50">
                                        <div
                                            className="w-3/5 min-w-3 rounded-t-lg bg-primary transition-all sm:w-1/2"
                                            style={{
                                                height: `${Math.max(item.progress_percentage, 3)}%`,
                                            }}
                                            aria-label={`${item.week_label}: ${item.progress_percentage}%`}
                                        />
                                    </div>

                                    <span className="text-[9px] text-text-muted sm:text-[10px]">
                                        {item.short_label}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="mt-5 flex items-center gap-2 text-xs text-text-muted">
                        <span className="h-2.5 w-2.5 rounded-full bg-primary" />
                        <span>Roadmap tasks completed per week</span>
                    </div>
                </>
            ) : (
                <div className="mt-6 rounded-xl border border-border bg-slate-50 p-6 text-center">
                    <p className="text-sm font-medium text-text-secondary">
                        No active roadmap weeks yet.
                    </p>
                    <Link
                        href="/roadmap"
                        className="mt-3 inline-flex text-xs font-semibold text-primary hover:text-primary-dark"
                    >
                        Generate your roadmap →
                    </Link>
                </div>
            )}
        </section>
    );
}

function RecentActivity({
    activities,
}: {
    activities: RecentActivityItem[];
}) {
    return (
        <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
            <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                    Recent Activity
                </p>

                <h2 className="mt-2 text-xl font-bold text-text-primary">
                    Your latest progress
                </h2>
            </div>

            {activities.length > 0 ? (
                <div className="mt-5 space-y-4">
                    {activities.map((activity, index) => (
                        <div
                            key={`${activity.source}-${activity.title}-${index}`}
                            className="flex gap-3"
                        >
                            <div className="flex flex-col items-center">
                                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-success-light text-xs font-bold text-success">
                                    ✓
                                </span>

                                {index < activities.length - 1 && (
                                    <span className="mt-1 h-full min-h-6 w-px bg-border" />
                                )}
                            </div>

                            <div className="min-w-0 flex-1 pb-1">
                                <p className="text-xs font-semibold text-text-primary">
                                    {activity.title}
                                </p>

                                <p className="mt-1 text-[10px] text-text-muted">
                                    {activity.detail}
                                </p>

                                <p className="mt-1 text-[10px] text-text-muted">
                                    {activity.relative_time}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="mt-5 rounded-xl border border-border bg-slate-50 p-5 text-center">
                    <p className="text-xs text-text-muted">
                        Complete a daily mission or roadmap task to see your live
                        activity feed here.
                    </p>
                </div>
            )}
        </section>
    );
}

function Milestones({
    milestones,
}: {
    milestones: JourneyMilestoneItem[];
}) {
    return (
        <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
            <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                    Career Milestones
                </p>

                <h2 className="mt-2 text-xl font-bold text-text-primary">
                    Your journey so far
                </h2>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                {milestones.map((milestone) => (
                    <div
                        key={milestone.number}
                        className="rounded-xl border border-border p-4"
                    >
                        <div className="flex items-center justify-between gap-3">
                            <span
                                className={`flex h-8 w-8 items-center justify-center rounded-lg text-[10px] font-bold ${milestone.status === "Completed"
                                    ? "bg-success-light text-success"
                                    : milestone.status === "Current"
                                        ? "bg-primary-light text-primary"
                                        : "bg-slate-100 text-text-muted"
                                    }`}
                            >
                                {milestone.status === "Completed"
                                    ? "✓"
                                    : milestone.number}
                            </span>

                            <span className="text-[10px] font-semibold text-text-muted">
                                {milestone.status}
                            </span>
                        </div>

                        <h3 className="mt-4 text-sm font-bold text-text-primary">
                            {milestone.title}
                        </h3>

                        <p className="mt-2 text-xs leading-5 text-text-secondary">
                            {milestone.description}
                        </p>
                    </div>
                ))}
            </div>
        </section>
    );
}

function OverviewTab({ data }: { data: ProgressAnalyticsResponse }) {
    const { overview, weekly_progress, recent_activity, milestones } = data;
    return (
        <div className="space-y-6">
            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <MetricCard
                    label="Orbit Score"
                    value={String(overview.orbit_score)}
                    badge={`+${overview.points_gained}`}
                    description="Weighted readiness across skills, roadmap, and consistency."
                />

                <MetricCard
                    label="Roadmap Progress"
                    value={`${overview.roadmap_progress_percentage}%`}
                    badge={`${overview.completed_roadmap_tasks_count}/${overview.total_roadmap_tasks_count}`}
                    description="Tasks completed across your active roadmap."
                />

                <MetricCard
                    label="Mission Completion"
                    value={`${overview.mission_completion_percentage}%`}
                    badge={`${overview.total_learning_minutes} min`}
                    description="Completed daily missions and total tracked study minutes."
                />

                <MetricCard
                    label="Learning Streak"
                    value={`${overview.current_streak_days} day${overview.current_streak_days === 1 ? "" : "s"}`}
                    badge={`Best ${overview.longest_streak_days}d`}
                    description="Your current consecutive daily learning streak."
                />
            </section>

            <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
                <WeeklyProgressChart points={weekly_progress} />
                <RecentActivity activities={recent_activity} />
            </div>

            <Milestones milestones={milestones} />
        </div>
    );
}

function SkillsTab({ skillsTab }: { skillsTab: ProgressSkillsSection }) {
    return (
        <div className="space-y-6">
            <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                        Skill Readiness
                    </p>

                    <h2 className="mt-2 text-xl font-bold text-text-primary">
                        Your target career skills
                    </h2>

                    <p className="mt-1 text-sm leading-6 text-text-secondary">
                        Compare your current proficiency with the target level required
                        for your career path.
                    </p>
                </div>

                <div className="mt-6 space-y-6">
                    {skillsTab.skills.map((skill) => (
                        <div key={skill.skill_id}>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                    <h3 className="text-sm font-semibold text-text-primary">
                                        {skill.name}
                                    </h3>

                                    <p className="mt-1 text-[10px] text-text-muted">
                                        {skill.category ?? "Core Skill"} • {skill.priority} Priority
                                    </p>
                                </div>

                                <span
                                    className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${skill.gap === 0
                                        ? "bg-success-light text-success"
                                        : "bg-primary-light text-primary"
                                        }`}
                                >
                                    {skill.gap === 0
                                        ? "Target Met"
                                        : `${skill.readiness_percentage}% ready`}
                                </span>
                            </div>

                            <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-100">
                                <div
                                    className="h-full rounded-full bg-primary transition-all"
                                    style={{
                                        width: `${Math.min(skill.readiness_percentage, 100)}%`,
                                    }}
                                />
                            </div>

                            <div className="mt-2 flex justify-between text-[10px] text-text-muted">
                                <span>Current: {skill.current_proficiency}/5</span>
                                <span>Target: {skill.required_proficiency}/5</span>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            <section className="grid gap-4 sm:grid-cols-3">
                <MetricCard
                    label="Ready Skills"
                    value={`${skillsTab.ready_skills_count}/${skillsTab.total_skills_count}`}
                    badge={`${skillsTab.overall_readiness_percentage}%`}
                    description="Skills meeting or exceeding target proficiency."
                />

                <MetricCard
                    label="Strongest Skill"
                    value={skillsTab.strongest_skill ?? "—"}
                    badge="Top"
                    description="Highest readiness among your practiced skills."
                />

                <MetricCard
                    label="Priority Focus"
                    value={skillsTab.priority_focus_skill ?? "All Ready"}
                    badge={skillsTab.priority_focus_skill ? "Focus" : "Done"}
                    description="Highest-impact skill gap to work on next."
                />
            </section>
        </div>
    );
}

function RoadmapTab({ roadmapTab }: { roadmapTab: ProgressRoadmapSection }) {
    if (!roadmapTab.has_active_roadmap) {
        return (
            <section className="rounded-2xl border border-border bg-white p-8 text-center shadow-sm">
                <h2 className="text-xl font-bold text-text-primary">
                    No active roadmap yet
                </h2>
                <p className="mt-2 text-sm text-text-secondary">
                    Generate your personalized roadmap to track phase-by-phase
                    milestones here.
                </p>
                <Link
                    href="/roadmap"
                    className="mt-5 inline-flex items-center rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-dark"
                >
                    Generate Roadmap →
                </Link>
            </section>
        );
    }

    return (
        <div className="space-y-6">
            <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                            Roadmap Completion
                        </p>

                        <h2 className="mt-2 text-xl font-bold text-text-primary">
                            {roadmapTab.overall_progress_percentage}% of your roadmap
                            completed
                        </h2>

                        <p className="mt-1 text-sm leading-6 text-text-secondary">
                            {roadmapTab.roadmap_title} • Week {roadmapTab.current_week} of{" "}
                            {roadmapTab.total_weeks}
                            {roadmapTab.current_phase_title
                                ? ` (${roadmapTab.current_phase_title})`
                                : ""}
                        </p>
                    </div>

                    <span className="text-2xl font-bold text-primary">
                        {roadmapTab.overall_progress_percentage}%
                    </span>
                </div>

                <div className="mt-5 h-3 overflow-hidden rounded-full bg-slate-100">
                    <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{
                            width: `${roadmapTab.overall_progress_percentage}%`,
                        }}
                    />
                </div>
            </section>

            <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                        Phase Progress
                    </p>

                    <h2 className="mt-2 text-xl font-bold text-text-primary">
                        Roadmap milestones
                    </h2>
                </div>

                <div className="mt-6 space-y-4">
                    {roadmapTab.phases.map((phase) => (
                        <div
                            key={phase.phase_number}
                            className="rounded-xl border border-border p-4"
                        >
                            <div className="flex items-start gap-3">
                                <div
                                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${phase.status === "Completed"
                                        ? "bg-success-light text-success"
                                        : phase.status === "Current"
                                            ? "bg-primary-light text-primary"
                                            : "bg-slate-100 text-text-muted"
                                        }`}
                                >
                                    {phase.status === "Completed"
                                        ? "✓"
                                        : phase.number}
                                </div>

                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div>
                                            <h3 className="text-sm font-bold text-text-primary">
                                                {phase.title}
                                            </h3>

                                            <p className="mt-1 text-[10px] text-text-muted">
                                                {phase.weeks_label} • {phase.completed_tasks_count}/
                                                {phase.total_tasks_count} tasks
                                            </p>
                                        </div>

                                        <span className="text-xs font-semibold text-text-secondary">
                                            {phase.progress_percentage}%
                                        </span>
                                    </div>

                                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                                        <div
                                            className="h-full rounded-full bg-primary transition-all"
                                            style={{
                                                width: `${phase.progress_percentage}%`,
                                            }}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            <div className="flex justify-start">
                <Link
                    href="/roadmap"
                    className="inline-flex items-center rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-dark"
                >
                    Open Full Roadmap
                    <span className="ml-2">→</span>
                </Link>
            </div>
        </div>
    );
}

function ConsistencyTab({
    consistencyTab,
}: {
    consistencyTab: ProgressConsistencySection;
}) {
    const { streak } = consistencyTab;

    return (
        <div className="space-y-6">
            <section className="rounded-2xl border border-warning/20 bg-warning-light p-5 sm:p-6">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-4">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-xl shadow-sm">
                            🔥
                        </div>

                        <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-warning">
                                Current Streak
                            </p>

                            <h2 className="mt-2 text-2xl font-bold text-text-primary">
                                {streak.current_streak_days} day
                                {streak.current_streak_days === 1 ? "" : "s"}
                            </h2>

                            <p className="mt-1 text-sm leading-6 text-text-secondary">
                                {streak.summary_text}
                            </p>
                        </div>
                    </div>

                    <div className="rounded-xl bg-white px-5 py-4 text-center shadow-sm">
                        <p className="text-2xl font-bold text-text-primary">
                            {consistencyTab.mission_completion_percentage}%
                        </p>

                        <p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                            Mission Completion
                        </p>
                    </div>
                </div>
            </section>

            <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                        Last 7 Days
                    </p>

                    <h2 className="mt-2 text-xl font-bold text-text-primary">
                        Keep your momentum
                    </h2>
                </div>

                <div className="mt-6 grid grid-cols-7 gap-2 sm:gap-3">
                    {streak.last_7_days.map((item) => (
                        <div key={item.date} className="text-center">
                            <p
                                className={`text-[10px] font-semibold ${item.is_today
                                    ? "text-primary"
                                    : "text-text-muted"
                                    }`}
                            >
                                {item.day_label}
                            </p>

                            <div
                                className={`mt-2 flex h-12 items-center justify-center rounded-xl text-sm font-bold ${item.has_completed_mission
                                    ? "bg-success-light text-success"
                                    : "bg-slate-50 text-text-muted"
                                    }`}
                            >
                                {item.has_completed_mission ? "✓" : "—"}
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            <section className="grid gap-4 sm:grid-cols-3">
                <MetricCard
                    label="Current Streak"
                    value={`${streak.current_streak_days}d`}
                    badge={streak.completed_today ? "Active" : "Today Open"}
                    description="Consecutive days with completed learning activity."
                />

                <MetricCard
                    label="Best Streak"
                    value={`${streak.longest_streak_days}d`}
                    badge="Record"
                    description="Your longest consecutive daily learning streak."
                />

                <MetricCard
                    label="Total Study Time"
                    value={`${consistencyTab.total_learning_minutes} min`}
                    badge={`${consistencyTab.completed_missions_count}/${consistencyTab.total_missions_count}`}
                    description="Total completed mission minutes recorded."
                />
            </section>

            <div className="flex justify-start">
                <Link
                    href="/missions"
                    className="inline-flex items-center rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-dark"
                >
                    Continue Missions
                    <span className="ml-2">→</span>
                </Link>
            </div>
        </div>
    );
}

export default function ProgressPage() {
    const router = useRouter();
    const { isAuthenticated, isLoading: authLoading } = useAuth();

    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [activeTab, setActiveTab] = useState<ProgressTab>("Overview");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [data, setData] = useState<ProgressAnalyticsResponse | null>(null);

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

        async function loadProgress() {
            try {
                const res = await api.get<ProgressAnalyticsResponse>(
                    "/api/v1/progress",
                );
                if (!cancelled) {
                    setData(res);
                }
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
                    setError("Unable to load progress analytics.");
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        void loadProgress();

        return () => {
            cancelled = true;
        };
    }, [authLoading, isAuthenticated, router]);

    if (authLoading || loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-background px-4">
                <p className="text-sm font-medium text-text-secondary">
                    Computing your live Orbit Score and progress analytics...
                </p>
            </div>
        );
    }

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
                                    Career Progress
                                </p>

                                <h1 className="mt-1 text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
                                    See how far you&apos;ve come.
                                </h1>

                                <p className="mt-2 max-w-2xl text-sm leading-6 text-text-secondary sm:text-base">
                                    Track your live skill readiness, roadmap completion,
                                    mission consistency, and Orbit Score in one place.
                                </p>
                            </div>

                            <span className="w-fit rounded-full bg-success-light px-3 py-1.5 text-xs font-semibold text-success">
                                LIVE ANALYTICS
                            </span>
                        </div>

                        {error && (
                            <div
                                role="alert"
                                className="mt-6 rounded-xl border border-danger/20 bg-danger-light px-4 py-3 text-sm font-medium text-danger"
                            >
                                {error}
                            </div>
                        )}

                        {data && (
                            <div className="mt-8 space-y-6">
                                <OverviewHero
                                    overview={data.overview}
                                    breakdown={data.score_breakdown}
                                />

                                <ProgressTabs
                                    activeTab={activeTab}
                                    onChange={setActiveTab}
                                />

                                {activeTab === "Overview" && (
                                    <OverviewTab data={data} />
                                )}

                                {activeTab === "Skills" && (
                                    <SkillsTab skillsTab={data.skills_tab} />
                                )}

                                {activeTab === "Roadmap" && (
                                    <RoadmapTab roadmapTab={data.roadmap_tab} />
                                )}

                                {activeTab === "Consistency" && (
                                    <ConsistencyTab
                                        consistencyTab={data.consistency_tab}
                                    />
                                )}

                                <section className="rounded-2xl border border-primary/20 bg-primary-light p-5 sm:p-6">
                                    <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                                        <div>
                                            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                                                Keep improving
                                            </p>

                                            <h2 className="mt-2 text-xl font-bold text-text-primary">
                                                Progress becomes powerful when it stays
                                                consistent.
                                            </h2>

                                            <p className="mt-1 max-w-2xl text-sm leading-6 text-text-secondary">
                                                Continue your roadmap, complete your daily
                                                missions, and simulate your future growth in
                                                Career Twin.
                                            </p>
                                        </div>

                                        <Link
                                            href="/career-twin"
                                            className="inline-flex shrink-0 items-center justify-center rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-primary-dark hover:shadow-md"
                                        >
                                            Open Career Twin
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