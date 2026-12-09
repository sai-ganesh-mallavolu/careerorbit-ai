"use client";

import { useState } from "react";

type ProblemId =
    | "choices"
    | "learning"
    | "skill-gaps"
    | "progress";

interface Problem {
    id: ProblemId;
    number: string;
    title: string;
    description: string;
    details: string;
}

const problems: Problem[] = [
    {
        id: "choices",
        number: "01",
        title: "Too Many Choices",
        description:
            "Not sure which career path actually fits you.",
        details:
            "Students often face dozens of career options without a clear way to understand which direction matches their interests, strengths, and goals.",
    },
    {
        id: "learning",
        number: "02",
        title: "Scattered Learning",
        description:
            "Resources are everywhere, but there is no clear sequence.",
        details:
            "Courses, videos, tutorials, and roadmaps are spread across different platforms, making it difficult to know what to learn first and what to focus on next.",
    },
    {
        id: "skill-gaps",
        number: "03",
        title: "Unclear Skill Gaps",
        description:
            "You know the goal, but not what skills you're missing.",
        details:
            "Without comparing your current abilities with the requirements of a target career, it is difficult to identify which skills deserve your attention.",
    },
    {
        id: "progress",
        number: "04",
        title: "No Clear Progress",
        description:
            "Learning without knowing whether you're actually improving.",
        details:
            "Completing tutorials alone does not show the bigger picture. You need a way to understand your progress and career readiness over time.",
    },
];

export default function ProblemSection() {
    const [activeProblem, setActiveProblem] =
        useState<ProblemId | null>(null);

    const handleProblemClick = (problemId: ProblemId) => {
        setActiveProblem((current) =>
            current === problemId ? null : problemId,
        );
    };

    return (
        <section
            id="problems"
            className="relative overflow-hidden bg-white py-20 sm:py-24 lg:py-28"
        >
            {/* =========================================
          Background Decoration
          ========================================= */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute right-0 top-0 h-72 w-72 rounded-full bg-primary-light/40 blur-3xl"
            />

            <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 left-0 h-64 w-64 rounded-full bg-ai-light/30 blur-3xl"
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

                        The Career Planning Problem
                    </div>

                    {/* Heading */}
                    <h2 className="text-3xl font-bold leading-tight tracking-tight text-text-primary sm:text-4xl lg:text-5xl">
                        Career Planning Shouldn't Feel This{" "}
                        <span className="text-primary">
                            Confusing.
                        </span>
                    </h2>

                    {/* Description */}
                    <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-text-secondary sm:text-lg sm:leading-8">
                        There are endless career options, learning resources,
                        and opinions. What most students lack is a clear path
                        built around where they are and where they want to go.
                    </p>
                </div>

                {/* =========================================
            Problem Cards
            IMPORTANT:
            items-start prevents CSS Grid from stretching
            every card when one card expands.
            ========================================= */}
                <div className="mx-auto mt-12 grid max-w-6xl items-start gap-4 sm:mt-14 sm:grid-cols-2 lg:grid-cols-4">

                    {problems.map((problem) => {
                        const isActive =
                            activeProblem === problem.id;

                        return (
                            <button
                                key={problem.id}
                                type="button"
                                aria-expanded={isActive}
                                aria-label={`${problem.title}. ${isActive
                                        ? "Hide details"
                                        : "Show more details"
                                    }`}
                                onClick={() =>
                                    handleProblemClick(problem.id)
                                }
                                className={`group relative flex w-full min-h-[245px] self-start flex-col rounded-2xl border bg-background p-6 text-left outline-none transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-lg focus-visible:ring-2 focus-visible:ring-primary/30 sm:min-h-[260px] ${isActive
                                        ? "border-primary/25 shadow-lg"
                                        : "border-border shadow-sm"
                                    }`}
                            >
                                {/* Top Accent */}
                                <span
                                    aria-hidden="true"
                                    className={`absolute left-0 top-6 h-10 w-1 rounded-r-full bg-primary transition-all duration-300 ${isActive
                                            ? "opacity-100"
                                            : "opacity-0 group-hover:opacity-100"
                                        }`}
                                />

                                {/* Number */}
                                <span className="text-sm font-bold tracking-wide text-primary">
                                    {problem.number}
                                </span>

                                {/* Title */}
                                <h3 className="mt-5 text-lg font-semibold tracking-tight text-text-primary">
                                    {problem.title}
                                </h3>

                                {/* Description */}
                                <p className="mt-3 text-sm leading-6 text-text-secondary">
                                    {problem.description}
                                </p>

                                {/* =====================================
                    Expandable Details
                    Only the clicked card expands.
                    ===================================== */}
                                <div
                                    className={`grid transition-all duration-300 ease-out ${isActive
                                            ? "mt-4 grid-rows-[1fr] opacity-100"
                                            : "mt-0 grid-rows-[0fr] opacity-0"
                                        }`}
                                >
                                    <div className="overflow-hidden">
                                        <div className="border-t border-border pt-4">
                                            <p className="text-xs leading-5 text-text-muted">
                                                {problem.details}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {/* Bottom Interaction Hint */}
                                <div className="mt-auto pt-5">
                                    <span
                                        className={`inline-flex items-center text-xs font-semibold text-primary transition-all duration-200 ${isActive
                                                ? "opacity-100"
                                                : "opacity-70 group-hover:opacity-100"
                                            }`}
                                    >
                                        {isActive
                                            ? "Show less"
                                            : "Understand the problem"}

                                        <span
                                            aria-hidden="true"
                                            className={`ml-1.5 transition-transform duration-200 ${isActive
                                                    ? "rotate-180"
                                                    : "group-hover:translate-x-0.5"
                                                }`}
                                        >
                                            ↓
                                        </span>
                                    </span>
                                </div>
                            </button>
                        );
                    })}
                </div>

                {/* =========================================
            Transition Message
            ========================================= */}
                <div className="mx-auto mt-14 max-w-3xl text-center sm:mt-16">
                    <div className="mx-auto mb-5 h-px w-16 bg-primary/20" />

                    <p className="text-base font-medium leading-7 text-text-secondary sm:text-lg">
                        Career planning becomes easier when your direction,
                        skills, learning, and progress are connected.
                    </p>

                    <p className="mt-2 text-sm font-semibold text-primary">
                        That's where CareerOrbit AI comes in.
                    </p>
                </div>
            </div>
        </section>
    );
}