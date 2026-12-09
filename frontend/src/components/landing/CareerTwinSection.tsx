"use client";

import { useState } from "react";

type ScenarioId = "current" | "consistent" | "accelerated";

interface Scenario {
    id: ScenarioId;
    number: string;
    title: string;
    subtitle: string;
    score: number;
    timeline: string;
    description: string;
    improvements: string[];
}

const scenarios: Scenario[] = [
    {
        id: "current",
        number: "01",
        title: "Current Trajectory",
        subtitle: "Continue at your current pace",
        score: 72,
        timeline: "Example: 3 months",
        description:
            "Shows how your career-readiness profile could evolve if your current learning pace and activity level remain similar.",
        improvements: [
            "Maintain current learning consistency",
            "Continue building practical experience",
            "Gradually close high-priority skill gaps",
        ],
    },
    {
        id: "consistent",
        number: "02",
        title: "Consistent Growth",
        subtitle: "Follow your roadmap regularly",
        score: 82,
        timeline: "Example: 3 months",
        description:
            "Illustrates a possible improvement path when you consistently complete roadmap activities and work on priority gaps.",
        improvements: [
            "Complete planned weekly learning tasks",
            "Practice priority skills consistently",
            "Build at least one practical project",
        ],
    },
    {
        id: "accelerated",
        number: "03",
        title: "Focused Growth",
        subtitle: "Increase learning and project activity",
        score: 90,
        timeline: "Example: 3 months",
        description:
            "Illustrates a more intensive scenario with higher learning consistency, practical work, and focused skill development.",
        improvements: [
            "Increase focused practice time",
            "Complete multiple practical projects",
            "Target remaining high-impact skill gaps",
        ],
    },
];

export default function CareerTwinSection() {
    const [activeScenario, setActiveScenario] =
        useState<ScenarioId>("consistent");

    const selectedScenario =
        scenarios.find(
            (scenario) => scenario.id === activeScenario,
        ) ?? scenarios[1];

    return (
        <section
            id="career-twin"
            className="relative overflow-hidden bg-background py-20 sm:py-24 lg:py-28"
        >
            {/* =========================================
          Background Decoration
          ========================================= */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-0 h-[500px] w-[700px] -translate-x-1/2 rounded-full bg-ai-light/25 blur-3xl"
            />

            <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 right-0 h-72 w-72 rounded-full bg-primary-light/30 blur-3xl"
            />

            <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                {/* =========================================
            Section Header
            ========================================= */}
                <div className="mx-auto max-w-3xl text-center">
                    <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-ai/20 bg-ai-light px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wide text-ai sm:text-sm">
                        <span
                            aria-hidden="true"
                            className="h-1.5 w-1.5 rounded-full bg-ai"
                        />

                        Career Twin™
                    </div>

                    <h2 className="text-3xl font-bold leading-tight tracking-tight text-text-primary sm:text-4xl lg:text-5xl">
                        See Where Your{" "}
                        <span className="text-primary">Journey Could Go.</span>
                    </h2>

                    <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-text-secondary sm:text-lg sm:leading-8">
                        Explore different growth scenarios and understand how
                        consistent learning, projects, and skill development
                        could change your career-readiness profile.
                    </p>
                </div>

                {/* =========================================
            Career Twin Preview
            ========================================= */}
                <div className="mx-auto mt-12 max-w-6xl sm:mt-14">
                    <div className="overflow-hidden rounded-3xl border border-border bg-white shadow-sm">
                        {/* =====================================
                Preview Header
                ===================================== */}
                        <div className="border-b border-border px-5 py-5 sm:px-7 sm:py-6">
                            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                                        Future Readiness Simulation
                                    </p>

                                    <h3 className="mt-1 text-lg font-bold tracking-tight text-text-primary sm:text-xl">
                                        Software Engineer Career Twin
                                    </h3>
                                </div>

                                <div className="self-start rounded-xl border border-warning/25 bg-warning-light px-3.5 py-2 sm:self-auto">
                                    <div className="flex items-center gap-2">
                                        <span
                                            aria-hidden="true"
                                            className="h-2 w-2 rounded-full bg-warning"
                                        />

                                        <span className="text-[10px] font-bold uppercase tracking-wider text-warning sm:text-xs">
                                            Example / Demo Data
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Demo Explanation */}
                            <div className="mt-5 rounded-2xl border border-warning/20 bg-warning-light/40 px-4 py-3">
                                <p className="text-xs leading-5 text-text-secondary sm:text-sm sm:leading-6">
                                    <span className="font-semibold text-text-primary">
                                        Illustrative simulation:
                                    </span>{" "}
                                    These scenarios are examples only. They do not
                                    predict employment, salary, interviews, or job
                                    outcomes. Actual projections will use your own
                                    profile, progress, and defined assumptions.
                                </p>
                            </div>
                        </div>

                        {/* =====================================
                Scenario Navigation
                ===================================== */}
                        <div className="border-b border-border bg-background px-4 py-4 sm:px-7">
                            <div className="grid gap-2 sm:grid-cols-3">
                                {scenarios.map((scenario) => {
                                    const isActive =
                                        activeScenario === scenario.id;

                                    return (
                                        <button
                                            key={scenario.id}
                                            type="button"
                                            onClick={() =>
                                                setActiveScenario(scenario.id)
                                            }
                                            aria-pressed={isActive}
                                            className={`rounded-2xl border p-4 text-left outline-none transition-all duration-300 focus-visible:ring-2 focus-visible:ring-primary/30 ${isActive
                                                    ? "border-primary/25 bg-white shadow-sm"
                                                    : "border-transparent bg-transparent hover:border-border hover:bg-white"
                                                }`}
                                        >
                                            <div className="flex items-center justify-between gap-3">
                                                <span
                                                    className={`text-xs font-bold ${isActive
                                                            ? "text-primary"
                                                            : "text-text-muted"
                                                        }`}
                                                >
                                                    {scenario.number}
                                                </span>

                                                <span
                                                    className={`h-2 w-2 rounded-full ${isActive
                                                            ? "bg-primary"
                                                            : "bg-border"
                                                        }`}
                                                />
                                            </div>

                                            <p className="mt-3 text-sm font-semibold text-text-primary">
                                                {scenario.title}
                                            </p>

                                            <p className="mt-1 text-xs leading-5 text-text-muted">
                                                {scenario.subtitle}
                                            </p>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* =====================================
                Main Simulation
                ===================================== */}
                        <div className="grid lg:grid-cols-[0.9fr_1.1fr]">
                            {/* Score Side */}
                            <div className="border-b border-border p-6 sm:p-8 lg:border-b-0 lg:border-r lg:p-10">
                                <div className="text-center">
                                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-text-muted">
                                        Example Readiness Projection
                                    </p>

                                    <div className="relative mx-auto mt-6 h-52 w-52 sm:h-60 sm:w-60">
                                        {/* Outer Ring */}
                                        <div
                                            aria-hidden="true"
                                            className="absolute inset-0 rounded-full border border-primary/10"
                                        />

                                        {/* Dashed Ring */}
                                        <div
                                            aria-hidden="true"
                                            className="absolute inset-3 rounded-full border border-dashed border-primary/20"
                                        />

                                        {/* Progress Background */}
                                        <div
                                            aria-hidden="true"
                                            className="absolute inset-6 rounded-full border-[10px] border-primary-light"
                                        />

                                        {/* Progress Arc */}
                                        <div
                                            aria-hidden="true"
                                            className="absolute inset-6 rounded-full border-[10px] border-transparent border-t-primary border-r-primary -rotate-[35deg]"
                                        />

                                        {/* Center */}
                                        <div className="absolute inset-[42px] flex flex-col items-center justify-center rounded-full border border-border bg-white shadow-sm sm:inset-[48px]">
                                            <span className="text-5xl font-bold tracking-tight text-text-primary sm:text-6xl">
                                                {selectedScenario.score}
                                            </span>

                                            <span className="mt-1 text-xs font-semibold uppercase tracking-wider text-text-muted">
                                                out of 100
                                            </span>
                                        </div>

                                        {/* Orbit Points */}
                                        <span
                                            aria-hidden="true"
                                            className="absolute left-1/2 top-0 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-primary"
                                        />

                                        <span
                                            aria-hidden="true"
                                            className="absolute bottom-3 right-5 h-2 w-2 rounded-full bg-ai"
                                        />

                                        <span
                                            aria-hidden="true"
                                            className="absolute bottom-12 left-1 h-2 w-2 rounded-full bg-accent"
                                        />
                                    </div>

                                    {/* Scenario Label */}
                                    <div className="mt-6">
                                        <span className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary-light px-3 py-1.5 text-xs font-semibold text-primary">
                                            <span className="h-1.5 w-1.5 rounded-full bg-primary" />

                                            {selectedScenario.title}
                                        </span>

                                        <p className="mt-3 text-xs font-medium text-text-muted">
                                            {selectedScenario.timeline}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Details Side */}
                            <div className="p-6 sm:p-8 lg:p-10">
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                                        Scenario Analysis
                                    </p>

                                    <h4 className="mt-1 text-xl font-bold tracking-tight text-text-primary sm:text-2xl">
                                        {selectedScenario.title}
                                    </h4>

                                    <p className="mt-4 text-sm leading-6 text-text-secondary">
                                        {selectedScenario.description}
                                    </p>
                                </div>

                                {/* Example Improvement */}
                                <div className="mt-7">
                                    <div className="flex items-center justify-between">
                                        <p className="text-sm font-bold text-text-primary">
                                            Example focus areas
                                        </p>

                                        <span className="text-xs font-medium text-text-muted">
                                            {selectedScenario.improvements.length} areas
                                        </span>
                                    </div>

                                    <div className="mt-4 space-y-3">
                                        {selectedScenario.improvements.map(
                                            (improvement, index) => (
                                                <div
                                                    key={improvement}
                                                    className="flex items-start gap-3 rounded-2xl border border-border bg-background p-4"
                                                >
                                                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-light text-[10px] font-bold text-primary">
                                                        {index + 1}
                                                    </span>

                                                    <p className="text-xs leading-5 text-text-muted">
                                                        {improvement}
                                                    </p>
                                                </div>
                                            ),
                                        )}
                                    </div>
                                </div>

                                {/* Assumptions */}
                                <div className="mt-6 rounded-2xl border border-border bg-background p-4">
                                    <div className="flex items-start gap-3">
                                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-light text-xs font-bold text-primary">
                                            i
                                        </span>

                                        <div>
                                            <p className="text-xs font-semibold text-text-secondary">
                                                What this means
                                            </p>

                                            <p className="mt-1 text-xs leading-5 text-text-muted">
                                                This simulation represents a possible
                                                change in your career-readiness profile
                                                under the selected scenario. It is not a
                                                prediction of whether you will get a job or
                                                achieve a specific career outcome.
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* =====================================
                Footer
                ===================================== */}
                        <div className="border-t border-border bg-background px-5 py-4 sm:px-7">
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                <p className="text-xs leading-5 text-text-muted">
                                    Your Career Twin becomes more meaningful as your
                                    profile and progress data grow.
                                </p>

                                <span className="shrink-0 text-xs font-semibold text-primary">
                                    Shape your next step →
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* =========================================
            Bottom Statement
            ========================================= */}
                <div className="mx-auto mt-14 max-w-2xl text-center sm:mt-16">
                    <div className="mx-auto mb-5 h-px w-16 bg-primary/20" />

                    <p className="text-base font-medium leading-7 text-text-secondary sm:text-lg">
                        Your future isn't a fixed prediction. It's a journey
                        shaped by the actions you take today.
                    </p>

                    <p className="mt-2 text-sm font-semibold text-primary">
                        Career Twin helps you explore what different paths could look like.
                    </p>
                </div>
            </div>
        </section>
    );
}