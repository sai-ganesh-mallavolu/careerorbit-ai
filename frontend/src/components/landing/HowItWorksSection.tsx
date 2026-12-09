"use client";

import { useState } from "react";

type StepId = "discover" | "analyze" | "build" | "grow";

interface Step {
    id: StepId;
    number: string;
    label: string;
    title: string;
    description: string;
    details: string;
}

const steps: Step[] = [
    {
        id: "discover",
        number: "01",
        label: "Direction",
        title: "Discover Your Career Path",
        description:
            "Understand which career directions align with your interests, strengths, skills, and goals.",
        details:
            "CareerOrbit helps you move from uncertainty to a focused career direction before you start investing time in the wrong skills.",
    },
    {
        id: "analyze",
        number: "02",
        label: "Analysis",
        title: "Understand Your Skill Gaps",
        description:
            "See where your current skills stand against the capabilities required for your target career.",
        details:
            "Instead of guessing what to learn next, identify the important gaps, their priority, and the areas that need your attention.",
    },
    {
        id: "build",
        number: "03",
        label: "Action",
        title: "Build Your Personal Roadmap",
        description:
            "Turn your skill gaps into a structured learning journey with clear milestones and practical tasks.",
        details:
            "Your roadmap connects skills, topics, projects, and assessments into a sequence that fits your goals and available time.",
    },
    {
        id: "grow",
        number: "04",
        label: "Growth",
        title: "Track Your Career Progress",
        description:
            "Measure your progress and understand how your career readiness changes as you keep learning.",
        details:
            "Track completed work, learning consistency, projects, and readiness signals so you always know where you are in your journey.",
    },
];

export default function HowItWorksSection() {
    const [activeStep, setActiveStep] =
        useState<StepId>("discover");

    const handleStepClick = (stepId: StepId) => {
        setActiveStep((current) =>
            current === stepId ? current : stepId,
        );
    };

    const selectedStep =
        steps.find((step) => step.id === activeStep) ?? steps[0];

    return (
        <div id="features">
            <section
                id="how-it-works"
                className="relative overflow-hidden bg-background py-20 sm:py-24 lg:py-28"
            >
                {/* =========================================
              Background Decoration
              ========================================= */}
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1/2 top-0 h-80 w-[700px] -translate-x-1/2 rounded-full bg-primary-light/30 blur-3xl"
                />

                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-0 right-0 h-64 w-64 rounded-full bg-ai-light/20 blur-3xl"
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

                            How CareerOrbit Works
                        </div>

                        {/* Heading */}
                        <h2 className="text-3xl font-bold leading-tight tracking-tight text-text-primary sm:text-4xl lg:text-5xl">
                            From Career{" "}
                            <span className="text-primary">Confusion</span>{" "}
                            to a Clear Path.
                        </h2>

                        {/* Description */}
                        <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-text-secondary sm:text-lg sm:leading-8">
                            CareerOrbit connects your career direction, skill gaps,
                            learning roadmap, and progress into one continuous journey.
                        </p>
                    </div>

                    {/* =========================================
                Desktop Step Navigation
                ========================================= */}
                    <div className="mx-auto mt-14 hidden max-w-5xl md:block">
                        <div className="relative">

                            {/* Connecting Line */}
                            <div
                                aria-hidden="true"
                                className="absolute left-[12%] right-[12%] top-7 h-px bg-border"
                            />

                            {/* Active Progress Line */}
                            <div
                                aria-hidden="true"
                                className="absolute left-[12%] top-7 h-px bg-primary transition-all duration-500"
                                style={{
                                    width:
                                        activeStep === "discover"
                                            ? "0%"
                                            : activeStep === "analyze"
                                                ? "25%"
                                                : activeStep === "build"
                                                    ? "50%"
                                                    : "76%",
                                }}
                            />

                            <div className="relative grid grid-cols-4">
                                {steps.map((step) => {
                                    const isActive = activeStep === step.id;

                                    return (
                                        <button
                                            key={step.id}
                                            type="button"
                                            aria-current={
                                                isActive ? "step" : undefined
                                            }
                                            onClick={() =>
                                                handleStepClick(step.id)
                                            }
                                            className="group flex flex-col items-center outline-none"
                                        >
                                            {/* Step Circle */}
                                            <span
                                                className={`relative z-10 flex h-14 w-14 items-center justify-center rounded-full border-4 border-background text-sm font-bold transition-all duration-300 ${isActive
                                                        ? "bg-primary text-white shadow-lg shadow-primary/20"
                                                        : "bg-white text-text-muted shadow-sm group-hover:border-primary/20 group-hover:text-primary"
                                                    }`}
                                            >
                                                {step.number}
                                            </span>

                                            {/* Label */}
                                            <span
                                                className={`mt-4 text-xs font-semibold uppercase tracking-wider transition-colors duration-200 ${isActive
                                                        ? "text-primary"
                                                        : "text-text-muted group-hover:text-text-secondary"
                                                    }`}
                                            >
                                                {step.label}
                                            </span>

                                            {/* Title */}
                                            <span
                                                className={`mt-1 max-w-[150px] text-center text-sm font-semibold transition-colors duration-200 ${isActive
                                                        ? "text-text-primary"
                                                        : "text-text-secondary"
                                                    }`}
                                            >
                                                {step.title}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    {/* =========================================
                Desktop Active Step Detail
                ========================================= */}
                    <div className="mx-auto mt-12 hidden max-w-4xl md:block">
                        <div className="relative overflow-hidden rounded-3xl border border-border bg-white p-7 shadow-sm lg:p-9">

                            {/* Accent */}
                            <div
                                aria-hidden="true"
                                className="absolute left-0 top-0 h-full w-1 bg-primary"
                            />

                            <div className="flex items-start gap-5">

                                {/* Number */}
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary-light text-sm font-bold text-primary">
                                    {selectedStep.number}
                                </div>

                                <div className="min-w-0">

                                    <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                                        Step {selectedStep.number} ·{" "}
                                        {selectedStep.label}
                                    </p>

                                    <h3 className="mt-2 text-xl font-bold tracking-tight text-text-primary lg:text-2xl">
                                        {selectedStep.title}
                                    </h3>

                                    <p className="mt-3 max-w-2xl text-sm leading-6 text-text-secondary lg:text-base lg:leading-7">
                                        {selectedStep.description}
                                    </p>

                                    <div className="mt-5 border-t border-border pt-5">
                                        <p className="text-sm leading-6 text-text-muted">
                                            {selectedStep.details}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* =========================================
                Mobile Steps
                Same Content
                ========================================= */}
                    <div className="mt-12 space-y-3 md:hidden">

                        {steps.map((step) => {
                            const isActive = activeStep === step.id;

                            return (
                                <button
                                    key={step.id}
                                    type="button"
                                    aria-expanded={isActive}
                                    onClick={() =>
                                        handleStepClick(step.id)
                                    }
                                    className={`group w-full rounded-2xl border bg-white p-5 text-left outline-none transition-all duration-300 focus-visible:ring-2 focus-visible:ring-primary/30 ${isActive
                                            ? "border-primary/25 shadow-md"
                                            : "border-border shadow-sm"
                                        }`}
                                >
                                    {/* Header */}
                                    <div className="flex items-center gap-4">

                                        <span
                                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold transition-colors duration-200 ${isActive
                                                    ? "bg-primary text-white"
                                                    : "bg-primary-light text-primary"
                                                }`}
                                        >
                                            {step.number}
                                        </span>

                                        <div className="min-w-0 flex-1">

                                            <p
                                                className={`text-[10px] font-semibold uppercase tracking-wider ${isActive
                                                        ? "text-primary"
                                                        : "text-text-muted"
                                                    }`}
                                            >
                                                {step.label}
                                            </p>

                                            <h3 className="mt-1 text-sm font-semibold text-text-primary">
                                                {step.title}
                                            </h3>
                                        </div>

                                        {/* Arrow */}
                                        <span
                                            aria-hidden="true"
                                            className={`text-lg text-primary transition-transform duration-300 ${isActive
                                                    ? "rotate-180"
                                                    : "rotate-0"
                                                }`}
                                        >
                                            ↓
                                        </span>
                                    </div>

                                    {/* Expanded Content */}
                                    <div
                                        className={`grid transition-all duration-300 ease-out ${isActive
                                                ? "mt-4 grid-rows-[1fr] opacity-100"
                                                : "mt-0 grid-rows-[0fr] opacity-0"
                                            }`}
                                    >
                                        <div className="overflow-hidden">

                                            <div className="border-t border-border pt-4">

                                                <p className="text-sm leading-6 text-text-secondary">
                                                    {step.description}
                                                </p>

                                                <p className="mt-4 text-xs leading-5 text-text-muted">
                                                    {step.details}
                                                </p>

                                            </div>
                                        </div>
                                    </div>
                                </button>
                            );
                        })}
                    </div>

                    {/* =========================================
                Bottom Statement
                ========================================= */}
                    <div className="mx-auto mt-14 max-w-2xl text-center sm:mt-16">

                        <div className="mx-auto mb-5 h-px w-16 bg-primary/20" />

                        <p className="text-base font-medium leading-7 text-text-secondary sm:text-lg">
                            One connected journey — from knowing where you want
                            to go, to knowing what to do next.
                        </p>

                        <p className="mt-2 text-sm font-semibold text-primary">
                            Your career path starts with clarity.
                        </p>
                    </div>
                </div>
            </section>
        </div>
    );
}