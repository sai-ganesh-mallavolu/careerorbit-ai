import Link from "next/link";

export default function CTASection() {
    return (
        <section
            id="get-started"
            className="relative overflow-hidden bg-primary py-20 sm:py-24 lg:py-28"
        >
            {/* =========================================
          Background Decoration
          ========================================= */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-white/10 blur-3xl"
            />

            <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-32 -right-20 h-96 w-96 rounded-full bg-ai/20 blur-3xl"
            />

            <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10"
            />

            <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 h-[28rem] w-[28rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/5"
            />

            <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
                {/* =========================================
            Eyebrow
            ========================================= */}
                <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wide text-white sm:text-sm">
                    <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full bg-white"
                    />

                    Start Your Career Orbit
                </div>

                {/* =========================================
            Heading
            ========================================= */}
                <h2 className="mx-auto max-w-4xl text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl lg:text-6xl">
                    Your Career Journey Deserves a{" "}
                    <span className="text-white/80">Clearer Direction.</span>
                </h2>

                {/* =========================================
            Description
            ========================================= */}
                <p className="mx-auto mt-6 max-w-2xl text-base leading-7 text-white/75 sm:text-lg sm:leading-8">
                    Discover where you stand, understand what you need to
                    learn, and turn your career goal into a journey you can
                    actually follow.
                </p>

                {/* =========================================
            CTA Buttons
            ========================================= */}
                <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
                    <Link
                        href="/onboarding"
                        className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-white px-7 text-sm font-bold text-primary shadow-lg shadow-black/10 transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/95 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-primary sm:w-auto"
                    >
                        Find My Career Path
                        <span aria-hidden="true" className="ml-2">
                            →
                        </span>
                    </Link>

                    <a
                        href="#how-it-works"
                        className="inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-white/25 bg-white/10 px-7 text-sm font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:w-auto"
                    >
                        See How It Works
                    </a>
                </div>

                {/* =========================================
            Trust Points
            ========================================= */}
                <div className="mx-auto mt-10 flex max-w-2xl flex-wrap items-center justify-center gap-x-6 gap-y-3 text-xs text-white/65 sm:text-sm">
                    <div className="flex items-center gap-2">
                        <span
                            aria-hidden="true"
                            className="flex h-5 w-5 items-center justify-center rounded-full bg-white/10 text-[10px] text-white"
                        >
                            ✓
                        </span>

                        Built for students
                    </div>

                    <div className="flex items-center gap-2">
                        <span
                            aria-hidden="true"
                            className="flex h-5 w-5 items-center justify-center rounded-full bg-white/10 text-[10px] text-white"
                        >
                            ✓
                        </span>

                        AI-powered guidance
                    </div>

                    <div className="flex items-center gap-2">
                        <span
                            aria-hidden="true"
                            className="flex h-5 w-5 items-center justify-center rounded-full bg-white/10 text-[10px] text-white"
                        >
                            ✓
                        </span>

                        Career-readiness focused
                    </div>
                </div>

                {/* =========================================
            Disclaimer
            ========================================= */}
                <p className="mx-auto mt-8 max-w-xl text-[10px] leading-5 text-white/50 sm:text-xs">
                    CareerOrbit AI provides career guidance and readiness
                    insights. It does not guarantee employment, interviews,
                    salary, or any specific career outcome.
                </p>
            </div>
        </section>
    );
}