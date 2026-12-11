"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useAuth } from "@/context/AuthContext";

const publicNavigationItems = [
    {
        label: "Features",
        href: "/#orbit-score",
    },
    {
        label: "How It Works",
        href: "/#how-it-works",
    },
    {
        label: "Career Paths",
        href: "/#career-paths",
    },
];

const memberNavigationItems = [
    {
        label: "Dashboard",
        href: "/dashboard",
    },
    {
        label: "Roadmap",
        href: "/roadmap",
    },
    {
        label: "Missions",
        href: "/missions",
    },
    {
        label: "Career Twin",
        href: "/career-twin",
    },
];

export default function Navbar() {
    const router = useRouter();
    const { user, isAuthenticated, logout } = useAuth();
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    const closeMenu = () => {
        setIsMenuOpen(false);
    };

    const handleLogout = async () => {
        closeMenu();
        await logout();
        router.push("/login");
    };

    const navItems = isAuthenticated
        ? memberNavigationItems
        : publicNavigationItems;

    return (
        <header className="sticky top-0 z-50 border-b border-border bg-white/95 backdrop-blur-md">
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                {/* Brand */}
                <Link
                    href={isAuthenticated ? "/dashboard" : "/"}
                    onClick={closeMenu}
                    className="flex items-center gap-2"
                    aria-label="CareerOrbit AI home"
                >
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white shadow-sm">
                        <span className="text-lg font-bold">C</span>
                    </div>

                    <span className="text-lg font-bold tracking-tight text-text-primary">
                        CareerOrbit
                        <span className="text-primary"> AI</span>
                    </span>
                </Link>

                {/* Desktop Navigation */}
                <nav
                    className="hidden items-center gap-7 md:flex"
                    aria-label="Main navigation"
                >
                    {navItems.map((item) => (
                        <Link
                            key={item.href}
                            href={item.href}
                            className="text-sm font-medium text-text-secondary transition-colors hover:text-primary"
                        >
                            {item.label}
                        </Link>
                    ))}

                    {isAuthenticated && user?.is_admin && (
                        <Link
                            href="/admin"
                            className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3.5 py-1.5 text-sm font-semibold text-primary ring-1 ring-inset ring-indigo-200 transition-colors hover:bg-indigo-100"
                        >
                            <span className="h-2 w-2 rounded-full bg-primary" />
                            Admin
                        </Link>
                    )}
                </nav>

                {/* Desktop Actions */}
                <div className="hidden items-center gap-3 md:flex">
                    {isAuthenticated ? (
                        <>
                            <span className="max-w-[190px] truncate text-xs font-medium text-text-secondary">
                                {user?.email}
                            </span>
                            <button
                                type="button"
                                onClick={handleLogout}
                                className="rounded-lg border border-border px-3.5 py-2 text-sm font-semibold text-text-secondary transition-colors hover:bg-slate-100 hover:text-text-primary"
                            >
                                Log out
                            </button>
                        </>
                    ) : (
                        <>
                            <Link
                                href="/login"
                                className="rounded-lg px-4 py-2 text-sm font-semibold text-text-secondary transition-colors hover:bg-primary-light hover:text-primary"
                            >
                                Log in
                            </Link>

                            <Link
                                href="/register"
                                className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all hover:bg-primary-dark hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                            >
                                Get Started
                            </Link>
                        </>
                    )}
                </div>

                {/* Mobile Menu Button */}
                <button
                    type="button"
                    onClick={() => setIsMenuOpen((current) => !current)}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-text-secondary transition-colors hover:bg-slate-100 hover:text-text-primary md:hidden"
                    aria-label={
                        isMenuOpen
                            ? "Close navigation menu"
                            : "Open navigation menu"
                    }
                    aria-expanded={isMenuOpen}
                    aria-controls="mobile-navigation"
                >
                    <span className="sr-only">
                        {isMenuOpen ? "Close menu" : "Open menu"}
                    </span>

                    <span className="flex flex-col gap-1.5">
                        <span
                            className={`block h-0.5 w-5 bg-current transition-transform ${isMenuOpen ? "translate-y-2 rotate-45" : ""
                                }`}
                        />

                        <span
                            className={`block h-0.5 w-5 bg-current transition-opacity ${isMenuOpen ? "opacity-0" : "opacity-100"
                                }`}
                        />

                        <span
                            className={`block h-0.5 w-5 bg-current transition-transform ${isMenuOpen ? "-translate-y-2 -rotate-45" : ""
                                }`}
                        />
                    </span>
                </button>
            </div>

            {/* Mobile Navigation */}
            {isMenuOpen && (
                <div
                    id="mobile-navigation"
                    className="border-t border-border bg-white md:hidden"
                >
                    <nav
                        className="mx-auto flex max-w-7xl flex-col px-4 py-4 sm:px-6"
                        aria-label="Mobile navigation"
                    >
                        {navItems.map((item) => (
                            <Link
                                key={item.href}
                                href={item.href}
                                onClick={closeMenu}
                                className="rounded-lg px-3 py-3 text-sm font-medium text-text-secondary transition-colors hover:bg-primary-light hover:text-primary"
                            >
                                {item.label}
                            </Link>
                        ))}

                        {isAuthenticated && user?.is_admin && (
                            <Link
                                href="/admin"
                                onClick={closeMenu}
                                className="mt-1 rounded-lg bg-indigo-50 px-3 py-3 text-sm font-semibold text-primary"
                            >
                                Admin Console
                            </Link>
                        )}

                        <div className="mt-3 flex flex-col gap-2 border-t border-border pt-3">
                            {isAuthenticated ? (
                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    className="rounded-lg border border-border px-3 py-3 text-center text-sm font-semibold text-text-secondary transition-colors hover:bg-slate-100"
                                >
                                    Log out ({user?.email})
                                </button>
                            ) : (
                                <>
                                    <Link
                                        href="/login"
                                        onClick={closeMenu}
                                        className="rounded-lg px-3 py-3 text-center text-sm font-semibold text-text-secondary transition-colors hover:bg-slate-100"
                                    >
                                        Log in
                                    </Link>

                                    <Link
                                        href="/register"
                                        onClick={closeMenu}
                                        className="rounded-lg bg-primary px-3 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-primary-dark"
                                    >
                                        Get Started
                                    </Link>
                                </>
                            )}
                        </div>
                    </nav>
                </div>
            )}
        </header>
    );
}