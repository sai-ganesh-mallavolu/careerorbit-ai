"use client";

import { useState } from "react";

interface FAQ {
    question: string;
    answer: string;
}

const faqs: FAQ[] = [
    {
        question: "What is CareerOrbit AI?",
        answer:
            "CareerOrbit AI is an AI-powered career navigation platform designed to help students and early-career professionals understand their career direction, identify skill gaps, build a personalized roadmap, and track their progress in one place.",
    },
    {
        question: "What is Orbit Score™?",
        answer:
            "Orbit Score™ is a career-readiness indicator that summarizes factors such as your skills, practical experience, learning progress, and alignment with your selected career goal. It is designed to help you understand where you currently stand and what areas need attention.",
    },
    {
        question: "Does Orbit Score guarantee a job?",
        answer:
            "No. Orbit Score is not a prediction or guarantee of employment, interviews, salary, or any specific career outcome. It is a readiness indicator intended to help you understand your current strengths and areas for improvement.",
    },
    {
        question: "How does CareerOrbit recommend career paths?",
        answer:
            "CareerOrbit can consider information such as your interests, skills, strengths, preferences, and career goals to help you explore suitable career directions. Recommendations are intended to support your decision-making, not make the decision for you.",
    },
    {
        question: "Will my roadmap be personalized?",
        answer:
            "Yes. The goal is to generate a roadmap around your selected career, current skill gaps, available learning time, progress, and priorities. As your profile and progress change, your roadmap can become more relevant to your current situation.",
    },
    {
        question: "What are Daily Orbit Missions™?",
        answer:
            "Daily Orbit Missions™ turn larger roadmap goals into smaller actions you can work on each day. Missions can include learning, practice, project work, or reflection activities based on your current priorities.",
    },
    {
        question: "Can AI recommendations be wrong?",
        answer:
            "Yes. AI systems can make mistakes or provide recommendations that may not fit every individual. CareerOrbit should therefore present recommendations as guidance, explain relevant factors where possible, and allow users to review and adjust their goals and information.",
    },
    {
        question: "How is my data protected?",
        answer:
            "CareerOrbit is designed with security and privacy as core requirements. Authentication, authorization, secure password hashing, protected sessions, server-side access controls, input validation, and careful handling of AI and database credentials will be part of the production architecture.",
    },
];

export default function FAQSection() {
    const [activeFAQ, setActiveFAQ] = useState<number | null>(null);

    const toggleFAQ = (index: number) => {
        setActiveFAQ((current) =>
            current === index ? null : index,
        );
    };

    return (
        <section
            id="faq"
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
                className="pointer-events-none absolute bottom-0 right-0 h-72 w-72 rounded-full bg-ai-light/25 blur-3xl"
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

                        Frequently Asked Questions
                    </div>

                    <h2 className="text-3xl font-bold leading-tight tracking-tight text-text-primary sm:text-4xl lg:text-5xl">
                        Questions? We&apos;ve Got{" "}
                        <span className="text-primary">Answers.</span>
                    </h2>

                    <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-text-secondary sm:text-lg sm:leading-8">
                        Everything you need to know about how CareerOrbit AI
                        helps you navigate your career journey.
                    </p>
                </div>

                {/* =========================================
            FAQ List
            ========================================= */}
                <div className="mx-auto mt-12 max-w-4xl sm:mt-14">
                    <div className="overflow-hidden rounded-3xl border border-border bg-background shadow-sm">
                        {faqs.map((faq, index) => {
                            const isActive = activeFAQ === index;

                            return (
                                <div
                                    key={faq.question}
                                    className={`border-b border-border last:border-b-0 ${isActive ? "bg-primary-light/20" : "bg-white"
                                        }`}
                                >
                                    <button
                                        type="button"
                                        aria-expanded={isActive}
                                        onClick={() => toggleFAQ(index)}
                                        className="flex w-full items-center justify-between gap-5 px-5 py-5 text-left outline-none transition-colors duration-200 hover:bg-primary-light/10 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/30 sm:px-7 sm:py-6"
                                    >
                                        <div className="flex min-w-0 items-start gap-4">
                                            <span
                                                aria-hidden="true"
                                                className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold transition-all duration-300 ${isActive
                                                        ? "bg-primary text-white"
                                                        : "bg-primary-light text-primary"
                                                    }`}
                                            >
                                                {String(index + 1).padStart(2, "0")}
                                            </span>

                                            <span className="pt-1 text-sm font-semibold leading-6 text-text-primary sm:text-base">
                                                {faq.question}
                                            </span>
                                        </div>

                                        <span
                                            aria-hidden="true"
                                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-primary/15 text-sm text-primary transition-all duration-300 ${isActive
                                                    ? "rotate-180 bg-primary-light"
                                                    : "bg-white"
                                                }`}
                                        >
                                            ↓
                                        </span>
                                    </button>

                                    {/* Answer */}
                                    <div
                                        className={`grid transition-all duration-300 ease-out ${isActive
                                                ? "grid-rows-[1fr] opacity-100"
                                                : "grid-rows-[0fr] opacity-0"
                                            }`}
                                    >
                                        <div className="overflow-hidden">
                                            <div className="px-5 pb-5 pl-16 sm:px-7 sm:pb-6 sm:pl-[76px]">
                                                <div className="border-l-2 border-primary/20 pl-4">
                                                    <p className="text-sm leading-6 text-text-secondary">
                                                        {faq.answer}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* =========================================
            Trust Note
            ========================================= */}
                <div className="mx-auto mt-10 max-w-4xl">
                    <div className="rounded-2xl border border-border bg-background p-5 sm:p-6">
                        <div className="flex items-start gap-3">
                            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-light text-xs font-bold text-primary">
                                i
                            </span>

                            <div>
                                <p className="text-sm font-semibold text-text-primary">
                                    Career guidance, not career guarantees.
                                </p>

                                <p className="mt-1 text-xs leading-5 text-text-muted sm:text-sm sm:leading-6">
                                    CareerOrbit AI is designed to help you make more
                                    informed career decisions and take structured
                                    action. Your career outcome depends on many factors
                                    beyond any AI system.
                                </p>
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
                        Your career journey is personal. Your tools should be
                        too.
                    </p>

                    <p className="mt-2 text-sm font-semibold text-primary">
                        Start navigating with clarity.
                    </p>
                </div>
            </div>
        </section>
    );
}