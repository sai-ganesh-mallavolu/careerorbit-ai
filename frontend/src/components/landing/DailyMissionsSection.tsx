"use client";

import { useState } from "react";

type MissionId = "learn" | "practice" | "build" | "reflect";

interface Mission {
    id: MissionId;
    number: string;
    category: string;
    title: string;
    description: string;
    duration: string;
    skill: string;
    action: string;
}

const missions: Mission[] = [
    {
        id: "learn",
        number: "01",
        category: "Learn",
        title: "Strengthen Python Fundamentals",
        description:
            "Review core Python concepts and reinforce your understanding with focused examples.",
        duration: "30 min",
        skill: "Python",
        action:
            "Review functions, data structures, and error handling, then solve a few short exercises.",
    },
    {
        id: "practice",
        number: "02",
        category: "Practice",
        title: "Solve 3 DSA Problems",
        description:
            "Practice problem-solving with carefully selected data-structure and algorithm challenges.",
        duration: "45 min",
        skill: "DSA",
        action:
            "Solve three problems and review the approach for any problem you could not complete.",
    },
    {
        id: "build",
        number: "03",
        category: "Build",
        title: "Improve Your Project",
        description:
            "Spend focused time adding a practical feature to a project you're currently building.",
        duration: "60 min",
        skill: "Projects",
        action:
            "Choose one small feature, implement it, test it, and commit the change to Git.",
    },
    {
        id: "reflect",
        number: "04",
        category: "Reflect",
        title: "Review Your Progress",
        description:
            "Look back at what you learned and identify the next skill that deserves your attention.",
        duration: "15 min",
        skill: "Consistency",
        action:
            "Review completed work, note one improvement, and choose tomorrow's priority task.",
    },
];

export default function DailyMissionsSection() {
    const [completedMissions, setCompletedMissions] =
        useState<MissionId[]>([]);

    const [activeMission, setActiveMission] =
        useState<MissionId | null>(null);

    const toggleMission = (missionId: MissionId) => {
        setCompletedMissions((current) =>
            current.includes(missionId)
                ? current.filter((id) => id !== missionId)
                : [...current, missionId],
        );
    };

    const toggleDetails = (missionId: MissionId) => {
        setActiveMission((current) =>
            current === missionId ? null : missionId,
        );
    };

    const completedCount = completedMissions.length;

    const progressPercentage = Math.round(
        (completedCount / missions.length) * 100,
    );

    return (
        <section
            id="missions"
            className="relative overflow-hidden bg-background py-20 sm:py-24 lg:py-28"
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

                        Daily Orbit Missions™
                    </div>

                    <h2 className="text-3xl font-bold leading-tight tracking-tight text-text-primary sm:text-4xl lg:text-5xl">
                        Know What to Do{" "}
                        <span className="text-primary">Today.</span>
                    </h2>

                    <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-text-secondary sm:text-lg sm:leading-8">
                        Turn your roadmap into focused daily actions that help
                        you build skills, practice consistently, and keep moving
                        toward your career goal.
                    </p>
                </div>

                {/* =========================================
            Missions Preview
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
                                        Today&apos;s Focus
                                    </p>

                                    <h3 className="mt-1 text-lg font-bold tracking-tight text-text-primary sm:text-xl">
                                        Build momentum, one mission at a time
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

                            {/* Demo Explanation */}
                            <div className="mt-5 rounded-2xl border border-warning/20 bg-warning-light/40 px-4 py-3">
                                <p className="text-xs leading-5 text-text-secondary sm:text-sm sm:leading-6">
                                    <span className="font-semibold text-text-primary">
                                        Illustrative sample missions:
                                    </span>{" "}
                                    These tasks are examples only. Actual daily missions
                                    will be personalized from your career goal, skill
                                    gaps, roadmap, available time, and progress.
                                </p>
                            </div>
                        </div>

                        {/* =====================================
                Progress Summary
                ===================================== */}
                        <div className="border-b border-border bg-background px-5 py-5 sm:px-7">
                            <div className="grid gap-3 sm:grid-cols-3">
                                {/* Streak */}
                                <div className="rounded-2xl border border-border bg-white p-4">
                                    <div className="flex items-center justify-between">
                                        <p className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                                            Example Streak
                                        </p>

                                        <span
                                            aria-hidden="true"
                                            className="text-sm"
                                        >
                                            🔥
                                        </span>
                                    </div>

                                    <p className="mt-1 text-xl font-bold text-text-primary">
                                        7 days
                                    </p>

                                    <p className="mt-1 text-[10px] text-text-muted">
                                        Illustrative value
                                    </p>
                                </div>

                                {/* Missions */}
                                <div className="rounded-2xl border border-border bg-white p-4">
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                                        Today&apos;s Missions
                                    </p>

                                    <p className="mt-1 text-xl font-bold text-text-primary">
                                        {completedCount} / {missions.length}
                                    </p>

                                    <p className="mt-1 text-[10px] text-text-muted">
                                        Example interaction
                                    </p>
                                </div>

                                {/* Progress */}
                                <div className="rounded-2xl border border-border bg-white p-4">
                                    <div className="flex items-center justify-between">
                                        <p className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                                            Today&apos;s Progress
                                        </p>

                                        <span className="text-xs font-bold text-primary">
                                            {progressPercentage}%
                                        </span>
                                    </div>

                                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-border">
                                        <div
                                            className="h-full rounded-full bg-primary transition-all duration-500"
                                            style={{
                                                width: `${progressPercentage}%`,
                                            }}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* =====================================
                Desktop Missions
                ===================================== */}
                        <div className="hidden md:block">
                            <div className="divide-y divide-border">
                                {missions.map((mission) => {
                                    const isCompleted =
                                        completedMissions.includes(mission.id);

                                    const isActive =
                                        activeMission === mission.id;

                                    return (
                                        <div key={mission.id}>
                                            <div
                                                className={`flex items-center gap-5 px-7 py-5 transition-all duration-300 ${isCompleted
                                                        ? "bg-success-light/20"
                                                        : "bg-white"
                                                    }`}
                                            >
                                                {/* Completion Button */}
                                                <button
                                                    type="button"
                                                    aria-label={
                                                        isCompleted
                                                            ? `Mark ${mission.title} as incomplete`
                                                            : `Mark ${mission.title} as complete`
                                                    }
                                                    aria-pressed={isCompleted}
                                                    onClick={() =>
                                                        toggleMission(mission.id)
                                                    }
                                                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border outline-none transition-all duration-300 focus-visible:ring-2 focus-visible:ring-primary/30 ${isCompleted
                                                            ? "border-success bg-success text-white"
                                                            : "border-border bg-background text-text-muted hover:border-primary/30 hover:text-primary"
                                                        }`}
                                                >
                                                    {isCompleted ? "✓" : ""}
                                                </button>

                                                {/* Number */}
                                                <span className="hidden text-xs font-bold tracking-wider text-primary lg:block">
                                                    {mission.number}
                                                </span>

                                                {/* Mission Content */}
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <p
                                                            className={`text-sm font-bold tracking-tight transition-all duration-300 ${isCompleted
                                                                    ? "text-text-muted line-through"
                                                                    : "text-text-primary"
                                                                }`}
                                                        >
                                                            {mission.title}
                                                        </p>

                                                        <span className="rounded-full bg-primary-light px-2.5 py-1 text-[9px] font-semibold text-primary">
                                                            {mission.category}
                                                        </span>
                                                    </div>

                                                    <p className="mt-1 text-xs leading-5 text-text-muted">
                                                        {mission.description}
                                                    </p>

                                                    <div className="mt-3 flex flex-wrap gap-2">
                                                        <span className="rounded-lg border border-border bg-background px-2.5 py-1 text-[10px] font-medium text-text-secondary">
                                                            {mission.skill}
                                                        </span>

                                                        <span className="rounded-lg border border-border bg-background px-2.5 py-1 text-[10px] font-medium text-text-secondary">
                                                            {mission.duration}
                                                        </span>
                                                    </div>
                                                </div>

                                                {/* Details Button */}
                                                <button
                                                    type="button"
                                                    aria-expanded={isActive}
                                                    onClick={() =>
                                                        toggleDetails(mission.id)
                                                    }
                                                    className="shrink-0 text-xs font-semibold text-primary outline-none focus-visible:underline"
                                                >
                                                    {isActive
                                                        ? "Hide details"
                                                        : "View mission"}
                                                </button>
                                            </div>

                                            {/* Expanded Mission */}
                                            <div
                                                className={`grid transition-all duration-300 ease-out ${isActive
                                                        ? "grid-rows-[1fr] opacity-100"
                                                        : "grid-rows-[0fr] opacity-0"
                                                    }`}
                                            >
                                                <div className="overflow-hidden">
                                                    <div className="border-t border-border bg-background px-7 py-4 pl-[84px]">
                                                        <p className="text-xs leading-5 text-text-muted">
                                                            <span className="font-semibold text-text-secondary">
                                                                Example mission action:
                                                            </span>{" "}
                                                            {mission.action}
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
                Mobile Missions
                ===================================== */}
                        <div className="space-y-3 bg-background p-4 md:hidden">
                            {missions.map((mission) => {
                                const isCompleted =
                                    completedMissions.includes(mission.id);

                                const isActive =
                                    activeMission === mission.id;

                                return (
                                    <div
                                        key={mission.id}
                                        className={`rounded-2xl border p-4 transition-all duration-300 ${isCompleted
                                                ? "border-success/20 bg-success-light/20"
                                                : "border-border bg-white"
                                            }`}
                                    >
                                        {/* Top Row */}
                                        <div className="flex items-start gap-3">
                                            {/* Completion */}
                                            <button
                                                type="button"
                                                aria-label={
                                                    isCompleted
                                                        ? `Mark ${mission.title} as incomplete`
                                                        : `Mark ${mission.title} as complete`
                                                }
                                                aria-pressed={isCompleted}
                                                onClick={() =>
                                                    toggleMission(mission.id)
                                                }
                                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border outline-none transition-all duration-300 focus-visible:ring-2 focus-visible:ring-primary/30 ${isCompleted
                                                        ? "border-success bg-success text-white"
                                                        : "border-border bg-background text-text-muted"
                                                    }`}
                                            >
                                                {isCompleted ? "✓" : ""}
                                            </button>

                                            {/* Mission */}
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-start justify-between gap-2">
                                                    <div>
                                                        <p className="text-[9px] font-bold tracking-wider text-primary">
                                                            {mission.number}
                                                        </p>

                                                        <h4
                                                            className={`mt-1 text-sm font-bold tracking-tight ${isCompleted
                                                                    ? "text-text-muted line-through"
                                                                    : "text-text-primary"
                                                                }`}
                                                        >
                                                            {mission.title}
                                                        </h4>
                                                    </div>

                                                    <span className="shrink-0 rounded-full bg-primary-light px-2.5 py-1 text-[9px] font-semibold text-primary">
                                                        {mission.category}
                                                    </span>
                                                </div>

                                                <p className="mt-2 text-xs leading-5 text-text-secondary">
                                                    {mission.description}
                                                </p>

                                                {/* Meta */}
                                                <div className="mt-3 flex flex-wrap gap-2">
                                                    <span className="rounded-lg border border-border bg-background px-2 py-1 text-[9px] font-medium text-text-secondary">
                                                        {mission.skill}
                                                    </span>

                                                    <span className="rounded-lg border border-border bg-background px-2 py-1 text-[9px] font-medium text-text-secondary">
                                                        {mission.duration}
                                                    </span>
                                                </div>

                                                {/* Details */}
                                                <button
                                                    type="button"
                                                    aria-expanded={isActive}
                                                    onClick={() =>
                                                        toggleDetails(mission.id)
                                                    }
                                                    className="mt-4 text-[10px] font-semibold text-primary outline-none focus-visible:underline"
                                                >
                                                    {isActive
                                                        ? "Hide mission details"
                                                        : "View mission details"}
                                                </button>

                                                <div
                                                    className={`grid transition-all duration-300 ease-out ${isActive
                                                            ? "mt-3 grid-rows-[1fr] opacity-100"
                                                            : "mt-0 grid-rows-[0fr] opacity-0"
                                                        }`}
                                                >
                                                    <div className="overflow-hidden">
                                                        <div className="border-t border-border pt-3">
                                                            <p className="text-[10px] leading-5 text-text-muted">
                                                                <span className="font-semibold text-text-secondary">
                                                                    Example action:
                                                                </span>{" "}
                                                                {mission.action}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* =====================================
                Footer
                ===================================== */}
                        <div className="border-t border-border bg-white px-5 py-4 sm:px-7">
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                <p className="text-xs leading-5 text-text-muted">
                                    Small, consistent actions can turn a long-term
                                    roadmap into manageable daily progress.
                                </p>

                                <span className="shrink-0 text-xs font-semibold text-primary">
                                    Keep your orbit moving →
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
                        You don&apos;t need to change your entire career in one
                        day. You just need to take the right next step.
                    </p>

                    <p className="mt-2 text-sm font-semibold text-primary">
                        One mission. One day. One step forward.
                    </p>
                </div>
            </div>
        </section>
    );
}