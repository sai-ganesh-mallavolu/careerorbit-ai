"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { useAuth } from "@/context/AuthContext";
import { ApiError, api } from "@/lib/api";

type SkillPriority = "High" | "Medium" | "Low";
type MissionCategory = "Learn" | "Practice" | "Build" | "Review";
type MissionFocusBadge = "Focus" | "Build" | "Core";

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

interface UpcomingMissionItem {
    day_label: string;
    title: string;
    skill_name: string;
    category: MissionCategory;
    duration_minutes: number;
    duration_label: string;
}

interface MissionFocusItem {
    skill_name: string;
    reason: string;
    badge_label: MissionFocusBadge;
    priority: SkillPriority;
}

interface MissionConnectionInfo {
    career_title: string;
    summary_text: string;
    focus_items: MissionFocusItem[];
}

interface DailyMissionsResponse {
    summary: DailyMissionsSummary;
    missions: DailyMissionItem[];
    upcoming: UpcomingMissionItem[];
    streak: MissionStreakInfo;
    connection: MissionConnectionInfo;
}

interface MissionToggleResponse {
    message: string;
    mission: DailyMissionItem;
    summary: DailyMissionsSummary;
    streak: MissionStreakInfo;
}

interface MissionRegenerateResponse {
    message: string;
    data: DailyMissionsResponse;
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

                    <nav className="space-y-1" aria-label="Missions navigation">
                        {navigationItems.map((item) => {
                            const isActive = item.href === "/missions";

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

function PriorityBadge({ priority }: { priority: SkillPriority }) {
    const styles: Record<SkillPriority, string> = {
        High: "bg-danger-light text-danger",
        Medium: "bg-warning-light text-warning",
        Low: "bg-success-light text-success",
    };

    return (
        <span
            className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${styles[priority]}`}
        >
            {priority} Priority
        </span>
    );
}

function DailySummary({
    summary,
    regenerating,
    onRegenerate,
}: {
    summary: DailyMissionsSummary;
    regenerating: boolean;
    onRegenerate: () => void;
}) {
    return (
        <section className="rounded-2xl border border-primary/20 bg-primary-light/50 p-5 sm:p-6">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-xl text-primary shadow-sm">
                        ✓
                    </div>

                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                            Today&apos;s Progress
                        </p>

                        <h2 className="mt-1 text-xl font-bold text-text-primary">
                            {summary.completed_count} of {summary.total_count} missions
                            completed
                        </h2>

                        <p className="mt-1 text-sm leading-6 text-text-secondary">
                            {summary.completed_minutes} of {summary.total_minutes} study
                            minutes completed today.
                        </p>
                    </div>
                </div>

                <div className="w-full lg:w-72">
                    <div className="mb-2 flex items-center justify-between text-xs">
                        <span className="font-medium text-text-secondary">
                            Daily completion
                        </span>

                        <span className="font-bold text-primary">
                            {summary.completion_percentage}%
                        </span>
                    </div>

                    <div className="h-3 overflow-hidden rounded-full bg-white">
                        <div
                            className="h-full rounded-full bg-primary transition-all duration-300"
                            style={{ width: `${summary.completion_percentage}%` }}
                        />
                    </div>

                    <div className="mt-3 flex items-center justify-between text-[11px]">
                        <span className="text-text-muted">
                            {summary.remaining_count} remaining
                        </span>

                        <button
                            type="button"
                            disabled={regenerating}
                            onClick={onRegenerate}
                            className="font-semibold text-primary hover:text-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {regenerating ? "Refreshing..." : "Regenerate Missions"}
                        </button>
                    </div>
                </div>
            </div>
        </section>
    );
}

function MissionCard({
    mission,
    busy,
    onToggle,
}: {
    mission: DailyMissionItem;
    busy: boolean;
    onToggle: () => void;
}) {
    return (
        <div
            className={`rounded-2xl border bg-white p-5 shadow-sm transition-all sm:p-6 ${mission.is_completed
                ? "border-success/20 bg-success-light/20"
                : "border-border hover:border-primary/30 hover:shadow-md"
                }`}
        >
            <div className="flex items-start gap-4">
                <button
                    type="button"
                    disabled={busy}
                    onClick={onToggle}
                    aria-label={
                        mission.is_completed
                            ? `Mark ${mission.title} as incomplete`
                            : `Complete ${mission.title}`
                    }
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 transition-all disabled:opacity-50 ${mission.is_completed
                        ? "border-success bg-success text-white"
                        : "border-border bg-white text-transparent hover:border-primary"
                        }`}
                >
                    ✓
                </button>

                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-slate-50 px-2.5 py-1 text-[10px] font-semibold text-text-muted">
                            {mission.category}
                        </span>

                        <PriorityBadge priority={mission.priority} />

                        {mission.roadmap_task_id !== null && (
                            <span className="rounded-full bg-ai-light px-2 py-0.5 text-[10px] font-semibold text-ai">
                                Synced with Roadmap
                            </span>
                        )}
                    </div>

                    <h3
                        className={`mt-3 text-base font-bold ${mission.is_completed
                            ? "text-text-muted line-through"
                            : "text-text-primary"
                            }`}
                    >
                        {mission.title}
                    </h3>

                    <p className="mt-2 text-sm leading-6 text-text-secondary">
                        {mission.description}
                    </p>

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-primary-light px-2.5 py-1.5 text-[10px] font-semibold text-primary">
                            {mission.skill_name}
                        </span>

                        <span className="rounded-lg bg-slate-50 px-2.5 py-1.5 text-[10px] font-medium text-text-muted">
                            ⏱ {mission.duration_label}
                        </span>
                    </div>
                </div>
            </div>

            <div className="mt-5 border-t border-border pt-4">
                <button
                    type="button"
                    disabled={busy}
                    onClick={onToggle}
                    className={`w-full rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${mission.is_completed
                        ? "bg-white text-success hover:bg-slate-50"
                        : "bg-primary text-white hover:bg-primary-dark"
                        }`}
                >
                    {busy
                        ? "Updating..."
                        : mission.is_completed
                            ? "Completed ✓"
                            : "Mark as Complete"}
                </button>
            </div>
        </div>
    );
}

function UpcomingMissions({ items }: { items: UpcomingMissionItem[] }) {
    return (
        <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
            <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                    Coming Up
                </p>

                <h2 className="mt-2 text-xl font-bold text-text-primary">
                    Upcoming missions
                </h2>

                <p className="mt-1 text-sm leading-6 text-text-secondary">
                    A preview of what comes next in your learning journey.
                </p>
            </div>

            {items.length > 0 ? (
                <div className="mt-5 space-y-3">
                    {items.map((mission, index) => (
                        <div
                            key={`${mission.day_label}-${mission.title}-${index}`}
                            className="flex items-center gap-3 rounded-xl border border-border p-3"
                        >
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-xs font-bold text-text-muted">
                                →
                            </div>

                            <div className="min-w-0 flex-1">
                                <p className="text-xs font-semibold text-text-primary">
                                    {mission.title}
                                </p>

                                <div className="mt-1 flex flex-wrap gap-2 text-[10px] text-text-muted">
                                    <span>{mission.day_label}</span>
                                    <span>•</span>
                                    <span>{mission.skill_name}</span>
                                    <span>•</span>
                                    <span>{mission.duration_label}</span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <p className="mt-5 rounded-xl bg-slate-50 p-4 text-xs text-text-muted">
                    Generate your roadmap to see upcoming multi-day mission previews.
                </p>
            )}
        </section>
    );
}

function StreakCard({ streak }: { streak: MissionStreakInfo }) {
    return (
        <section className="rounded-2xl border border-warning/20 bg-warning-light p-5 sm:p-6">
            <div className="flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-xl shadow-sm">
                    🔥
                </div>

                <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-warning">
                        Consistency
                    </p>

                    <h2 className="mt-2 text-xl font-bold text-text-primary">
                        {streak.current_streak_days} day
                        {streak.current_streak_days === 1 ? "" : "s"} streak
                    </h2>

                    <p className="mt-1 text-sm leading-6 text-text-secondary">
                        {streak.summary_text} (Best: {streak.longest_streak_days} day
                        {streak.longest_streak_days === 1 ? "" : "s"})
                    </p>
                </div>
            </div>

            <div className="mt-5 grid grid-cols-7 gap-2">
                {streak.last_7_days.map((day) => (
                    <div key={day.date} className="text-center">
                        <p
                            className={`text-[10px] font-semibold ${day.is_today ? "text-primary" : "text-text-muted"
                                }`}
                        >
                            {day.day_label}
                        </p>

                        <div
                            className={`mt-2 flex h-8 items-center justify-center rounded-lg text-xs font-bold ${day.has_completed_mission
                                ? "bg-white text-success shadow-sm"
                                : "bg-white/60 text-text-muted"
                                }`}
                        >
                            {day.has_completed_mission ? "✓" : "—"}
                        </div>
                    </div>
                ))}
            </div>
        </section>
    );
}

function MissionConnection({
    connection,
}: {
    connection: MissionConnectionInfo;
}) {
    const badgeStyles: Record<
        MissionFocusBadge,
        { container: string; badge: string }
    > = {
        Focus: { container: "bg-danger-light", badge: "text-danger" },
        Build: { container: "bg-primary-light", badge: "text-primary" },
        Core: { container: "bg-slate-50", badge: "text-text-secondary" },
    };

    return (
        <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                Why These Missions?
            </p>

            <h2 className="mt-2 text-xl font-bold text-text-primary">
                Connected to {connection.career_title}
            </h2>

            <p className="mt-2 text-sm leading-6 text-text-secondary">
                {connection.summary_text}
            </p>

            <div className="mt-5 space-y-3">
                {connection.focus_items.map((item) => {
                    const style = badgeStyles[item.badge_label];
                    return (
                        <div
                            key={item.skill_name}
                            className={`flex items-center justify-between rounded-xl px-4 py-3 ${style.container}`}
                        >
                            <div>
                                <p className="text-xs font-semibold text-text-primary">
                                    {item.skill_name}
                                </p>

                                <p className="mt-1 text-[10px] text-text-muted">
                                    {item.reason}
                                </p>
                            </div>

                            <span className={`text-xs font-bold ${style.badge}`}>
                                {item.badge_label}
                            </span>
                        </div>
                    );
                })}
            </div>

            <Link
                href="/skill-gap"
                className="mt-5 inline-flex text-sm font-semibold text-primary hover:text-primary-dark"
            >
                View Skill Gap
                <span className="ml-1">→</span>
            </Link>
        </section>
    );
}

export default function MissionsPage() {
    const router = useRouter();
    const { isAuthenticated, isLoading: authLoading } = useAuth();

    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [loading, setLoading] = useState(true);
    const [regenerating, setRegenerating] = useState(false);
    const [togglingId, setTogglingId] = useState<number | null>(null);
    const [data, setData] = useState<DailyMissionsResponse | null>(null);
    const [feedback, setFeedback] = useState<{
        type: "success" | "error";
        text: string;
    } | null>(null);

    const loadMissions = useCallback(async () => {
        const res = await api.get<DailyMissionsResponse>("/api/v1/missions");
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
                await loadMissions();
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
                    setFeedback({ type: "error", text: err.message });
                } else {
                    setFeedback({
                        type: "error",
                        text: "Unable to load your daily missions.",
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
    }, [authLoading, isAuthenticated, loadMissions, router]);

    const handleToggleMission = async (mission: DailyMissionItem) => {
        setFeedback(null);
        setTogglingId(mission.id);
        try {
            const res = await api.patch<MissionToggleResponse>(
                `/api/v1/missions/${mission.id}`,
                { is_completed: !mission.is_completed },
            );
            setData((prev) =>
                prev
                    ? {
                        ...prev,
                        summary: res.summary,
                        streak: res.streak,
                        missions: prev.missions.map((m) =>
                            m.id === res.mission.id ? res.mission : m,
                        ),
                    }
                    : prev,
            );
        } catch (err) {
            setFeedback({
                type: "error",
                text:
                    err instanceof ApiError
                        ? err.message
                        : "Could not update mission status.",
            });
        } finally {
            setTogglingId(null);
        }
    };

    const handleRegenerate = async () => {
        setFeedback(null);
        setRegenerating(true);
        try {
            const res = await api.post<MissionRegenerateResponse>(
                "/api/v1/missions/regenerate",
            );
            setData(res.data);
            setFeedback({
                type: "success",
                text: res.message || "Today's missions refreshed.",
            });
        } catch (err) {
            setFeedback({
                type: "error",
                text:
                    err instanceof ApiError
                        ? err.message
                        : "Could not regenerate missions.",
            });
        } finally {
            setRegenerating(false);
        }
    };

    if (authLoading || loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-background px-4">
                <p className="text-sm font-medium text-text-secondary">
                    Loading today&apos;s daily missions...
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
                                    Daily Orbit Missions™
                                </p>

                                <h1 className="mt-1 text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
                                    Small actions. Consistent progress.
                                </h1>

                                <p className="mt-2 max-w-2xl text-sm leading-6 text-text-secondary sm:text-base">
                                    Complete focused daily tasks synced with your roadmap and
                                    priority skill gaps.
                                </p>
                            </div>

                            {data && (
                                <div className="flex w-fit items-center gap-2 rounded-full bg-warning-light px-3 py-1.5">
                                    <span className="text-sm">🔥</span>

                                    <span className="text-xs font-semibold text-warning">
                                        {data.streak.current_streak_days} day streak
                                    </span>
                                </div>
                            )}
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

                        {data && (
                            <div className="mt-8 space-y-6">
                                <DailySummary
                                    summary={data.summary}
                                    regenerating={regenerating}
                                    onRegenerate={() => void handleRegenerate()}
                                />

                                <section>
                                    <div className="mb-4">
                                        <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                                            Today&apos;s Missions ({data.summary.mission_date})
                                        </p>

                                        <div className="mt-1 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                                            <h2 className="text-xl font-bold text-text-primary">
                                                Focus on what matters today.
                                            </h2>

                                            <p className="text-xs text-text-muted">
                                                {data.summary.remaining_count} mission
                                                {data.summary.remaining_count === 1 ? "" : "s"}{" "}
                                                remaining
                                            </p>
                                        </div>
                                    </div>

                                    <div className="grid gap-4 md:grid-cols-2">
                                        {data.missions.map((mission) => (
                                            <MissionCard
                                                key={mission.id}
                                                mission={mission}
                                                busy={togglingId === mission.id}
                                                onToggle={() =>
                                                    void handleToggleMission(mission)
                                                }
                                            />
                                        ))}
                                    </div>
                                </section>

                                <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
                                    <UpcomingMissions items={data.upcoming} />
                                    <StreakCard streak={data.streak} />
                                </div>

                                <MissionConnection connection={data.connection} />

                                <section className="rounded-2xl border border-primary/20 bg-primary-light p-5 sm:p-6">
                                    <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                                        <div>
                                            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                                                Keep building
                                            </p>

                                            <h2 className="mt-2 text-xl font-bold text-text-primary">
                                                Your roadmap becomes progress one mission at a time.
                                            </h2>

                                            <p className="mt-1 max-w-2xl text-sm leading-6 text-text-secondary">
                                                Check your Progress page to see how today&apos;s
                                                completed missions grow your Orbit Score.
                                            </p>
                                        </div>

                                        <Link
                                            href="/progress"
                                            className="inline-flex shrink-0 items-center justify-center rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-primary-dark hover:shadow-md"
                                        >
                                            View Progress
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