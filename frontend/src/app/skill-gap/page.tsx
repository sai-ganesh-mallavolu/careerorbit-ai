"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

import { useAuth } from "@/context/AuthContext";
import { ApiError, api } from "@/lib/api";

type Priority = "High" | "Medium" | "Low";
type SkillGapStatus = "met" | "partial" | "missing";

interface SkillGapCareerContext {
    career_role_id: number;
    slug: string;
    title: string;
    category: string;
    demand_level: string;
    typical_timeline: string;
    is_target_career: boolean;
    is_fallback_match: boolean;
    user_target_career: string;
    context_note: string;
}

interface SkillGapSummary {
    overall_readiness_percentage: number;
    skills_analyzed: number;
    ready_skills_count: number;
    partial_skills_count: number;
    missing_skills_count: number;
    priority_gaps_count: number;
    total_gap_levels: number;
    estimated_total_hours: number;
    estimated_weeks_to_close: number;
    daily_learning_time: string;
    daily_learning_minutes: number;
}

interface SkillGapItem {
    skill_id: number;
    name: string;
    category: string | null;
    current_proficiency: number;
    required_proficiency: number;
    gap: number;
    priority: Priority;
    weight: number;
    status: SkillGapStatus;
    readiness_percentage: number;
    estimated_hours: number;
    action: string;
}

interface SkillGapAnalysisResponse {
    career: SkillGapCareerContext;
    summary: SkillGapSummary;
    applied_priority_filter: Priority | null;
    skills: SkillGapItem[];
    priority_focus: SkillGapItem[];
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

function PriorityBadge({ priority }: { priority: Priority }) {
    const classes: Record<Priority, string> = {
        High: "bg-danger-light text-danger",
        Medium: "bg-warning-light text-warning",
        Low: "bg-success-light text-success",
    };

    return (
        <span
            className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${classes[priority]}`}
        >
            {priority} Priority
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

                    <nav className="space-y-1" aria-label="Skill gap navigation">
                        {navigationItems.map((item) => {
                            const isActive = item.href === "/skill-gap";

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

function SkillCard({ skill }: { skill: SkillGapItem }) {
    return (
        <article className="rounded-2xl border border-border bg-white p-5 shadow-sm transition-shadow hover:shadow-md sm:p-6">
            <div className="flex flex-col gap-4">
                <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                        <p className="text-base font-bold text-text-primary">
                            {skill.name}
                        </p>

                        <p className="mt-1 text-xs text-text-muted">
                            {skill.category ?? "Core Skill"}
                        </p>
                    </div>

                    <PriorityBadge priority={skill.priority} />
                </div>

                <div>
                    <div className="mb-2 flex items-center justify-between gap-3">
                        <span className="text-xs font-medium text-text-secondary">
                            Readiness
                        </span>

                        <span className="text-xs font-semibold text-text-primary">
                            {skill.current_proficiency} / {skill.required_proficiency} ({skill.readiness_percentage}%)
                        </span>
                    </div>

                    <ProgressBar value={skill.readiness_percentage} />
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-[11px] font-medium text-text-muted">
                            Current
                        </p>

                        <p className="mt-1 text-lg font-bold text-text-primary">
                            Level {skill.current_proficiency}
                        </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-[11px] font-medium text-text-muted">
                            Required
                        </p>

                        <p className="mt-1 text-lg font-bold text-text-primary">
                            Level {skill.required_proficiency}
                        </p>
                    </div>
                </div>

                <div className="border-t border-border pt-4">
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-text-primary">
                            {skill.gap === 0
                                ? "Ready for this skill"
                                : `Gap: ${skill.gap} level${skill.gap > 1 ? "s" : ""}`}
                        </p>

                        {skill.estimated_hours > 0 && (
                            <span className="text-[11px] font-medium text-text-muted">
                                ~{skill.estimated_hours} hrs
                            </span>
                        )}
                    </div>

                    <p className="mt-1 text-xs leading-5 text-text-secondary">
                        {skill.action}
                    </p>
                </div>
            </div>
        </article>
    );
}

function SkillGapContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const careerSlugParam = searchParams.get("career_slug");

    const { isAuthenticated, isLoading: authLoading } = useAuth();

    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [filter, setFilter] = useState<"All" | Priority>("All");
    const [data, setData] = useState<SkillGapAnalysisResponse | null>(null);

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

        async function loadSkillGap() {
            setLoading(true);
            setError(null);
            try {
                const query = careerSlugParam
                    ? `?career_slug=${encodeURIComponent(careerSlugParam)}`
                    : "";
                const res = await api.get<SkillGapAnalysisResponse>(
                    `/api/v1/skill-gap${query}`,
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
                    setError("Unable to load skill gap analysis.");
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        void loadSkillGap();

        return () => {
            cancelled = true;
        };
    }, [authLoading, isAuthenticated, careerSlugParam, router]);

    if (authLoading || loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-background px-4">
                <p className="text-sm font-medium text-text-secondary">
                    Calculating your live skill gap analysis...
                </p>
            </div>
        );
    }

    const filteredSkills = data
        ? filter === "All"
            ? data.skills
            : data.skills.filter((s) => s.priority === filter)
        : [];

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
                                    Skill Gap Analysis
                                </p>

                                <h1 className="mt-1 text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
                                    Know what to learn next.
                                </h1>

                                <p className="mt-2 max-w-2xl text-sm leading-6 text-text-secondary sm:text-base">
                                    Compare your live profile skills with the capabilities
                                    expected for your target career and focus on the gaps
                                    that matter most.
                                </p>
                            </div>

                            <span className="w-fit rounded-full bg-ai-light px-3 py-1.5 text-xs font-semibold text-ai">
                                LIVE ANALYSIS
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
                                {/* Career Context */}
                                <section className="rounded-2xl border border-primary/20 bg-primary-light/50 p-5 sm:p-6">
                                    <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                                        <div className="flex items-start gap-4">
                                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-xl text-primary shadow-sm">
                                                &lt;/&gt;
                                            </div>

                                            <div>
                                                <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                                                    {data.career.is_target_career
                                                        ? "Target Career"
                                                        : "Previewing Career"}
                                                </p>

                                                <h2 className="mt-1 text-lg font-bold text-text-primary">
                                                    {data.career.title}
                                                </h2>

                                                <p className="mt-1 text-sm text-text-secondary">
                                                    {data.career.context_note}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex flex-wrap gap-2">
                                            {!data.career.is_target_career && (
                                                <Link
                                                    href="/skill-gap"
                                                    className="inline-flex items-center justify-center rounded-xl border border-border bg-white px-4 py-2.5 text-sm font-semibold text-text-secondary transition-colors hover:bg-slate-50"
                                                >
                                                    Back to Target
                                                </Link>
                                            )}

                                            <Link
                                                href="/career"
                                                className="inline-flex items-center justify-center rounded-xl border border-primary bg-white px-4 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-primary-light"
                                            >
                                                Change Career
                                            </Link>
                                        </div>
                                    </div>
                                </section>

                                {/* Overview Cards */}
                                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                                    <div className="rounded-2xl border border-border bg-white p-5 shadow-sm">
                                        <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                                            Overall Readiness
                                        </p>

                                        <p className="mt-2 text-3xl font-bold text-text-primary">
                                            {data.summary.overall_readiness_percentage}%
                                        </p>

                                        <div className="mt-3">
                                            <ProgressBar
                                                value={
                                                    data.summary.overall_readiness_percentage
                                                }
                                            />
                                        </div>

                                        <p className="mt-2 text-xs text-text-muted">
                                            Across {data.summary.skills_analyzed} analyzed skills
                                        </p>
                                    </div>

                                    <div className="rounded-2xl border border-border bg-white p-5 shadow-sm">
                                        <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                                            Estimated Effort
                                        </p>

                                        <p className="mt-2 text-3xl font-bold text-text-primary">
                                            {data.summary.estimated_weeks_to_close}w
                                        </p>

                                        <p className="mt-2 text-xs text-text-muted">
                                            ~{data.summary.estimated_total_hours} hrs at{" "}
                                            {data.summary.daily_learning_time}/day
                                        </p>
                                    </div>

                                    <div className="rounded-2xl border border-border bg-white p-5 shadow-sm">
                                        <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                                            Priority Gaps
                                        </p>

                                        <p className="mt-2 text-3xl font-bold text-danger">
                                            {data.summary.priority_gaps_count}
                                        </p>

                                        <p className="mt-2 text-xs text-text-muted">
                                            High-priority skills to focus on first
                                        </p>
                                    </div>

                                    <div className="rounded-2xl border border-border bg-white p-5 shadow-sm">
                                        <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                                            Ready Skills
                                        </p>

                                        <p className="mt-2 text-3xl font-bold text-success">
                                            {data.summary.ready_skills_count}
                                        </p>

                                        <p className="mt-2 text-xs text-text-muted">
                                            Skills meeting the target level
                                        </p>
                                    </div>
                                </div>

                                {/* Breakdown & Priority Focus */}
                                <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
                                    <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
                                        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                                            <div>
                                                <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                                                    Skill Breakdown
                                                </p>

                                                <h2 className="mt-2 text-xl font-bold text-text-primary">
                                                    Current vs required level
                                                </h2>

                                                <p className="mt-1 text-sm leading-6 text-text-secondary">
                                                    Focus your time where the gap and priority are
                                                    highest.
                                                </p>
                                            </div>

                                            <div className="flex flex-wrap gap-2">
                                                {(
                                                    ["All", "High", "Medium", "Low"] as const
                                                ).map((item) => (
                                                    <button
                                                        key={item}
                                                        type="button"
                                                        onClick={() => setFilter(item)}
                                                        className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${filter === item
                                                            ? "bg-primary text-white"
                                                            : "bg-slate-50 text-text-secondary hover:bg-primary-light hover:text-primary"
                                                            }`}
                                                    >
                                                        {item}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        {filteredSkills.length > 0 ? (
                                            <div className="mt-5 grid gap-4 xl:grid-cols-2">
                                                {filteredSkills.map((skill) => (
                                                    <SkillCard
                                                        key={skill.skill_id}
                                                        skill={skill}
                                                    />
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="mt-5 rounded-xl border border-border bg-slate-50 p-6 text-center text-sm text-text-muted">
                                                No skills match the &quot;{filter}&quot; priority
                                                filter.
                                            </div>
                                        )}
                                    </section>

                                    <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
                                        <div>
                                            <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                                                Priority Focus
                                            </p>

                                            <h2 className="mt-2 text-xl font-bold text-text-primary">
                                                Start with these skills.
                                            </h2>

                                            <p className="mt-1 text-sm leading-6 text-text-secondary">
                                                Your top open gaps ranked by impact on readiness.
                                            </p>
                                        </div>

                                        {data.priority_focus.length > 0 ? (
                                            <div className="mt-5 space-y-3">
                                                {data.priority_focus.map((skill, index) => (
                                                    <div
                                                        key={skill.skill_id}
                                                        className="rounded-xl border border-border p-4"
                                                    >
                                                        <div className="flex items-start gap-3">
                                                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-danger-light text-xs font-bold text-danger">
                                                                {index + 1}
                                                            </div>

                                                            <div className="min-w-0 flex-1">
                                                                <div className="flex items-center justify-between gap-3">
                                                                    <p className="truncate text-sm font-semibold text-text-primary">
                                                                        {skill.name}
                                                                    </p>

                                                                    <span className="shrink-0 text-xs font-semibold text-text-muted">
                                                                        {skill.readiness_percentage}%
                                                                    </span>
                                                                </div>

                                                                <div className="mt-2">
                                                                    <ProgressBar
                                                                        value={
                                                                            skill.readiness_percentage
                                                                        }
                                                                    />
                                                                </div>

                                                                <p className="mt-2 text-xs leading-5 text-text-muted">
                                                                    {skill.action}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="mt-5 rounded-xl border border-success/20 bg-success-light p-4 text-sm font-medium text-success">
                                                All required skills for {data.career.title} are at
                                                or above target proficiency!
                                            </div>
                                        )}
                                    </section>
                                </div>

                                {/* Next Action */}
                                <section className="rounded-2xl border border-primary/20 bg-primary-light p-5 sm:p-6">
                                    <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                                        <div>
                                            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                                                Recommended Next Step
                                            </p>

                                            <h2 className="mt-2 text-xl font-bold text-text-primary">
                                                Turn your skill gaps into a learning roadmap.
                                            </h2>

                                            <p className="mt-1 max-w-2xl text-sm leading-6 text-text-secondary">
                                                CareerOrbit organizes your priority skills into
                                                weekly milestones, topics, and practical tasks.
                                            </p>
                                        </div>

                                        <Link
                                            href="/roadmap"
                                            className="inline-flex shrink-0 items-center justify-center rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-primary-dark hover:shadow-md"
                                        >
                                            Open My Roadmap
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

export default function SkillGapPage() {
    return (
        <Suspense
            fallback={
                <div className="flex min-h-screen items-center justify-center bg-background px-4">
                    <p className="text-sm font-medium text-text-secondary">
                        Loading skill gap analysis...
                    </p>
                </div>
            }
        >
            <SkillGapContent />
        </Suspense>
    );
}