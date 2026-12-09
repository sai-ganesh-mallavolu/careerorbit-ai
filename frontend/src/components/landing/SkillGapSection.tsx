"use client";

import { useState } from "react";

type SkillStatus = "high" | "medium" | "ready";

interface Skill {
    name: string;
    current: number;
    required: number;
    status: SkillStatus;
    action: string;
}

const skills: Skill[] = [
    {
        name: "Python",
        current: 3,
        required: 5,
        status: "high",
        action: "Build stronger Python fundamentals and practice with real projects.",
    },
    {
        name: "Data Structures & Algorithms",
        current: 2,
        required: 5,
        status: "high",
        action: "Strengthen problem-solving fundamentals and practice consistently.",
    },
    {
        name: "SQL",
        current: 2,
        required: 4,
        status: "high",
        action: "Practice queries, joins, aggregations, and database fundamentals.",
    },
    {
        name: "Git & GitHub",
        current: 3,
        required: 4,
        status: "medium",
        action: "Improve collaboration workflows, branching, pull requests, and version control.",
    },
    {
        name: "React",
        current: 4,
        required: 4,
        status: "ready",
        action: "Keep building practical applications to maintain your current level.",
    },
];

const statusStyles = {
    high: {
        label: "High Priority",
        badge: "bg-danger-light text-danger",
        dot: "bg-danger",
        bar: "bg-danger",
    },
    medium: {
        label: "Medium Priority",
        badge: "bg-warning-light text-warning",
        dot: "bg-warning",
        bar: "bg-warning",
    },
    ready: {
        label: "Ready",
        badge: "bg-success-light text-success",
        dot: "bg-success",
        bar: "bg-success",
    },
};

export default function SkillGapSection() {
    const [activeSkill, setActiveSkill] =
        useState<string | null>(null);

    const handleSkillClick = (skillName: string) => {
        setActiveSkill((current) =>
            current === skillName ? null : skillName,
        );
    };

    return (
        <section
            id="skill-gap"
            className="relative overflow-hidden bg-background py-20 sm:py-24 lg:py-28"
        >
            {/* =========================================
          Background Decoration
          ========================================= */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute left-0 top-0 h-80 w-80 rounded-full bg-ai-light/30 blur-3xl"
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
                    {/* Eyebrow */}
                    <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-ai/20 bg-ai-light px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wide text-ai sm:text-sm">
                        <span
                            aria-hidden="true"
                            className="h-1.5 w-1.5 rounded-full bg-ai"
                        />

                        Skill Gap Analysis™
                    </div>

                    {/* Heading */}
                    <h2 className="text-3xl font-bold leading-tight tracking-tight text-text-primary sm:text-4xl lg:text-5xl">
                        Know What To{" "}
                        <span className="text-primary">Learn Next.</span>
                    </h2>

                    {/* Description */}
                    <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-text-secondary sm:text-lg sm:leading-8">
                        Compare your current capabilities with the skills needed
                        for your target career and focus on the gaps that matter
                        most.
                    </p>
                </div>

                {/* =========================================
            Skill Gap Preview
            ========================================= */}
                <div className="mx-auto mt-12 max-w-5xl sm:mt-14">
                    <div className="overflow-hidden rounded-3xl border border-border bg-white shadow-sm">
                        {/* =====================================
                Preview Header
                ===================================== */}
                        <div className="border-b border-border px-5 py-5 sm:px-7 sm:py-6">
                            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                                        Target Career
                                    </p>

                                    <h3 className="mt-1 text-lg font-bold tracking-tight text-text-primary sm:text-xl">
                                        Software Engineer
                                    </h3>
                                </div>

                                {/* Demo Badge */}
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

                            {/* Important Explanation */}
                            <div className="mt-5 rounded-2xl border border-warning/20 bg-warning-light/40 px-4 py-3">
                                <p className="text-xs leading-5 text-text-secondary sm:text-sm sm:leading-6">
                                    <span className="font-semibold text-text-primary">
                                        Illustrative sample values:
                                    </span>{" "}
                                    The skills and proficiency levels shown here are
                                    examples only. Your actual skill gaps will be
                                    calculated from your own profile, skills, and
                                    selected career goal.
                                </p>
                            </div>
                        </div>

                        {/* =====================================
                Desktop Table
                ===================================== */}
                        <div className="hidden md:block">
                            {/* Table Header */}
                            <div className="grid grid-cols-[1.4fr_0.7fr_0.7fr_1fr] items-center gap-4 border-b border-border bg-background px-7 py-4">
                                <span className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                                    Skill
                                </span>

                                <span className="text-center text-xs font-semibold uppercase tracking-wider text-text-muted">
                                    Current
                                </span>

                                <span className="text-center text-xs font-semibold uppercase tracking-wider text-text-muted">
                                    Required
                                </span>

                                <span className="text-right text-xs font-semibold uppercase tracking-wider text-text-muted">
                                    Priority
                                </span>
                            </div>

                            {/* Skill Rows */}
                            <div>
                                {skills.map((skill) => {
                                    const styles =
                                        statusStyles[skill.status];

                                    const isActive =
                                        activeSkill === skill.name;

                                    const percentage = Math.round(
                                        (skill.current / skill.required) * 100,
                                    );

                                    return (
                                        <div key={skill.name}>
                                            <button
                                                type="button"
                                                aria-expanded={isActive}
                                                onClick={() =>
                                                    handleSkillClick(skill.name)
                                                }
                                                className={`grid w-full grid-cols-[1.4fr_0.7fr_0.7fr_1fr] items-center gap-4 border-b border-border px-7 py-5 text-left transition-all duration-200 outline-none hover:bg-background focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/30 ${isActive
                                                        ? "bg-primary-light/20"
                                                        : ""
                                                    }`}
                                            >
                                                {/* Skill */}
                                                <div>
                                                    <p className="text-sm font-semibold text-text-primary">
                                                        {skill.name}
                                                    </p>

                                                    <div className="mt-2 h-1.5 w-full max-w-[220px] overflow-hidden rounded-full bg-border">
                                                        <div
                                                            className={`h-full rounded-full ${styles.bar} transition-all duration-700`}
                                                            style={{
                                                                width: `${Math.min(
                                                                    percentage,
                                                                    100,
                                                                )}%`,
                                                            }}
                                                        />
                                                    </div>
                                                </div>

                                                {/* Current */}
                                                <div className="text-center">
                                                    <span className="text-sm font-bold text-text-primary">
                                                        {skill.current}
                                                    </span>

                                                    <span className="ml-1 text-xs text-text-muted">
                                                        / 5
                                                    </span>
                                                </div>

                                                {/* Required */}
                                                <div className="text-center">
                                                    <span className="text-sm font-bold text-text-primary">
                                                        {skill.required}
                                                    </span>

                                                    <span className="ml-1 text-xs text-text-muted">
                                                        / 5
                                                    </span>
                                                </div>

                                                {/* Priority */}
                                                <div className="flex justify-end">
                                                    <span
                                                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-semibold sm:text-xs ${styles.badge}`}
                                                    >
                                                        <span
                                                            className={`h-1.5 w-1.5 rounded-full ${styles.dot}`}
                                                        />

                                                        {styles.label}
                                                    </span>
                                                </div>
                                            </button>

                                            {/* Desktop Expanded Action */}
                                            <div
                                                className={`grid transition-all duration-300 ease-out ${isActive
                                                        ? "grid-rows-[1fr] opacity-100"
                                                        : "grid-rows-[0fr] opacity-0"
                                                    }`}
                                            >
                                                <div className="overflow-hidden">
                                                    <div className="border-b border-border bg-background px-7 py-4">
                                                        <p className="text-xs leading-5 text-text-muted">
                                                            <span className="font-semibold text-text-secondary">
                                                                Suggested next action:
                                                            </span>{" "}
                                                            {skill.action}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* =====================================
                Mobile Skill Cards
                ===================================== */}
                        <div className="space-y-3 p-4 md:hidden">
                            {skills.map((skill) => {
                                const styles =
                                    statusStyles[skill.status];

                                const isActive =
                                    activeSkill === skill.name;

                                const percentage = Math.round(
                                    (skill.current / skill.required) * 100,
                                );

                                return (
                                    <button
                                        key={skill.name}
                                        type="button"
                                        aria-expanded={isActive}
                                        onClick={() =>
                                            handleSkillClick(skill.name)
                                        }
                                        className={`w-full rounded-2xl border p-4 text-left outline-none transition-all duration-300 focus-visible:ring-2 focus-visible:ring-primary/30 ${isActive
                                                ? "border-primary/20 bg-primary-light/20 shadow-sm"
                                                : "border-border bg-background"
                                            }`}
                                    >
                                        {/* Header */}
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <h4 className="text-sm font-semibold text-text-primary">
                                                    {skill.name}
                                                </h4>

                                                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-border">
                                                    <div
                                                        className={`h-full rounded-full ${styles.bar} transition-all duration-700`}
                                                        style={{
                                                            width: `${Math.min(
                                                                percentage,
                                                                100,
                                                            )}%`,
                                                        }}
                                                    />
                                                </div>
                                            </div>

                                            <span
                                                className={`shrink-0 rounded-full px-2.5 py-1 text-[9px] font-semibold ${styles.badge}`}
                                            >
                                                {styles.label}
                                            </span>
                                        </div>

                                        {/* Current / Required */}
                                        <div className="mt-4 flex items-center justify-between">
                                            <div>
                                                <p className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                                                    Current Level
                                                </p>

                                                <p className="mt-1 text-sm font-bold text-text-primary">
                                                    {skill.current}
                                                    <span className="ml-1 text-xs font-normal text-text-muted">
                                                        / 5
                                                    </span>
                                                </p>
                                            </div>

                                            <div className="text-right">
                                                <p className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                                                    Required
                                                </p>

                                                <p className="mt-1 text-sm font-bold text-text-primary">
                                                    {skill.required}
                                                    <span className="ml-1 text-xs font-normal text-text-muted">
                                                        / 5
                                                    </span>
                                                </p>
                                            </div>
                                        </div>

                                        {/* Expanded Action */}
                                        <div
                                            className={`grid transition-all duration-300 ease-out ${isActive
                                                    ? "mt-4 grid-rows-[1fr] opacity-100"
                                                    : "mt-0 grid-rows-[0fr] opacity-0"
                                                }`}
                                        >
                                            <div className="overflow-hidden">
                                                <div className="border-t border-border pt-4">
                                                    <p className="text-xs leading-5 text-text-muted">
                                                        <span className="font-semibold text-text-secondary">
                                                            Suggested next action:
                                                        </span>{" "}
                                                        {skill.action}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Mobile Hint */}
                                        <div className="mt-4 flex items-center justify-between">
                                            <span className="text-[10px] font-medium text-text-muted">
                                                {isActive
                                                    ? "Hide recommendation"
                                                    : "View recommendation"}
                                            </span>

                                            <span
                                                aria-hidden="true"
                                                className={`text-primary transition-transform duration-300 ${isActive
                                                        ? "rotate-180"
                                                        : ""
                                                    }`}
                                            >
                                                ↓
                                            </span>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>

                        {/* =====================================
                Preview Footer
                ===================================== */}
                        <div className="border-t border-border bg-white px-5 py-4 sm:px-7">
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                <p className="text-xs leading-5 text-text-muted">
                                    Skill gaps are prioritized so you can focus on
                                    what matters most for your target career.
                                </p>

                                <span className="shrink-0 text-xs font-semibold text-primary">
                                    Focus on what matters →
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
                        Stop wondering what to learn next. Start with the
                        skills that move you closer to your goal.
                    </p>

                    <p className="mt-2 text-sm font-semibold text-primary">
                        Turn your gaps into your next steps.
                    </p>
                </div>
            </div>
        </section>
    );
}