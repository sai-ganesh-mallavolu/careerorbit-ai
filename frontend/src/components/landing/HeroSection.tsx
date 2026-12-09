"use client";

import Link from "next/link";
import { useState } from "react";

type OrbitCardId = "career-goal" | "skill-gap" | "roadmap" | "progress";

interface OrbitCard {
    id: OrbitCardId;
    number: string;
    category: string;
    title: string;
    description: string;
    details: string;
    color: "primary" | "ai" | "success" | "warning";
    position: string;
}

const orbitCards: OrbitCard[] = [
    {
        id: "career-goal",
        number: "01",
        category: "Direction",
        title: "Career Goal",
        description: "Find the path that fits you.",
        details:
            "Explore career paths based on your interests, strengths, skills, and long-term goals.",
        color: "primary",
        position:
            "left-0 top-[14%] sm:left-[5%] sm:top-[18%]",
    },
    {
        id: "skill-gap",
        number: "02",
        category: "Analysis",
        title: "Skill Gap",
        description: "Know what skills you need next.",
        details:
            "Compare your current skills with the capabilities required for your target career.",
        color: "ai",
        position:
            "right-0 top-[20%] sm:right-[2%] sm:top-[24%]",
    },
    {
        id: "roadmap",
        number: "03",
        category: "Action",
        title: "Roadmap",
        description: "Turn your gaps into a clear plan.",
        details:
            "Get a personalized learning path with milestones, projects, tasks, and assessments.",
        color: "success",
        position:
            "left-0 bottom-[17%] sm:left-[3%] sm:bottom-[19%]",
    },
    {
        id: "progress",
        number: "04",
        category: "Growth",
        title: "Progress",
        description: "Track your journey as you grow.",
        details:
            "Measure your learning progress and career readiness as you complete your journey.",
        color: "warning",
        position:
            "right-0 bottom-[10%] sm:right-[2%] sm:bottom-[12%]",
    },
];

const colorStyles = {
    primary: {
        badge: "bg-primary-light text-primary",
        accent: "bg-primary",
        text: "text-primary",
        ring: "ring-primary/20",
    },
    ai: {
        badge: "bg-ai-light text-ai",
        accent: "bg-ai",
        text: "text-ai",
        ring: "ring-ai/20",
    },
    success: {
        badge: "bg-success-light text-success",
        accent: "bg-success",
        text: "text-success",
        ring: "ring-success/20",
    },
    warning: {
        badge: "bg-warning-light text-warning",
        accent: "bg-warning",
        text: "text-warning",
        ring: "ring-warning/20",
    },
};

export default function HeroSection() {
    const [activeCard, setActiveCard] =
        useState<OrbitCardId | null>(null);

    const handleCardClick = (cardId: OrbitCardId) => {
        setActiveCard((current) =>
            current === cardId ? null : cardId,
        );
    };

    return (
        <section className="relative overflow-hidden bg-background">
            {/* =========================================
          Background Decoration
          ========================================= */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-0 h-[420px] w-[760px] -translate-x-1/2 rounded-full bg-primary-light/50 blur-3xl sm:h-[500px] sm:w-[900px]"
            />

            <div className="relative mx-auto grid min-h-auto max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 sm:py-20 lg:min-h-[calc(100vh-4rem)] lg:grid-cols-2 lg:gap-16 lg:px-8 lg:py-24">

                {/* =========================================
            LEFT — HERO CONTENT
            ========================================= */}
                <div className="max-w-2xl text-center lg:text-left">

                    {/* Eyebrow */}
                    <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary-light px-3.5 py-1.5 text-sm font-semibold text-primary">
                        <span
                            aria-hidden="true"
                            className="h-1.5 w-1.5 rounded-full bg-primary"
                        />

                        AI-Powered Career Navigation
                    </div>

                    {/* Heading */}
                    <h1 className="text-4xl font-bold leading-[1.08] tracking-tight text-text-primary sm:text-5xl lg:text-6xl xl:text-7xl">
                        Your Career Journey,
                        <span className="mt-2 block text-primary">
                            Clearly Mapped.
                        </span>
                    </h1>

                    {/* Description */}
                    <p className="mx-auto mt-6 max-w-xl text-base leading-7 text-text-secondary sm:text-lg sm:leading-8 lg:mx-0">
                        Discover the right career path, understand your skill gaps,
                        build a personalized roadmap, and track your progress — all
                        in one place.
                    </p>

                    {/* CTA Buttons */}
                    <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
                        <Link
                            href="/register"
                            className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-white shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-primary-dark hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:w-auto"
                        >
                            Find My Career Path

                            <span
                                aria-hidden="true"
                                className="ml-2"
                            >
                                →
                            </span>
                        </Link>

                        <a
                            href="#how-it-works"
                            className="inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-border bg-white px-6 py-3 text-sm font-semibold text-text-primary transition-all duration-200 hover:border-border-strong hover:bg-slate-50 sm:w-auto"
                        >
                            See How It Works
                        </a>
                    </div>

                    {/* Positioning */}
                    <div className="mt-8 flex flex-col items-center gap-2 text-sm text-text-muted sm:flex-row sm:justify-center lg:justify-start">
                        <span>
                            Built for students and early-career professionals
                        </span>
                    </div>
                </div>

                {/* =========================================
            RIGHT — CAREER ORBIT
            ========================================= */}
                <div className="relative mx-auto flex w-full max-w-[460px] items-center justify-center sm:max-w-xl lg:max-w-none">

                    <div className="relative aspect-square w-full max-w-[430px] sm:max-w-[500px]">

                        {/* Outer Orbit */}
                        <div
                            aria-hidden="true"
                            className="absolute inset-[8%] rounded-full border border-primary/10"
                        />

                        {/* Middle Orbit */}
                        <div
                            aria-hidden="true"
                            className="absolute inset-[20%] rounded-full border border-primary/15"
                        />

                        {/* Inner Orbit */}
                        <div
                            aria-hidden="true"
                            className="absolute inset-[32%] rounded-full border border-ai/20"
                        />

                        {/* Dashed Orbit */}
                        <div
                            aria-hidden="true"
                            className="absolute left-1/2 top-1/2 h-[78%] w-[78%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-primary/20"
                        />

                        {/* =====================================
                CENTER — CAREER ORBIT
                ===================================== */}
                        <div
                            className={`absolute left-1/2 top-1/2 flex h-24 w-24 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border border-primary/20 bg-white shadow-lg transition-all duration-300 sm:h-36 sm:w-36 ${activeCard ? "scale-[0.97]" : "scale-100"
                                }`}
                        >
                            <span className="text-[9px] font-semibold uppercase tracking-wider text-text-muted sm:text-xs">
                                Your
                            </span>

                            <span className="mt-0.5 text-base font-bold tracking-tight text-text-primary sm:mt-1 sm:text-xl">
                                Career
                            </span>

                            <span className="text-base font-bold text-primary sm:text-xl">
                                Orbit
                            </span>
                        </div>

                        {/* =====================================
                INTERACTIVE CARDS
                Same content on Desktop + Mobile
                ===================================== */}
                        {orbitCards.map((card) => {
                            const styles = colorStyles[card.color];
                            const isActive = activeCard === card.id;

                            return (
                                <button
                                    key={card.id}
                                    type="button"
                                    aria-expanded={isActive}
                                    aria-label={`${card.title}. ${isActive
                                            ? "Collapse details"
                                            : "Show more details"
                                        }`}
                                    onClick={() =>
                                        handleCardClick(card.id)
                                    }
                                    onMouseEnter={() =>
                                        setActiveCard(card.id)
                                    }
                                    onMouseLeave={() =>
                                        setActiveCard(null)
                                    }
                                    className={`group absolute ${card.position} z-10 w-[138px] cursor-pointer rounded-2xl border bg-white p-3 text-left outline-none transition-all duration-300 ease-out sm:w-44 sm:p-4 ${isActive
                                            ? `z-30 border-primary/30 shadow-xl ring-2 ${styles.ring}`
                                            : "border-border shadow-md hover:z-30 hover:shadow-lg"
                                        }`}
                                >
                                    {/* Accent */}
                                    <span
                                        aria-hidden="true"
                                        className={`absolute left-0 top-5 h-8 w-1 rounded-r-full ${styles.accent} transition-opacity duration-200 ${isActive
                                                ? "opacity-100"
                                                : "opacity-0 group-hover:opacity-100"
                                            }`}
                                    />

                                    {/* =================================
                      Header
                      ================================= */}
                                    <div className="mb-2 flex items-center gap-1.5 sm:gap-2">
                                        <span
                                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold sm:h-8 sm:w-8 sm:text-sm ${styles.badge}`}
                                        >
                                            {card.number}
                                        </span>

                                        <span className="text-[9px] font-semibold uppercase tracking-wide text-text-muted sm:text-xs">
                                            {card.category}
                                        </span>
                                    </div>

                                    {/* =================================
                      Title
                      ================================= */}
                                    <p className="text-xs font-semibold text-text-primary sm:text-sm">
                                        {card.title}
                                    </p>

                                    {/* =================================
                      Description
                      ================================= */}
                                    <p className="mt-1 text-[11px] leading-4 text-text-muted sm:text-xs sm:leading-5">
                                        {card.description}
                                    </p>

                                    {/* =================================
                      SAME DETAILS — ALL DEVICES
                      ================================= */}
                                    <div
                                        className={`overflow-hidden transition-all duration-300 ease-out ${isActive
                                                ? "mt-3 max-h-48 opacity-100"
                                                : "mt-0 max-h-0 opacity-0"
                                            }`}
                                    >
                                        <div className="border-t border-border pt-3">

                                            <p className="text-[10px] leading-4 text-text-secondary sm:text-xs sm:leading-5">
                                                {card.details}
                                            </p>

                                            <span
                                                className={`mt-2 inline-flex items-center text-[10px] font-semibold sm:text-xs ${styles.text}`}
                                            >
                                                Explore

                                                <span
                                                    aria-hidden="true"
                                                    className="ml-1"
                                                >
                                                    →
                                                </span>
                                            </span>

                                        </div>
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>
        </section>
    );
}