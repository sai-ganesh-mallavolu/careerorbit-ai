"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { useAuth } from "@/context/AuthContext";
import { ApiError, api } from "@/lib/api";

type SkillPriority = "High" | "Medium" | "Low";
type CareerReasonKind = "strength" | "opportunity" | "growth";

interface CareerSkillSnapshotItem {
    skill_id: number;
    name: string;
    category: string | null;
    current_proficiency: number;
    required_proficiency: number;
    gap: number;
    priority: SkillPriority;
    weight: number;
    status: "met" | "partial" | "missing";
    readiness_percentage: number;
}

interface CareerReasonItem {
    kind: CareerReasonKind;
    title: string;
    detail: string;
}

interface CareerRecommendationItem {
    id: number;
    slug: string;
    title: string;
    category: string;
    description: string;
    demand_level: string;
    typical_timeline: string;
    min_months: number;
    max_months: number;
    match_percentage: number;
    skill_match_score: number;
    interest_match_score: number;
    is_target_career: boolean;
    matched_skills_count: number;
    total_required_skills: number;
    required_skills: string[];
    skill_snapshot: CareerSkillSnapshotItem[];
    reasons: CareerReasonItem[];
}

interface CurrentCareerGoalSummary {
    target_career: string;
    matched_role_slug: string | null;
    match_percentage: number | null;
    alignment_summary: string;
}

interface CareerRecommendationsResponse {
    current_goal: CurrentCareerGoalSummary;
    recommendations: CareerRecommendationItem[];
    total: number;
}

interface SelectTargetCareerResponse {
    message: string;
    target_career: string;
    selected_role: CareerRecommendationItem;
}

function getCareerIcon(slug: string, category: string): string {
    if (slug.includes("software") || slug.includes("developer")) {
        return "</>";
    }
    if (slug.includes("data")) {
        return "▦";
    }
    if (slug.includes("ai") || slug.includes("ml")) {
        return "✦";
    }
    if (slug.includes("cloud") || slug.includes("devops")) {
        return "☁";
    }
    if (category.toLowerCase().includes("security")) {
        return "⛨";
    }
    return "◎";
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

function Sidebar({
    isOpen,
    onClose,
}: {
    isOpen: boolean;
    onClose: () => void;
}) {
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

                    <nav className="space-y-1" aria-label="Career navigation">
                        {navigationItems.map((item) => {
                            const isActive = item.href === "/career";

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

function CareerHeader() {
    return (
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
                <p className="text-sm font-medium text-primary">
                    Career Path Finder
                </p>

                <h1 className="mt-1 text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
                    Find the career path that fits you.
                </h1>

                <p className="mt-2 max-w-2xl text-sm leading-6 text-text-secondary sm:text-base">
                    Explore career paths ranked from your live skills, interests, and
                    career goals. Select any role to inspect its requirements or set it
                    as your target career.
                </p>
            </div>

            <span className="w-fit rounded-full bg-ai-light px-3 py-1.5 text-xs font-semibold text-ai">
                LIVE RECOMMENDATIONS
            </span>
        </div>
    );
}

function CurrentGoalCard({ goal }: { goal: CurrentCareerGoalSummary }) {
    return (
        <section className="rounded-2xl border border-primary/20 bg-primary-light/50 p-5 sm:p-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-xl text-primary shadow-sm">
                        {getCareerIcon(goal.matched_role_slug ?? "", "")}
                    </div>

                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                            Your Current Goal
                        </p>

                        <div className="mt-1 flex flex-wrap items-center gap-2">
                            <h2 className="text-lg font-bold text-text-primary">
                                {goal.target_career}
                            </h2>

                            {goal.match_percentage !== null && (
                                <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-primary shadow-sm">
                                    {goal.match_percentage}% match
                                </span>
                            )}
                        </div>

                        <p className="mt-1 text-sm text-text-secondary">
                            {goal.alignment_summary}
                        </p>
                    </div>
                </div>

                <Link
                    href="/profile"
                    className="inline-flex w-full items-center justify-center rounded-xl border border-primary bg-white px-4 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-primary-light sm:w-auto"
                >
                    Update Profile
                </Link>
            </div>
        </section>
    );
}

function CareerCard({
    career,
    selected,
    onSelect,
}: {
    career: CareerRecommendationItem;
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
            <div className="flex items-start justify-between gap-4">
                <div className="flex min-w-0 items-start gap-3">
                    <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-lg ${selected
                            ? "bg-primary text-white"
                            : "bg-primary-light text-primary"
                            }`}
                    >
                        {getCareerIcon(career.slug, career.category)}
                    </div>

                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-base font-bold text-text-primary">
                                {career.title}
                            </p>

                            {career.is_target_career && (
                                <span className="rounded-full bg-success-light px-2 py-0.5 text-[10px] font-semibold text-success">
                                    Current Target
                                </span>
                            )}
                        </div>

                        <p className="mt-1 text-xs font-medium text-text-muted">
                            {career.category}
                        </p>
                    </div>
                </div>

                <div className="shrink-0 text-right">
                    <p className="text-2xl font-bold text-primary">
                        {career.match_percentage}%
                    </p>

                    <p className="text-[10px] font-medium uppercase tracking-wide text-text-muted">
                        match
                    </p>
                </div>
            </div>

            <p className="mt-4 text-sm leading-6 text-text-secondary">
                {career.description}
            </p>

            <div className="mt-5">
                <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-medium text-text-muted">
                        Profile alignment
                    </span>

                    <span className="text-xs font-semibold text-primary">
                        {career.match_percentage}%
                    </span>
                </div>

                <ProgressBar value={career.match_percentage} />
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
                {career.required_skills.map((skill) => (
                    <span
                        key={skill}
                        className="rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium text-text-secondary"
                    >
                        {skill}
                    </span>
                ))}
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
                <span className="text-xs text-text-muted">
                    Typical focus: {career.typical_timeline}
                </span>

                <span className="text-xs font-semibold text-success">
                    {career.demand_level} demand
                </span>
            </div>
        </button>
    );
}

function SelectedCareerDetails({
    career,
    updatingTarget,
    onSetTarget,
}: {
    career: CareerRecommendationItem;
    updatingTarget: boolean;
    onSetTarget: (slug: string) => void;
}) {
    return (
        <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-primary-light px-3 py-1 text-xs font-semibold text-primary">
                            SELECTED PATH
                        </span>

                        {career.is_target_career && (
                            <span className="rounded-full bg-success-light px-3 py-1 text-xs font-semibold text-success">
                                ACTIVE TARGET
                            </span>
                        )}
                    </div>

                    <h2 className="mt-3 text-2xl font-bold text-text-primary">
                        {career.title}
                    </h2>

                    <p className="mt-2 max-w-2xl text-sm leading-6 text-text-secondary">
                        {career.description}
                    </p>
                </div>

                <div className="flex flex-wrap gap-3">
                    {!career.is_target_career && (
                        <button
                            type="button"
                            disabled={updatingTarget}
                            onClick={() => onSetTarget(career.slug)}
                            className="inline-flex shrink-0 items-center justify-center rounded-xl border border-primary bg-white px-4 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-primary-light disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {updatingTarget
                                ? "Updating target..."
                                : "Set as Target Career"}
                        </button>
                    )}

                    <Link
                        href="/roadmap"
                        className="inline-flex shrink-0 items-center justify-center rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-primary-dark hover:shadow-md"
                    >
                        Build My Roadmap
                        <span className="ml-2">→</span>
                    </Link>
                </div>
            </div>

            <div className="mt-6 grid gap-4 border-t border-border pt-6 sm:grid-cols-3">
                <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs font-medium text-text-muted">
                        Profile Match
                    </p>

                    <p className="mt-1 text-2xl font-bold text-text-primary">
                        {career.match_percentage}%
                    </p>

                    <p className="mt-1 text-xs text-text-muted">
                        Skills {career.skill_match_score}% • Interests{" "}
                        {career.interest_match_score}%
                    </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs font-medium text-text-muted">
                        Skills Matched
                    </p>

                    <p className="mt-1 text-2xl font-bold text-text-primary">
                        {career.matched_skills_count} / {career.total_required_skills}
                    </p>

                    <p className="mt-1 text-xs text-text-muted">
                        Core skills already in your profile
                    </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs font-medium text-text-muted">
                        Suggested Timeline
                    </p>

                    <p className="mt-1 text-lg font-bold text-text-primary">
                        {career.typical_timeline}
                    </p>

                    <p className="mt-1 text-xs text-text-muted">
                        Demand: {career.demand_level}
                    </p>
                </div>
            </div>

            <div className="mt-6">
                <h3 className="text-sm font-bold text-text-primary">
                    Skills you&apos;ll work on
                </h3>

                <div className="mt-3 flex flex-wrap gap-2">
                    {career.required_skills.map((skill) => (
                        <span
                            key={skill}
                            className="rounded-lg border border-border bg-white px-3 py-2 text-xs font-medium text-text-secondary"
                        >
                            {skill}
                        </span>
                    ))}
                </div>
            </div>
        </section>
    );
}

function WhyThisPath({ reasons }: { reasons: CareerReasonItem[] }) {
    const iconForKind: Record<
        CareerReasonKind,
        { symbol: string; classes: string }
    > = {
        strength: {
            symbol: "✓",
            classes: "bg-success-light text-success",
        },
        opportunity: {
            symbol: "→",
            classes: "bg-primary-light text-primary",
        },
        growth: {
            symbol: "✦",
            classes: "bg-ai-light text-ai",
        },
    };

    return (
        <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                Why this path?
            </p>

            <h2 className="mt-2 text-xl font-bold text-text-primary">
                Personalized alignment breakdown
            </h2>

            <div className="mt-5 space-y-4">
                {reasons.map((reason, index) => {
                    const style = iconForKind[reason.kind];
                    return (
                        <div key={`${reason.title}-${index}`} className="flex gap-3">
                            <span
                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${style.classes}`}
                            >
                                {style.symbol}
                            </span>

                            <div>
                                <p className="text-sm font-semibold text-text-primary">
                                    {reason.title}
                                </p>

                                <p className="mt-1 text-xs leading-5 text-text-muted">
                                    {reason.detail}
                                </p>
                            </div>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}

function SkillSnapshot({
    skills,
    careerSlug,
}: {
    skills: CareerSkillSnapshotItem[];
    careerSlug: string;
}) {
    return (
        <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-start justify-between gap-4">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                        Skill Snapshot
                    </p>

                    <h2 className="mt-2 text-xl font-bold text-text-primary">
                        What to improve next
                    </h2>
                </div>

                <Link
                    href={`/skill-gap?career_slug=${encodeURIComponent(careerSlug)}`}
                    className="hidden text-sm font-semibold text-primary hover:text-primary-dark sm:block"
                >
                    Full analysis →
                </Link>
            </div>

            <div className="mt-5 space-y-5">
                {skills.map((skill) => (
                    <div key={skill.skill_id}>
                        <div className="mb-2 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2">
                                <span className="text-sm font-semibold text-text-primary">
                                    {skill.name}
                                </span>

                                <span
                                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${skill.priority === "High"
                                        ? "bg-danger-light text-danger"
                                        : skill.priority === "Medium"
                                            ? "bg-warning-light text-warning"
                                            : "bg-success-light text-success"
                                        }`}
                                >
                                    {skill.priority}
                                </span>
                            </div>

                            <span className="text-xs text-text-muted">
                                {skill.current_proficiency}/{skill.required_proficiency}
                            </span>
                        </div>

                        <ProgressBar value={skill.readiness_percentage} />
                    </div>
                ))}
            </div>

            <Link
                href={`/skill-gap?career_slug=${encodeURIComponent(careerSlug)}`}
                className="mt-6 inline-flex text-sm font-semibold text-primary hover:text-primary-dark sm:hidden"
            >
                View full skill gap analysis →
            </Link>
        </section>
    );
}

export default function CareerPage() {
    const router = useRouter();
    const { isAuthenticated, isLoading: authLoading } = useAuth();

    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [loading, setLoading] = useState(true);
    const [updatingTarget, setUpdatingTarget] = useState(false);
    const [data, setData] = useState<CareerRecommendationsResponse | null>(null);
    const [selectedSlug, setSelectedSlug] = useState<string>("");
    const [feedback, setFeedback] = useState<{
        type: "success" | "error";
        text: string;
    } | null>(null);

    const loadRecommendations = useCallback(async () => {
        const res = await api.get<CareerRecommendationsResponse>(
            "/api/v1/careers/recommendations",
        );
        setData(res);
        setSelectedSlug((prev) => {
            if (prev && res.recommendations.some((r) => r.slug === prev)) {
                return prev;
            }
            const target = res.recommendations.find((r) => r.is_target_career);
            return target?.slug ?? res.recommendations[0]?.slug ?? "";
        });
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
                await loadRecommendations();
            } catch (err) {
                if (cancelled) {
                    return;
                }
                if (err instanceof ApiError) {
                    if (err.status === 401) {
                        router.replace("/login");
                        return;
                    }
                    if (err.status === 404) {
                        router.replace("/onboarding");
                        return;
                    }
                    setFeedback({ type: "error", text: err.message });
                } else {
                    setFeedback({
                        type: "error",
                        text: "Unable to load career recommendations.",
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
    }, [authLoading, isAuthenticated, loadRecommendations, router]);

    const handleSetTargetCareer = async (slug: string) => {
        setFeedback(null);
        setUpdatingTarget(true);
        try {
            const res = await api.put<SelectTargetCareerResponse>(
                "/api/v1/careers/target",
                { career_slug: slug },
            );
            await loadRecommendations();
            setSelectedSlug(res.selected_role.slug);
            setFeedback({
                type: "success",
                text: `Target career updated to ${res.target_career}.`,
            });
        } catch (err) {
            setFeedback({
                type: "error",
                text:
                    err instanceof ApiError
                        ? err.message
                        : "Could not update your target career.",
            });
        } finally {
            setUpdatingTarget(false);
        }
    };

    if (authLoading || loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-background px-4">
                <p className="text-sm font-medium text-text-secondary">
                    Analyzing career matches for your profile...
                </p>
            </div>
        );
    }

    const recommendations = data?.recommendations ?? [];
    const selectedCareer =
        recommendations.find((c) => c.slug === selectedSlug) ??
        recommendations[0];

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
                        <CareerHeader />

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

                        {data && selectedCareer && (
                            <div className="mt-8 space-y-6">
                                <CurrentGoalCard goal={data.current_goal} />

                                <section>
                                    <div className="mb-4">
                                        <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                                            Recommended Career Paths
                                        </p>

                                        <div className="mt-1 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                                            <h2 className="text-xl font-bold text-text-primary">
                                                Paths ranked for your profile ({data.total})
                                            </h2>

                                            <p className="text-xs text-text-muted">
                                                Select a path to inspect details or switch target.
                                            </p>
                                        </div>
                                    </div>

                                    <div className="grid gap-4 md:grid-cols-2">
                                        {recommendations.map((career) => (
                                            <CareerCard
                                                key={career.slug}
                                                career={career}
                                                selected={career.slug === selectedCareer.slug}
                                                onSelect={() => setSelectedSlug(career.slug)}
                                            />
                                        ))}
                                    </div>
                                </section>

                                <SelectedCareerDetails
                                    career={selectedCareer}
                                    updatingTarget={updatingTarget}
                                    onSetTarget={(slug) => void handleSetTargetCareer(slug)}
                                />

                                <div className="grid gap-6 lg:grid-cols-2">
                                    <WhyThisPath reasons={selectedCareer.reasons} />
                                    <SkillSnapshot
                                        skills={selectedCareer.skill_snapshot}
                                        careerSlug={selectedCareer.slug}
                                    />
                                </div>

                                <section className="rounded-2xl border border-primary/20 bg-primary-light p-5 sm:p-6">
                                    <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                                        <div>
                                            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                                                Ready for the next step?
                                            </p>

                                            <h2 className="mt-2 text-xl font-bold text-text-primary">
                                                Turn this career direction into a plan.
                                            </h2>

                                            <p className="mt-1 max-w-2xl text-sm leading-6 text-text-secondary">
                                                Build a personalized roadmap around the skills you need
                                                most, then track your progress as you learn.
                                            </p>
                                        </div>

                                        <Link
                                            href="/roadmap"
                                            className="inline-flex shrink-0 items-center justify-center rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-primary-dark hover:shadow-md"
                                        >
                                            Build My Roadmap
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