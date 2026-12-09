"use client";

import { useState } from "react";

interface ScoreFactor {
    label: string;
    value: number;
    description: string;
}

const scoreFactors: ScoreFactor[] = [
    {
        label: "Skill Coverage",
        value: 78,
        description:
            "How well your current skills cover the requirements of your target career.",
    },
    {
        label: "Project Experience",
        value: 64,
        description:
            "Your practical experience through projects and hands-on work.",
    },
    {
        label: "Learning Progress",
        value: 81,
        description:
            "Your consistency and progress across your learning journey.",
    },
    {
        label: "Goal Alignment",
        value: 72,
        description:
            "How closely your current direction and activities match your career goal.",
    },
];

export default function OrbitScoreSection() {
    const [activeFactor, setActiveFactor] =
        useState<string | null>(null);

    /*
     * IMPORTANT:
     * This score is only an illustrative value for the
     * landing-page product preview.
     *
     * The real Orbit Score will be calculated by the
     * backend using the user's actual profile and progress.
     */
    const exampleScore = 72;

    const toggleFactor = (label: string) => {
        setActiveFactor((current) =>
            current === label ? null : label,
        );
    };

    return (
        <section
            id="orbit-score"
            className="relative overflow-hidden bg-white py-20 sm:py-24 lg:py-28"
        >
            {/* =========================================
          Background Decoration
          ========================================= */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-0 h-[500px] w-[700px] -translate-x-1/2 rounded-full bg-primary-light/30 blur-3xl"
            />

            <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 right-0 h-72 w-72 rounded-full bg-ai-light/20 blur-3xl"
            />

            <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                {/* =========================================
            Section Header
            ========================================= */}
                <div className="mx-auto max-w-3xl text-center">
                    {/* Eyebrow */}
                    <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary-light px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wide text-primary sm:text-sm">
                        <span
                            aria-hidden="true"
                            className="h-1.5 w-1.5 rounded-full bg-primary"
                        />

                        Orbit Score™
                    </div>

                    {/* Heading */}
                    <h2 className="text-3xl font-bold leading-tight tracking-tight text-text-primary sm:text-4xl lg:text-5xl">
                        Know Where You{" "}
                        <span className="text-primary">Stand.</span>
                    </h2>

                    {/* Description */}
                    <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-text-secondary sm:text-lg sm:leading-8">
                        Get a clear view of your career readiness based on your
                        skills, projects, learning progress, and alignment with
                        your target career.
                    </p>
                </div>

                {/* =========================================
            Score Dashboard Preview
            ========================================= */}
                <div className="mx-auto mt-12 max-w-5xl sm:mt-14">
                    <div className="relative overflow-hidden rounded-3xl border border-border bg-background shadow-sm">
                        {/* =====================================
                Dashboard Top Bar
                ===================================== */}
                        <div className="flex items-center justify-between border-b border-border px-5 py-4 sm:px-7">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                                    Career Readiness
                                </p>

                                <p className="mt-1 text-sm font-semibold text-text-primary sm:text-base">
                                    Software Engineering
                                </p>
                            </div>

                            <div className="hidden items-center gap-2 rounded-full border border-primary/15 bg-primary-light px-3 py-1.5 text-xs font-semibold text-primary sm:flex">
                                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                                Current Snapshot
                            </div>
                        </div>

                        {/* =====================================
                Main Dashboard
                ===================================== */}
                        <div className="grid lg:grid-cols-[0.9fr_1.1fr]">
                            {/* ===================================
                  Score Visual
                  =================================== */}
                            <div className="flex items-center justify-center border-b border-border p-8 sm:p-10 lg:border-b-0 lg:border-r">
                                <div className="text-center">
                                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-text-muted">
                                        Example Orbit Score
                                    </p>

                                    {/* =================================
                      Score Circle
                      ================================= */}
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

                                        {/* Background Progress Ring */}
                                        <div
                                            aria-hidden="true"
                                            className="absolute inset-6 rounded-full border-[10px] border-primary-light"
                                        />

                                        {/* Example Progress Ring */}
                                        <div
                                            aria-hidden="true"
                                            className="absolute inset-6 rounded-full border-[10px] border-transparent border-t-primary border-r-primary -rotate-[35deg]"
                                        />

                                        {/* Inner Circle */}
                                        <div className="absolute inset-[42px] flex flex-col items-center justify-center rounded-full border border-border bg-white shadow-sm sm:inset-[48px]">
                                            <span className="text-5xl font-bold tracking-tight text-text-primary sm:text-6xl">
                                                {exampleScore}
                                            </span>

                                            <span className="mt-1 text-xs font-semibold uppercase tracking-wider text-text-muted">
                                                out of 100
                                            </span>
                                        </div>

                                        {/* Orbit Dots */}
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

                                    {/* =================================
                      Example Status
                      ================================= */}
                                    <div className="mt-6">
                                        <span className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary-light px-3 py-1.5 text-xs font-semibold text-primary">
                                            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                                            Illustrative Example
                                        </span>

                                        <p className="mx-auto mt-3 max-w-xs text-xs leading-5 text-text-muted">
                                            This is an illustrative example. Your actual
                                            score will be calculated from your own career
                                            profile and progress.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* ===================================
                  Score Breakdown
                  =================================== */}
                            <div className="p-6 sm:p-8 lg:p-10">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h3 className="text-lg font-bold text-text-primary sm:text-xl">
                                            Score Breakdown
                                        </h3>

                                        <p className="mt-1 text-sm text-text-muted">
                                            Understand what influences your readiness.
                                        </p>
                                    </div>

                                    <span className="hidden text-xs font-medium text-text-muted sm:block">
                                        4 factors
                                    </span>
                                </div>

                                {/* =================================
                    Factors
                    ================================= */}
                                <div className="mt-7 space-y-3">
                                    {scoreFactors.map((factor) => {
                                        const isActive =
                                            activeFactor === factor.label;

                                        return (
                                            <button
                                                key={factor.label}
                                                type="button"
                                                aria-expanded={isActive}
                                                onClick={() =>
                                                    toggleFactor(factor.label)
                                                }
                                                className={`w-full rounded-2xl border p-4 text-left outline-none transition-all duration-300 focus-visible:ring-2 focus-visible:ring-primary/30 ${isActive
                                                        ? "border-primary/20 bg-primary-light/40"
                                                        : "border-border bg-white hover:border-primary/15 hover:shadow-sm"
                                                    }`}
                                            >
                                                {/* Factor Header */}
                                                <div className="flex items-center justify-between gap-4">
                                                    <div className="min-w-0">
                                                        <p className="text-sm font-semibold text-text-primary">
                                                            {factor.label}
                                                        </p>

                                                        <div className="mt-3 h-1.5 w-full max-w-[220px] overflow-hidden rounded-full bg-primary-light sm:max-w-[280px]">
                                                            <div
                                                                className="h-full rounded-full bg-primary transition-all duration-700"
                                                                style={{
                                                                    width: `${factor.value}%`,
                                                                }}
                                                            />
                                                        </div>
                                                    </div>

                                                    <div className="flex shrink-0 items-center gap-3">
                                                        <span className="text-sm font-bold text-primary">
                                                            {factor.value}%
                                                        </span>

                                                        <span
                                                            aria-hidden="true"
                                                            className={`text-primary transition-transform duration-300 ${isActive ? "rotate-180" : ""
                                                                }`}
                                                        >
                                                            ↓
                                                        </span>
                                                    </div>
                                                </div>

                                                {/* Factor Description */}
                                                <div
                                                    className={`grid transition-all duration-300 ease-out ${isActive
                                                            ? "mt-3 grid-rows-[1fr] opacity-100"
                                                            : "mt-0 grid-rows-[0fr] opacity-0"
                                                        }`}
                                                >
                                                    <div className="overflow-hidden">
                                                        <p className="border-t border-primary/10 pt-3 text-xs leading-5 text-text-muted">
                                                            {factor.description}
                                                        </p>
                                                    </div>
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>

                                {/* =================================
                    Important Disclaimer
                    ================================= */}
                                <div className="mt-6 rounded-2xl border border-border bg-white p-4">
                                    <div className="flex items-start gap-3">
                                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-light text-xs font-bold text-primary">
                                            i
                                        </span>

                                        <p className="text-xs leading-5 text-text-muted">
                                            Illustrative example only. Your Orbit Score is
                                            calculated from your profile, skills, projects,
                                            learning progress, and career goal. It is a
                                            career-readiness indicator, not a prediction or
                                            guarantee of employment.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* =====================================
                Dashboard Footer
                ===================================== */}
                        <div className="border-t border-border bg-white px-5 py-4 sm:px-7">
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                <p className="text-xs text-text-muted">
                                    Your readiness changes as your skills, projects,
                                    and progress grow.
                                </p>

                                <span className="text-xs font-semibold text-primary">
                                    Keep moving forward →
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
                        Don&apos;t just choose a career. Understand where you are,
                        what you&apos;re missing, and what to do next.
                    </p>

                    <p className="mt-2 text-sm font-semibold text-primary">
                        Your Orbit Score gives you the starting point.
                    </p>
                </div>
            </div>
        </section>
    );
}