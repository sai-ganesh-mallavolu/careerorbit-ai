"use client";

import { useState } from "react";

type MilestoneId = "foundation" | "development" | "projects" | "readiness";

interface Milestone {
    id: MilestoneId;
    number: string;
    phase: string;
    title: string;
    duration: string;
    description: string;
    skills: string[];
    tasks: string[];
}

const milestones: Milestone[] = [
    {
        id: "foundation",
        number: "01",
        phase: "Foundation",
        title: "Build Your Fundamentals",
        duration: "Weeks 1–4",
        description:
            "Strengthen the core programming and computer science concepts needed for software development.",
        skills: ["Python", "Programming Fundamentals", "Git"],
        tasks: [
            "Practice programming fundamentals",
            "Build small command-line projects",
            "Learn Git and GitHub workflows",
        ],
    },
    {
        id: "development",
        number: "02",
        phase: "Core Development",
        title: "Strengthen Your Technical Skills",
        duration: "Weeks 5–8",
        description:
            "Develop stronger problem-solving and development skills through structured practice.",
        skills: ["DSA", "SQL", "APIs"],
        tasks: [
            "Practice data structures and algorithms",
            "Learn database fundamentals",
            "Build and consume REST APIs",
        ],
    },
    {
        id: "projects",
        number: "03",
        phase: "Practical Experience",
        title: "Build Real Projects",
        duration: "Weeks 9–12",
        description:
            "Turn your knowledge into practical experience by building projects that demonstrate your skills.",
        skills: ["React", "Backend", "Deployment"],
        tasks: [
            "Build a full-stack application",
            "Add authentication and database integration",
            "Deploy a project and document it",
        ],
    },
    {
        id: "readiness",
        number: "04",
        phase: "Career Readiness",
        title: "Prepare for Opportunities",
        duration: "Weeks 13–16",
        description:
            "Bring everything together and focus on demonstrating your skills with confidence.",
        skills: ["Projects", "Problem Solving", "Interview Skills"],
        tasks: [
            "Complete project improvements",
            "Practice technical assessments",
            "Review and strengthen weak areas",
        ],
    },
];

export default function RoadmapSection() {
    const [activeMilestone, setActiveMilestone] =
        useState<MilestoneId | null>(null);

    const handleMilestoneClick = (milestoneId: MilestoneId) => {
        setActiveMilestone((current) =>
            current === milestoneId ? null : milestoneId,
        );
    };

    return (
        <section
            id="roadmap"
            className="relative overflow-hidden bg-white py-20 sm:py-24 lg:py-28"
        >
            {/* =========================================
          Background Decoration
          ========================================= */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute left-0 top-0 h-80 w-80 rounded-full bg-primary-light/30 blur-3xl"
            />

            <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 right-0 h-72 w-72 rounded-full bg-ai-light/30 blur-3xl"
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

                        AI Roadmap Generator™
                    </div>

                    <h2 className="text-3xl font-bold leading-tight tracking-tight text-text-primary sm:text-4xl lg:text-5xl">
                        Turn Your Gaps Into a{" "}
                        <span className="text-primary">Clear Roadmap.</span>
                    </h2>

                    <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-text-secondary sm:text-lg sm:leading-8">
                        Get a personalized sequence of skills, topics, projects,
                        and milestones designed around your career goal.
                    </p>
                </div>

                {/* =========================================
            Roadmap Preview
            ========================================= */}
                <div className="mx-auto mt-12 max-w-6xl sm:mt-14">
                    <div className="overflow-hidden rounded-3xl border border-border bg-background shadow-sm">
                        {/* =====================================
                Preview Header
                ===================================== */}
                        <div className="border-b border-border px-5 py-5 sm:px-7 sm:py-6">
                            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                                        Personalized Learning Plan
                                    </p>

                                    <h3 className="mt-1 text-lg font-bold tracking-tight text-text-primary sm:text-xl">
                                        Software Engineer Roadmap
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

                            {/* Roadmap Summary */}
                            <div className="mt-5 grid gap-3 sm:grid-cols-3">
                                <div className="rounded-2xl border border-border bg-white p-4">
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                                        Target
                                    </p>

                                    <p className="mt-1 text-sm font-bold text-text-primary">
                                        Software Engineer
                                    </p>
                                </div>

                                <div className="rounded-2xl border border-border bg-white p-4">
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                                        Example Timeline
                                    </p>

                                    <p className="mt-1 text-sm font-bold text-text-primary">
                                        16 Weeks
                                    </p>
                                </div>

                                <div className="rounded-2xl border border-border bg-white p-4">
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                                        Milestones
                                    </p>

                                    <p className="mt-1 text-sm font-bold text-text-primary">
                                        4 Phases
                                    </p>
                                </div>
                            </div>

                            {/* Demo Explanation */}
                            <div className="mt-4 rounded-2xl border border-warning/20 bg-warning-light/40 px-4 py-3">
                                <p className="text-xs leading-5 text-text-secondary sm:text-sm sm:leading-6">
                                    <span className="font-semibold text-text-primary">
                                        Illustrative sample roadmap:
                                    </span>{" "}
                                    This roadmap is an example of how CareerOrbit AI
                                    can structure a learning journey. Your actual
                                    roadmap will be generated from your career goal,
                                    skill gaps, available time, and progress.
                                </p>
                            </div>
                        </div>

                        {/* =====================================
                Desktop Roadmap
                ===================================== */}
                        <div className="hidden md:block">
                            <div className="relative px-7 py-8">
                                {/* Connecting Line */}
                                <div
                                    aria-hidden="true"
                                    className="absolute left-[54px] top-14 bottom-14 w-px bg-border"
                                />

                                <div className="space-y-5">
                                    {milestones.map((milestone) => {
                                        const isActive =
                                            activeMilestone === milestone.id;

                                        return (
                                            <div
                                                key={milestone.id}
                                                className="relative flex gap-5"
                                            >
                                                {/* Number */}
                                                <div
                                                    className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-xs font-bold transition-all duration-300 ${isActive
                                                            ? "border-primary bg-primary text-white shadow-md"
                                                            : "border-primary/20 bg-white text-primary"
                                                        }`}
                                                >
                                                    {milestone.number}
                                                </div>

                                                {/* Content */}
                                                <button
                                                    type="button"
                                                    aria-expanded={isActive}
                                                    onClick={() =>
                                                        handleMilestoneClick(
                                                            milestone.id,
                                                        )
                                                    }
                                                    className={`group min-w-0 flex-1 rounded-2xl border p-5 text-left outline-none transition-all duration-300 focus-visible:ring-2 focus-visible:ring-primary/30 ${isActive
                                                            ? "border-primary/25 bg-primary-light/20 shadow-md"
                                                            : "border-border bg-white shadow-sm hover:-translate-y-0.5 hover:border-primary/15 hover:shadow-md"
                                                        }`}
                                                >
                                                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                                        <div>
                                                            <p className="text-[10px] font-semibold uppercase tracking-wider text-primary">
                                                                {milestone.phase}
                                                            </p>

                                                            <h4 className="mt-1 text-base font-bold tracking-tight text-text-primary sm:text-lg">
                                                                {milestone.title}
                                                            </h4>
                                                        </div>

                                                        <span className="self-start rounded-full border border-border bg-background px-3 py-1.5 text-[10px] font-semibold text-text-muted sm:text-xs">
                                                            {milestone.duration}
                                                        </span>
                                                    </div>

                                                    <p className="mt-3 max-w-3xl text-sm leading-6 text-text-secondary">
                                                        {milestone.description}
                                                    </p>

                                                    {/* Skills */}
                                                    <div className="mt-4 flex flex-wrap gap-2">
                                                        {milestone.skills.map(
                                                            (skill) => (
                                                                <span
                                                                    key={skill}
                                                                    className="rounded-lg border border-border bg-background px-2.5 py-1 text-[10px] font-medium text-text-secondary"
                                                                >
                                                                    {skill}
                                                                </span>
                                                            ),
                                                        )}
                                                    </div>

                                                    {/* Expanded Tasks */}
                                                    <div
                                                        className={`grid transition-all duration-300 ease-out ${isActive
                                                                ? "mt-5 grid-rows-[1fr] opacity-100"
                                                                : "mt-0 grid-rows-[0fr] opacity-0"
                                                            }`}
                                                    >
                                                        <div className="overflow-hidden">
                                                            <div className="border-t border-primary/10 pt-4">
                                                                <p className="text-xs font-semibold text-text-secondary">
                                                                    Example milestone tasks
                                                                </p>

                                                                <div className="mt-3 grid gap-2 sm:grid-cols-3">
                                                                    {milestone.tasks.map(
                                                                        (task) => (
                                                                            <div
                                                                                key={task}
                                                                                className="flex items-start gap-2 rounded-xl border border-border bg-white p-3"
                                                                            >
                                                                                <span
                                                                                    aria-hidden="true"
                                                                                    className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-primary"
                                                                                />

                                                                                <span className="text-xs leading-5 text-text-muted">
                                                                                    {task}
                                                                                </span>
                                                                            </div>
                                                                        ),
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* Footer */}
                                                    <div className="mt-5 flex items-center justify-between">
                                                        <span className="text-xs font-semibold text-primary">
                                                            {isActive
                                                                ? "Show less"
                                                                : "View milestone details"}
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
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>

                        {/* =====================================
                Mobile Roadmap
                ===================================== */}
                        <div className="space-y-3 p-4 md:hidden">
                            {milestones.map((milestone) => {
                                const isActive =
                                    activeMilestone === milestone.id;

                                return (
                                    <button
                                        key={milestone.id}
                                        type="button"
                                        aria-expanded={isActive}
                                        onClick={() =>
                                            handleMilestoneClick(
                                                milestone.id,
                                            )
                                        }
                                        className={`w-full rounded-2xl border p-4 text-left outline-none transition-all duration-300 focus-visible:ring-2 focus-visible:ring-primary/30 ${isActive
                                                ? "border-primary/25 bg-primary-light/20 shadow-sm"
                                                : "border-border bg-white"
                                            }`}
                                    >
                                        {/* Top */}
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex items-center gap-3">
                                                <span
                                                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-[10px] font-bold ${isActive
                                                            ? "border-primary bg-primary text-white"
                                                            : "border-primary/20 bg-primary-light text-primary"
                                                        }`}
                                                >
                                                    {milestone.number}
                                                </span>

                                                <div>
                                                    <p className="text-[9px] font-semibold uppercase tracking-wider text-primary">
                                                        {milestone.phase}
                                                    </p>

                                                    <h4 className="mt-0.5 text-sm font-bold text-text-primary">
                                                        {milestone.title}
                                                    </h4>
                                                </div>
                                            </div>

                                            <span className="shrink-0 rounded-full border border-border bg-background px-2.5 py-1 text-[9px] font-semibold text-text-muted">
                                                {milestone.duration}
                                            </span>
                                        </div>

                                        {/* Description */}
                                        <p className="mt-4 text-xs leading-5 text-text-secondary">
                                            {milestone.description}
                                        </p>

                                        {/* Skills */}
                                        <div className="mt-4 flex flex-wrap gap-2">
                                            {milestone.skills.map((skill) => (
                                                <span
                                                    key={skill}
                                                    className="rounded-lg border border-border bg-background px-2 py-1 text-[9px] font-medium text-text-secondary"
                                                >
                                                    {skill}
                                                </span>
                                            ))}
                                        </div>

                                        {/* Expanded Tasks */}
                                        <div
                                            className={`grid transition-all duration-300 ease-out ${isActive
                                                    ? "mt-4 grid-rows-[1fr] opacity-100"
                                                    : "mt-0 grid-rows-[0fr] opacity-0"
                                                }`}
                                        >
                                            <div className="overflow-hidden">
                                                <div className="border-t border-primary/10 pt-4">
                                                    <p className="text-[10px] font-semibold text-text-secondary">
                                                        Example milestone tasks
                                                    </p>

                                                    <div className="mt-3 space-y-2">
                                                        {milestone.tasks.map(
                                                            (task) => (
                                                                <div
                                                                    key={task}
                                                                    className="flex items-start gap-2 rounded-xl border border-border bg-background p-3"
                                                                >
                                                                    <span
                                                                        aria-hidden="true"
                                                                        className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-primary"
                                                                    />

                                                                    <span className="text-[10px] leading-5 text-text-muted">
                                                                        {task}
                                                                    </span>
                                                                </div>
                                                            ),
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Footer */}
                                        <div className="mt-4 flex items-center justify-between">
                                            <span className="text-[10px] font-medium text-text-muted">
                                                {isActive
                                                    ? "Hide milestone details"
                                                    : "Explore milestone"}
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
                                    Your roadmap adapts as your skills and progress
                                    change.
                                </p>

                                <span className="shrink-0 text-xs font-semibold text-primary">
                                    Learn with direction →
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
                        A roadmap should tell you more than what to learn.
                        It should show you what to do next.
                    </p>

                    <p className="mt-2 text-sm font-semibold text-primary">
                        Turn your career goal into a step-by-step journey.
                    </p>
                </div>
            </div>
        </section>
    );
}