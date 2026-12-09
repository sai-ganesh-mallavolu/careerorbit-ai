import Link from "next/link";

const productLinks = [
    {
        label: "How It Works",
        href: "#how-it-works",
    },
    {
        label: "Orbit Score",
        href: "#orbit-score",
    },
    {
        label: "Skill Gap Analysis",
        href: "#skill-gap",
    },
    {
        label: "Career Paths",
        href: "#career-paths",
    },
    {
        label: "AI Roadmap",
        href: "#roadmap",
    },
    {
        label: "Career Twin",
        href: "#career-twin",
    },
    {
        label: "Daily Missions",
        href: "#missions",
    },
];

const resourceLinks = [
    {
        label: "FAQ",
        href: "#faq",
    },
    {
        label: "Get Started",
        href: "#get-started",
    },
    {
        label: "Find Your Career Path",
        href: "#get-started",
    },
];

const companyLinks = [
    {
        label: "Home",
        href: "#top",
    },
    {
        label: "Features",
        href: "#orbit-score",
    },
    {
        label: "How It Works",
        href: "#how-it-works",
    },
];

export default function Footer() {
    return (
        <footer
            id="footer"
            className="border-t border-border bg-white"
        >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                {/* =========================================
            Main Footer
            ========================================= */}
                <div className="grid gap-10 py-14 sm:py-16 lg:grid-cols-[1.5fr_1fr_1fr_1fr] lg:gap-12 lg:py-20">
                    {/* =====================================
              Brand
              ===================================== */}
                    <div className="max-w-sm">
                        <Link
                            href="#top"
                            className="inline-flex items-center gap-3 outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                        >
                            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-base font-bold text-white shadow-sm">
                                C
                            </span>

                            <span className="text-lg font-bold tracking-tight text-text-primary">
                                CareerOrbit{" "}
                                <span className="text-primary">AI</span>
                            </span>
                        </Link>

                        <p className="mt-5 text-sm leading-6 text-text-secondary">
                            AI-powered career navigation for students and
                            early-career professionals. Discover your direction,
                            understand your gaps, and keep moving forward.
                        </p>

                        <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary-light px-3 py-1.5">
                            <span
                                aria-hidden="true"
                                className="h-1.5 w-1.5 rounded-full bg-primary"
                            />

                            <span className="text-[10px] font-semibold uppercase tracking-wider text-primary sm:text-xs">
                                AI-Powered Career Navigation
                            </span>
                        </div>
                    </div>

                    {/* =====================================
              Product
              ===================================== */}
                    <div>
                        <h3 className="text-xs font-bold uppercase tracking-wider text-text-primary">
                            Product
                        </h3>

                        <ul className="mt-5 space-y-3">
                            {productLinks.map((link) => (
                                <li key={link.label}>
                                    <a
                                        href={link.href}
                                        className="text-sm text-text-secondary transition-colors duration-200 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                                    >
                                        {link.label}
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* =====================================
              Resources
              ===================================== */}
                    <div>
                        <h3 className="text-xs font-bold uppercase tracking-wider text-text-primary">
                            Resources
                        </h3>

                        <ul className="mt-5 space-y-3">
                            {resourceLinks.map((link) => (
                                <li key={link.label}>
                                    <a
                                        href={link.href}
                                        className="text-sm text-text-secondary transition-colors duration-200 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                                    >
                                        {link.label}
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* =====================================
              Company
              ===================================== */}
                    <div>
                        <h3 className="text-xs font-bold uppercase tracking-wider text-text-primary">
                            Explore
                        </h3>

                        <ul className="mt-5 space-y-3">
                            {companyLinks.map((link) => (
                                <li key={link.label}>
                                    <a
                                        href={link.href}
                                        className="text-sm text-text-secondary transition-colors duration-200 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                                    >
                                        {link.label}
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>

                {/* =========================================
            Footer Divider
            ========================================= */}
                <div className="h-px bg-border" />

                {/* =========================================
            Bottom Footer
            ========================================= */}
                <div className="flex flex-col gap-5 py-6 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs leading-5 text-text-muted">
                        © {new Date().getFullYear()} CareerOrbit AI. All rights
                        reserved.
                    </p>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                        <span className="text-xs text-text-muted">
                            Built for career clarity.
                        </span>

                        <span
                            aria-hidden="true"
                            className="hidden h-1 w-1 rounded-full bg-border-strong sm:block"
                        />

                        <span className="text-xs font-medium text-primary">
                            Keep moving forward →
                        </span>
                    </div>
                </div>
            </div>
        </footer>
    );
}