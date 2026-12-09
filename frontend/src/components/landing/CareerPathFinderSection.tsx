"use client";

import { useState } from "react";

type CareerId =
    | "software"
    | "data"
    | "ai"
    | "cloud";

interface CareerPath {
    id: CareerId;
    number: string;
    title: string;
    category: string;
    match: number;
    description: string;
    skills: string[];
    reason: string;
}

const careerPaths: CareerPath[] = [
    {
        id: "software",
        number: "01",
        title: "Software Engineer",
        category: "Software Development",
        match: 92,
        description:
            "Build applications, solve technical problems, and create software products.",
        skills: ["Programming", "DSA", "Git", "Databases"],
        reason:
            "Strong alignment with your programming interests and problem-solving strengths.",
    },
    {
        id: "data",
        number: "02",
        title: "Data Analyst",
        category: "Data & Analytics",
        match: 84,
        description:
            "Turn data into insights that help businesses make better decisions.",
        skills: ["SQL", "Excel", "Python", "Data Visualization"],
        reason:
            "Good alignment with analytical thinking and interest in working with data.",
    },
    {
        id: "ai",
        number: "03",
        title: "AI / ML Engineer",
        category: "Artificial Intelligence",
        match: 78,
        description:
            "Build intelligent systems using machine learning and artificial intelligence.",
        skills: ["Python", "ML", "Statistics", "Deep Learning"],
        reason:
            "Potential fit if you enjoy mathematics, experimentation, and intelligent systems.",
    },
    {
        id: "cloud",
        number: "04",
        title: "Cloud Engineer",
        category: "Cloud & Infrastructure",
        match: 71,
        description:
            "Design, deploy, and maintain scalable applications and cloud infrastructure.",
        skills: ["AWS", "Linux", "Networking", "DevOps"],
        reason:
            "A promising direction if you enjoy infrastructure, systems, and deployment.",
    },
];

export default function CareerPathFinderSection() {
    const [activeCareer, setActiveCareer] =
        useState<CareerId | null>(null);

    const handleCareerClick = (careerId: CareerId) => {
        setActiveCareer((current) =>
            current === careerId ? null : careerId,
        );
    };

    return (
        <section
            id="career-paths"
            className="relative overflow-hidden bg-white py-20 sm:py-24 lg:py-28"
        >
            {/* =========================================
          Background Decoration
          ========================================= */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute right-0 top-0 h-80 w-80 rounded-full bg-primary-light/40 blur-3xl"
            />

            <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 left-0 h-72 w-72 rounded-full bg-ai-light/30 blur-3xl"
            />

            <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                {/* =========================================
            Section Header
            ========================================= */}
                <div className="mx-auto max-w-3xl text-center">
                    <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary-light px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wide text-primary sm:text-sm">
                        <span
                            aria-hidden="true"
                            className="h-1.5 w-1.5 rounded-full bg-primary"
                        />

                        Career Path Finder™
                    </div>

                    <h2 className="text-3xl font-bold leading-tight tracking-tight text-text-primary sm:text-4xl lg:text-5xl">
                        Find the Career Path{" "}
                        <span className="text-primary">That Fits You.</span>
                    </h2>

                    <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-text-secondary sm:text-lg sm:leading-8">
                        Explore career directions based on your skills, interests,
                        strengths, and goals — instead of choosing a path blindly.
                    </p>
                </div>

                {/* =========================================
            Career Path Preview
            ========================================= */}
                <div className="mx-auto mt-12 max-w-6xl sm:mt-14">
                    <div className="overflow-hidden rounded-3xl border border-border bg-background shadow-sm">
                        {/* Preview Header */}
                        <div className="border-b border-border px-5 py-5 sm:px-7 sm:py-6">
                            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                                        Recommended Directions
                                    </p>

                                    <h3 className="mt-1 text-lg font-bold tracking-tight text-text-primary sm:text-xl">
                                        Career paths worth exploring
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

                            <div className="mt-5 rounded-2xl border border-warning/20 bg-warning-light/40 px-4 py-3">
                                <p className="text-xs leading-5 text-text-secondary sm:text-sm sm:leading-6">
                                    <span className="font-semibold text-text-primary">
                                        Illustrative sample recommendations:
                                    </span>{" "}
                                    The career matches shown here are examples only.
                                    Actual recommendations will be generated from your
                                    profile, skills, interests, and career goals.
                                </p>
                            </div>
                        </div>

                        {/* =====================================
                Desktop Career Grid
                ===================================== */}
                        <div className="hidden items-start gap-4 p-6 md:grid md:grid-cols-2 lg:p-7">
                            {careerPaths.map((career) => {
                                const isActive =
                                    activeCareer === career.id;

                                return (
                                    <button
                                        key={career.id}
                                        type="button"
                                        aria-expanded={isActive}
                                        onClick={() =>
                                            handleCareerClick(career.id)
                                        }
                                        className={`group relative w-full self-start rounded-2xl border p-5 text-left outline-none transition-all duration-300 focus-visible:ring-2 focus-visible:ring-primary/30 ${isActive
                                                ? "border-primary/25 bg-primary-light/20 shadow-md"
                                                : "border-border bg-white shadow-sm hover:-translate-y-1 hover:border-primary/15 hover:shadow-md"
                                            }`}
                                    >
                                        {/* Number */}
                                        <div className="flex items-start justify-between gap-4">
                                            <span className="text-xs font-bold tracking-wider text-primary">
                                                {career.number}
                                            </span>

                                            <span
                                                className={`inline-flex items-center gap-1.5 rounded-full bg-primary-light px-3 py-1 text-[10px] font-bold text-primary sm:text-xs`}
                                            >
                                                <span
                                                    aria-hidden="true"
                                                    className="h-1.5 w-1.5 rounded-full bg-primary"
                                                />

                                                {career.match}% example match
                                            </span>
                                        </div>

                                        {/* Career Info */}
                                        <div className="mt-5">
                                            <p className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                                                {career.category}
                                            </p>

                                            <h4 className="mt-1 text-lg font-bold tracking-tight text-text-primary">
                                                {career.title}
                                            </h4>

                                            <p className="mt-3 text-sm leading-6 text-text-secondary">
                                                {career.description}
                                            </p>
                                        </div>

                                        {/* Skills */}
                                        <div className="mt-5 flex flex-wrap gap-2">
                                            {career.skills.map((skill) => (
                                                <span
                                                    key={skill}
                                                    className="rounded-lg border border-border bg-background px-2.5 py-1 text-[10px] font-medium text-text-secondary"
                                                >
                                                    {skill}
                                                </span>
                                            ))}
                                        </div>

                                        {/* Expanded Reason */}
                                        <div
                                            className={`grid transition-all duration-300 ease-out ${isActive
                                                    ? "mt-5 grid-rows-[1fr] opacity-100"
                                                    : "mt-0 grid-rows-[0fr] opacity-0"
                                                }`}
                                        >
                                            <div className="overflow-hidden">
                                                <div className="border-t border-primary/10 pt-4">
                                                    <p className="text-xs leading-5 text-text-muted">
                                                        <span className="font-semibold text-text-secondary">
                                                            Why this path:
                                                        </span>{" "}
                                                        {career.reason}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Footer */}
                                        <div className="mt-5 flex items-center justify-between">
                                            <span className="text-xs font-semibold text-primary">
                                                {isActive
                                                    ? "Show less"
                                                    : "View path details"}
                                            </span>

                                            <span
                                                aria-hidden="true"
                                                className={`text-primary transition-transform duration-300 ${isActive
                                                        ? "rotate-180"
                                                        : "group-hover:translate-x-0.5"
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
                Mobile Career Cards
                ===================================== */}
                        <div className="space-y-3 p-4 md:hidden">
                            {careerPaths.map((career) => {
                                const isActive =
                                    activeCareer === career.id;

                                return (
                                    <button
                                        key={career.id}
                                        type="button"
                                        aria-expanded={isActive}
                                        onClick={() =>
                                            handleCareerClick(career.id)
                                        }
                                        className={`w-full rounded-2xl border p-4 text-left outline-none transition-all duration-300 focus-visible:ring-2 focus-visible:ring-primary/30 ${isActive
                                                ? "border-primary/25 bg-primary-light/20 shadow-sm"
                                                : "border-border bg-white"
                                            }`}
                                    >
                                        {/* Top Row */}
                                        <div className="flex items-start justify-between gap-3">
                                            <span className="text-xs font-bold tracking-wider text-primary">
                                                {career.number}
                                            </span>

                                            <span className="shrink-0 rounded-full bg-primary-light px-2.5 py-1 text-[9px] font-bold text-primary">
                                                {career.match}% example match
                                            </span>
                                        </div>

                                        {/* Career Info */}
                                        <div className="mt-4">
                                            <p className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                                                {career.category}
                                            </p>

                                            <h4 className="mt-1 text-base font-bold text-text-primary">
                                                {career.title}
                                            </h4>

                                            <p className="mt-2 text-xs leading-5 text-text-secondary">
                                                {career.description}
                                            </p>
                                        </div>

                                        {/* Skills */}
                                        <div className="mt-4 flex flex-wrap gap-2">
                                            {career.skills.map((skill) => (
                                                <span
                                                    key={skill}
                                                    className="rounded-lg border border-border bg-background px-2 py-1 text-[9px] font-medium text-text-secondary"
                                                >
                                                    {skill}
                                                </span>
                                            ))}
                                        </div>

                                        {/* Expanded Reason */}
                                        <div
                                            className={`grid transition-all duration-300 ease-out ${isActive
                                                    ? "mt-4 grid-rows-[1fr] opacity-100"
                                                    : "mt-0 grid-rows-[0fr] opacity-0"
                                                }`}
                                        >
                                            <div className="overflow-hidden">
                                                <div className="border-t border-primary/10 pt-4">
                                                    <p className="text-xs leading-5 text-text-muted">
                                                        <span className="font-semibold text-text-secondary">
                                                            Why this path:
                                                        </span>{" "}
                                                        {career.reason}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Footer */}
                                        <div className="mt-4 flex items-center justify-between">
                                            <span className="text-[10px] font-medium text-text-muted">
                                                {isActive
                                                    ? "Hide details"
                                                    : "Explore this path"}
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
                Footer
                ===================================== */}
                        <div className="border-t border-border bg-white px-5 py-4 sm:px-7">
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                <p className="text-xs leading-5 text-text-muted">
                                    Career recommendations help you explore suitable
                                    directions — they are not guarantees of career
                                    outcomes.
                                </p>

                                <span className="shrink-0 text-xs font-semibold text-primary">
                                    Explore your direction →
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
                        You don't need to know your perfect career today.
                        You just need a clearer direction to start moving.
                    </p>

                    <p className="mt-2 text-sm font-semibold text-primary">
                        CareerOrbit AI helps you find that direction.
                    </p>
                </div>
            </div>
        </section>
    );
}