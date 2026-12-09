"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { useAuth } from "@/context/AuthContext";
import { ApiError, api } from "@/lib/api";

type ScenarioId = "current" | "steady" | "focused";
type SkillPriority = "High" | "Medium" | "Low";

interface CareerTwinScenario {
    id: ScenarioId;
    title: string;
    subtitle: string;
    projected_score: number;
    score_delta: number;
    improvement_label: string;
    timeline_weeks: number;
    timeline_label: string;
    description: string;
    assumptions: string[];
    projected_skill_readiness: number;
    projected_roadmap_progress: number;
    projected_consistency_score: number;
}

interface CareerTwinSkillProjection {
    skill_id: number;
    name: string;
    priority: SkillPriority;
    current_level: number;
    required_level: number;
    steady_level: number;
    focused_level: number;
    steady_delta: number;
    focused_delta: number;
}

interface CareerTwinGrowthFactor {
    number: string;
    title: string;
    weight_percentage: number;
    current_score: number;
    description: string;
}

interface CareerTwinResponse {
    career_slug: string;
    career_title: string;
    current_score: number;
    daily_learning_time: string;
    daily_learning_minutes: number;
    default_scenario_id: ScenarioId;
    scenarios: CareerTwinScenario[];
    skill_projections: CareerTwinSkillProjection[];
    growth_factors: CareerTwinGrowthFactor[];
    disclaimer: string;
}

interface CustomSkillProjectionItem {
    skill_id: number;
    name: string;
    priority: SkillPriority;
    current_level: number;
    required_level: number;
    projected_level: number;
    level_delta: number;
}

interface CareerTwinSimulateResponse {
    career_slug: string;
    career_title: string;
    current_score: number;
    projected_score: number;
    score_delta: number;
    improvement_label: string;
    horizon_weeks: number;
    timeline_label: string;
    daily_learning_minutes: number;
    consistency_percentage: number;
    projected_skill_readiness: number;
    projected_roadmap_progress: number;
    projected_consistency_score: number;
    assumptions: string[];
    skill_projections: CustomSkillProjectionItem[];
    disclaimer: string;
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

const careerPreviewOptions = [
    { slug: "", label: "Current Target Career" },
    { slug: "software-engineer", label: "Software Engineer" },
    { slug: "data-engineer", label: "Data Engineer" },
    { slug: "data-analyst", label: "Data Analyst" },
    { slug: "ai-ml-engineer", label: "AI / ML Engineer" },
    { slug: "cloud-engineer", label: "Cloud Engineer" },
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

                    <nav className="space-y-1" aria-label="Career Twin navigation">
                        {navigationItems.map((item) => {
                            const isActive = item.href === "/career-twin";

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
        <div className="relative h-36 w-36 shrink-0">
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
                <span className="text-[10px] font-medium uppercase tracking-wider text-text-muted">
                    Readiness
                </span>
            </div>
        </div>
    );
}

function ScenarioCard({
    scenario,
    selected,
    onSelect,
}: {
    scenario: CareerTwinScenario;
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
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h3 className="text-base font-bold text-text-primary">
                        {scenario.title}
                    </h3>

                    <p className="mt-1 text-xs leading-5 text-text-muted">
                        {scenario.subtitle}
                    </p>
                </div>

                {selected && (
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">
                        ✓
                    </span>
                )}
            </div>

            <div className="mt-5 flex items-end gap-2">
                <span className="text-4xl font-bold tracking-tight text-text-primary">
                    {scenario.projected_score}
                </span>

                <span className="pb-1 text-xs text-text-muted">/ 100</span>
            </div>

            <div className="mt-3 flex items-center justify-between">
                <span className="text-xs text-text-muted">Potential change</span>

                <span
                    className={`text-xs font-bold ${scenario.score_delta === 0
                        ? "text-text-muted"
                        : "text-success"
                        }`}
                >
                    {scenario.improvement_label}
                </span>
            </div>

            <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${scenario.projected_score}%` }}
                />
            </div>

            <div className="mt-4 flex items-center justify-between text-xs">
                <span className="text-text-muted">Time horizon</span>

                <span className="font-semibold text-text-secondary">
                    {scenario.timeline_label}
                </span>
            </div>
        </button>
    );
}

function ScenarioDetails({
    scenario,
    careerTitle,
}: {
    scenario: CareerTwinScenario;
    careerTitle: string;
}) {
    return (
        <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                        Selected Scenario
                    </p>

                    <h2 className="mt-2 text-xl font-bold text-text-primary">
                        {scenario.title}
                    </h2>

                    <p className="mt-2 max-w-2xl text-sm leading-6 text-text-secondary">
                        {scenario.description}
                    </p>
                </div>

                <div className="rounded-xl bg-primary-light px-4 py-3 text-center">
                    <p className="text-2xl font-bold text-primary">
                        {scenario.projected_score}
                    </p>

                    <p className="text-[10px] font-semibold uppercase tracking-wider text-primary">
                        Projected Score
                    </p>
                </div>
            </div>

            <div className="mt-6 grid gap-3 md:grid-cols-4">
                <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs text-text-muted">Time horizon</p>
                    <p className="mt-1 text-sm font-bold text-text-primary">
                        {scenario.timeline_label}
                    </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs text-text-muted">Score change</p>
                    <p className="mt-1 text-sm font-bold text-success">
                        {scenario.improvement_label} points
                    </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs text-text-muted">Projected Skills</p>
                    <p className="mt-1 text-sm font-bold text-text-primary">
                        {scenario.projected_skill_readiness}%
                    </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                    <p className="text-xs text-text-muted">Target career</p>
                    <p className="mt-1 text-sm font-bold text-text-primary">
                        {careerTitle}
                    </p>
                </div>
            </div>

            <div className="mt-6 border-t border-border pt-5">
                <h3 className="text-sm font-bold text-text-primary">
                    Simulation assumptions
                </h3>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {scenario.assumptions.map((assumption) => (
                        <div
                            key={assumption}
                            className="flex items-start gap-3 rounded-xl border border-border p-3"
                        >
                            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary-light text-xs font-bold text-primary">
                                ✓
                            </span>

                            <p className="text-xs leading-5 text-text-secondary">
                                {assumption}
                            </p>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}

function SkillProjection({
    skills,
    selectedScenario,
}: {
    skills: CareerTwinSkillProjection[];
    selectedScenario: ScenarioId;
}) {
    const getProjected = (skill: CareerTwinSkillProjection) => {
        if (selectedScenario === "focused") {
            return skill.focused_level;
        }
        if (selectedScenario === "steady") {
            return skill.steady_level;
        }
        return skill.current_level;
    };

    return (
        <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
            <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                    Skill Projection
                </p>

                <h2 className="mt-2 text-xl font-bold text-text-primary">
                    How your skills could progress
                </h2>

                <p className="mt-1 text-sm leading-6 text-text-secondary">
                    Projected proficiency levels for your target career&apos;s core
                    skills under the selected scenario.
                </p>
            </div>

            <div className="mt-6 space-y-5">
                {skills.map((skill) => {
                    const projected = getProjected(skill);
                    const delta = projected - skill.current_level;

                    return (
                        <div key={skill.skill_id}>
                            <div className="mb-2 flex items-center justify-between">
                                <span className="text-sm font-semibold text-text-primary">
                                    {skill.name}
                                </span>

                                <span className="text-xs font-semibold text-primary">
                                    {projected}/5 (Req {skill.required_level}/5)
                                </span>
                            </div>

                            <div className="flex gap-1.5">
                                {[1, 2, 3, 4, 5].map((level) => (
                                    <div
                                        key={level}
                                        className={`h-2 flex-1 rounded-full ${level <= projected
                                            ? "bg-primary"
                                            : "bg-slate-100"
                                            }`}
                                    />
                                ))}
                            </div>

                            <div className="mt-2 flex items-center justify-between text-[10px] text-text-muted">
                                <span>Current: {skill.current_level}/5</span>

                                <span>
                                    {delta > 0
                                        ? `+${delta} level${delta > 1 ? "s" : ""}`
                                        : "No change"}
                                </span>
                            </div>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}

function GrowthFactors({
    factors,
}: {
    factors: CareerTwinGrowthFactor[];
}) {
    return (
        <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
            <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                    Growth Factors
                </p>

                <h2 className="mt-2 text-xl font-bold text-text-primary">
                    What influences your Orbit Score?
                </h2>
            </div>

            <div className="mt-6 space-y-4">
                {factors.map((factor) => (
                    <div key={factor.number} className="flex gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ai-light text-[10px] font-bold text-ai">
                            {factor.number}
                        </span>

                        <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                                <h3 className="text-sm font-semibold text-text-primary">
                                    {factor.title}
                                </h3>

                                <span className="text-[11px] font-semibold text-primary">
                                    {factor.weight_percentage}% weight • {factor.current_score}%
                                </span>
                            </div>

                            <p className="mt-1 text-xs leading-5 text-text-secondary">
                                {factor.description}
                            </p>
                        </div>
                    </div>
                ))}
            </div>
        </section>
    );
}

export default function CareerTwinPage() {
    const router = useRouter();
    const { isAuthenticated, isLoading: authLoading } = useAuth();

    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [data, setData] = useState<CareerTwinResponse | null>(null);
    const [selectedScenarioId, setSelectedScenarioId] =
        useState<ScenarioId>("steady");

    // Custom What-If Simulator state
    const [simCareerSlug, setSimCareerSlug] = useState("");
    const [simMinutes, setSimMinutes] = useState(120);
    const [simWeeks, setSimWeeks] = useState(12);
    const [simConsistency, setSimConsistency] = useState(80);
    const [simulating, setSimulating] = useState(false);
    const [simError, setSimError] = useState<string | null>(null);
    const [simResult, setSimResult] =
        useState<CareerTwinSimulateResponse | null>(null);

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

        async function loadCareerTwin() {
            try {
                const res = await api.get<CareerTwinResponse>(
                    "/api/v1/career-twin",
                );
                if (!cancelled) {
                    setData(res);
                    setSelectedScenarioId(res.default_scenario_id);
                    setSimMinutes(
                        Math.min(Math.max(res.daily_learning_minutes, 30), 240),
                    );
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
                    setError("Unable to load Career Twin simulation.");
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        void loadCareerTwin();

        return () => {
            cancelled = true;
        };
    }, [authLoading, isAuthenticated, router]);

    const handleRunSimulation = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSimError(null);
        setSimulating(true);
        try {
            const payload: Record<string, unknown> = {
                daily_learning_minutes: simMinutes,
                horizon_weeks: simWeeks,
                consistency_percentage: simConsistency,
            };
            if (simCareerSlug) {
                payload.career_slug = simCareerSlug;
            }
            const res = await api.post<CareerTwinSimulateResponse>(
                "/api/v1/career-twin/simulate",
                payload,
            );
            setSimResult(res);
        } catch (err) {
            setSimError(
                err instanceof ApiError
                    ? err.message
                    : "Unable to run custom simulation.",
            );
        } finally {
            setSimulating(false);
        }
    };

    if (authLoading || loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-background px-4">
                <p className="text-sm font-medium text-text-secondary">
                    Building your Career Twin scenarios...
                </p>
            </div>
        );
    }

    const selectedScenario =
        data?.scenarios.find((s) => s.id === selectedScenarioId) ??
        data?.scenarios[1] ??
        data?.scenarios[0];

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
                                <p className="text-sm font-medium text-ai">
                                    Career Twin
                                </p>

                                <h1 className="mt-1 text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
                                    See where your career journey could lead.
                                </h1>

                                <p className="mt-2 max-w-2xl text-sm leading-6 text-text-secondary sm:text-base">
                                    Explore live growth scenarios and run custom what-if
                                    simulations using your actual profile, skill gaps, and
                                    study pace.
                                </p>
                            </div>

                            <span className="w-fit rounded-full bg-ai-light px-3 py-1.5 text-xs font-semibold text-ai">
                                LIVE SIMULATION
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

                        {data && selectedScenario && (
                            <div className="mt-8 space-y-6">
                                {/* Current Career Twin Hero */}
                                <section className="rounded-2xl border border-ai/20 bg-ai-light/50 p-5 sm:p-6">
                                    <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                                        <div className="flex items-center gap-5">
                                            <ScoreRing score={data.current_score} />

                                            <div>
                                                <p className="text-xs font-semibold uppercase tracking-wider text-ai">
                                                    Current Career Twin
                                                </p>

                                                <h2 className="mt-2 text-xl font-bold text-text-primary">
                                                    {data.career_title}
                                                </h2>

                                                <p className="mt-1 max-w-xl text-sm leading-6 text-text-secondary">
                                                    Baseline study pace:{" "}
                                                    <span className="font-semibold text-text-primary">
                                                        {data.daily_learning_time}
                                                    </span>{" "}
                                                    ({data.daily_learning_minutes} min/day). Your
                                                    live readiness score anchors the projections
                                                    below.
                                                </p>
                                            </div>
                                        </div>

                                        <div className="rounded-xl border border-ai/10 bg-white p-4 lg:max-w-sm">
                                            <p className="text-xs font-semibold text-text-primary">
                                                What is Career Twin?
                                            </p>

                                            <p className="mt-2 text-xs leading-5 text-text-secondary">
                                                A deterministic scenario model showing how your
                                                Orbit Score responds to consistent weekly
                                                practice and roadmap completion.
                                            </p>
                                        </div>
                                    </div>
                                </section>

                                {/* 3 Built-In Scenarios */}
                                <section>
                                    <div className="mb-4">
                                        <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                                            Growth Scenarios
                                        </p>

                                        <h2 className="mt-1 text-xl font-bold text-text-primary">
                                            Explore different futures
                                        </h2>

                                        <p className="mt-1 text-sm leading-6 text-text-secondary">
                                            Select a scenario to inspect its assumptions and
                                            projected skill levels.
                                        </p>
                                    </div>

                                    <div className="grid gap-4 md:grid-cols-3">
                                        {data.scenarios.map((scenario) => (
                                            <ScenarioCard
                                                key={scenario.id}
                                                scenario={scenario}
                                                selected={
                                                    scenario.id === selectedScenario.id
                                                }
                                                onSelect={() =>
                                                    setSelectedScenarioId(scenario.id)
                                                }
                                            />
                                        ))}
                                    </div>
                                </section>

                                <ScenarioDetails
                                    scenario={selectedScenario}
                                    careerTitle={data.career_title}
                                />

                                <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
                                    <SkillProjection
                                        skills={data.skill_projections}
                                        selectedScenario={selectedScenario.id}
                                    />

                                    <GrowthFactors factors={data.growth_factors} />
                                </div>

                                {/* Custom What-If Simulator */}
                                <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
                                    <div>
                                        <p className="text-xs font-semibold uppercase tracking-wider text-ai">
                                            Custom What-If Simulator
                                        </p>

                                        <h2 className="mt-2 text-xl font-bold text-text-primary">
                                            Test your own study plan or career switch
                                        </h2>

                                        <p className="mt-1 text-sm leading-6 text-text-secondary">
                                            Adjust daily minutes, time horizon, consistency, or
                                            preview another career role without changing your
                                            saved profile.
                                        </p>
                                    </div>

                                    <form
                                        onSubmit={(e) => void handleRunSimulation(e)}
                                        className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-4"
                                    >
                                        <div>
                                            <label
                                                htmlFor="sim-career"
                                                className="mb-2 block text-xs font-semibold text-text-primary"
                                            >
                                                Career Role
                                            </label>

                                            <select
                                                id="sim-career"
                                                value={simCareerSlug}
                                                onChange={(e) =>
                                                    setSimCareerSlug(e.target.value)
                                                }
                                                className="h-11 w-full rounded-xl border border-border bg-white px-3 text-xs font-medium text-text-primary outline-none focus:border-primary"
                                            >
                                                {careerPreviewOptions.map((opt) => (
                                                    <option key={opt.slug} value={opt.slug}>
                                                        {opt.label}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        <div>
                                            <label
                                                htmlFor="sim-minutes"
                                                className="mb-2 flex justify-between text-xs font-semibold text-text-primary"
                                            >
                                                <span>Daily Study</span>
                                                <span className="text-primary">
                                                    {simMinutes} min
                                                </span>
                                            </label>

                                            <input
                                                id="sim-minutes"
                                                type="range"
                                                min={15}
                                                max={240}
                                                step={15}
                                                value={simMinutes}
                                                onChange={(e) =>
                                                    setSimMinutes(Number(e.target.value))
                                                }
                                                className="mt-2 w-full accent-primary"
                                            />
                                        </div>

                                        <div>
                                            <label
                                                htmlFor="sim-weeks"
                                                className="mb-2 flex justify-between text-xs font-semibold text-text-primary"
                                            >
                                                <span>Horizon</span>
                                                <span className="text-primary">
                                                    {simWeeks} weeks
                                                </span>
                                            </label>

                                            <input
                                                id="sim-weeks"
                                                type="range"
                                                min={1}
                                                max={24}
                                                step={1}
                                                value={simWeeks}
                                                onChange={(e) =>
                                                    setSimWeeks(Number(e.target.value))
                                                }
                                                className="mt-2 w-full accent-primary"
                                            />
                                        </div>

                                        <div>
                                            <label
                                                htmlFor="sim-consistency"
                                                className="mb-2 flex justify-between text-xs font-semibold text-text-primary"
                                            >
                                                <span>Consistency</span>
                                                <span className="text-primary">
                                                    {simConsistency}%
                                                </span>
                                            </label>

                                            <input
                                                id="sim-consistency"
                                                type="range"
                                                min={10}
                                                max={100}
                                                step={5}
                                                value={simConsistency}
                                                onChange={(e) =>
                                                    setSimConsistency(Number(e.target.value))
                                                }
                                                className="mt-2 w-full accent-primary"
                                            />
                                        </div>

                                        <div className="md:col-span-2 lg:col-span-4">
                                            <button
                                                type="submit"
                                                disabled={simulating}
                                                className="inline-flex items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-60"
                                            >
                                                {simulating
                                                    ? "Simulating..."
                                                    : "Run Custom Simulation"}
                                            </button>
                                        </div>
                                    </form>

                                    {simError && (
                                        <p className="mt-4 text-xs font-medium text-danger">
                                            {simError}
                                        </p>
                                    )}

                                    {simResult && (
                                        <div className="mt-6 rounded-xl border border-primary/20 bg-primary-light/30 p-5">
                                            <div className="flex flex-wrap items-center justify-between gap-4">
                                                <div>
                                                    <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                                                        Simulation Result — {simResult.career_title}
                                                    </p>
                                                    <p className="mt-1 text-sm text-text-secondary">
                                                        {simResult.timeline_label} at{" "}
                                                        {simResult.daily_learning_minutes} min/day (
                                                        {simResult.consistency_percentage}% consistency)
                                                    </p>
                                                </div>

                                                <div className="flex items-center gap-3">
                                                    <span className="text-2xl font-bold text-text-primary">
                                                        {simResult.current_score} →{" "}
                                                        <span className="text-primary">
                                                            {simResult.projected_score}
                                                        </span>
                                                    </span>

                                                    <span className="rounded-full bg-success-light px-2.5 py-1 text-xs font-bold text-success">
                                                        {simResult.improvement_label} pts
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </section>

                                {/* CTA */}
                                <section className="rounded-2xl border border-primary/20 bg-primary-light p-5 sm:p-6">
                                    <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                                        <div>
                                            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                                                Turn simulation into action
                                            </p>

                                            <h2 className="mt-2 text-xl font-bold text-text-primary">
                                                Your next improvement starts with today&apos;s
                                                work.
                                            </h2>

                                            <p className="mt-1 max-w-2xl text-sm leading-6 text-text-secondary">
                                                Follow your roadmap and complete your daily
                                                missions to steadily improve the skills that
                                                matter for your target career.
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

                                {/* Disclaimer */}
                                <div className="rounded-xl border border-border bg-slate-50 px-4 py-3">
                                    <p className="text-[11px] leading-5 text-text-muted">
                                        {data.disclaimer}
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                </main>
            </div>
        </div>
    );
}