"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";

export default function RegisterPage() {
    const router = useRouter();
    const { register, isAuthenticated, isLoading } = useAuth();

    const [fullName, setFullName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [termsAccepted, setTermsAccepted] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!isLoading && isAuthenticated) {
            router.replace("/dashboard");
        }
    }, [isAuthenticated, isLoading, router]);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError(null);

        const trimmedName = fullName.trim();
        const trimmedEmail = email.trim();

        if (!trimmedEmail || !password) {
            setError("Please fill in your email address and password.");
            return;
        }

        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        if (!termsAccepted) {
            setError("Please accept the CareerOrbit AI terms to create your account.");
            return;
        }

        setSubmitting(true);
        try {
            const response = await register(trimmedEmail, password);

            if (typeof window !== "undefined") {
                if (trimmedName) {
                    window.sessionStorage.setItem("careerorbit_prefill_name", trimmedName);
                }
                window.sessionStorage.setItem(
                    "careerorbit_pending_verify_email",
                    response.email,
                );
            }

            router.push(
                `/verify-email?email=${encodeURIComponent(response.email)}`,
            );
        } catch (err) {
            if (err instanceof ApiError) {
                setError(err.message);
            } else {
                setError(
                    "Something went wrong while creating your account. Please try again.",
                );
            }
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <main className="min-h-screen bg-background">
            <div className="flex min-h-screen flex-col lg:flex-row">
                {/* Left — Brand / Message */}
                <section className="hidden bg-primary lg:flex lg:w-1/2 lg:flex-col lg:justify-between lg:p-12 xl:p-16">
                    <div>
                        <Link
                            href="/"
                            className="inline-flex items-center gap-3 text-white"
                            aria-label="CareerOrbit AI home"
                        >
                            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-base font-bold text-primary">
                                C
                            </span>

                            <span className="text-xl font-bold tracking-tight">
                                CareerOrbit <span className="text-white/70">AI</span>
                            </span>
                        </Link>
                    </div>

                    <div className="max-w-lg">
                        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5">
                            <span
                                aria-hidden="true"
                                className="h-1.5 w-1.5 rounded-full bg-white"
                            />
                            <span className="text-xs font-semibold uppercase tracking-wider text-white/80">
                                AI-Powered Career Navigation
                            </span>
                        </div>

                        <h1 className="text-4xl font-bold leading-tight text-white xl:text-5xl">
                            Start mapping your career with clarity.
                        </h1>

                        <p className="mt-6 max-w-md text-base leading-7 text-white/70">
                            Create your CareerOrbit account and turn your career goal
                            into a structured journey of skills, projects, learning,
                            and progress.
                        </p>

                        <div className="mt-10 space-y-3">
                            <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/10 px-4 py-3">
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-sm font-bold text-white">
                                    01
                                </span>

                                <div>
                                    <p className="text-sm font-semibold text-white">
                                        Verify your email
                                    </p>
                                    <p className="mt-0.5 text-xs text-white/55">
                                        Activate your account with a 6-digit security code.
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/10 px-4 py-3">
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-sm font-bold text-white">
                                    02
                                </span>

                                <div>
                                    <p className="text-sm font-semibold text-white">
                                        Understand your gaps
                                    </p>
                                    <p className="mt-0.5 text-xs text-white/55">
                                        Know which skills need your attention.
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/10 px-4 py-3">
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-sm font-bold text-white">
                                    03
                                </span>

                                <div>
                                    <p className="text-sm font-semibold text-white">
                                        Build your roadmap
                                    </p>
                                    <p className="mt-0.5 text-xs text-white/55">
                                        Turn your gaps into actionable next steps.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <p className="text-xs text-white/45">
                        Career guidance for students and early-career professionals.
                    </p>
                </section>

                {/* Right — Register Form */}
                <section className="flex min-h-screen flex-1 items-center justify-center px-4 py-10 sm:px-6 lg:px-12 xl:px-20">
                    <div className="w-full max-w-md">
                        {/* Mobile Brand */}
                        <div className="mb-10 flex justify-center lg:hidden">
                            <Link
                                href="/"
                                className="inline-flex items-center gap-3"
                                aria-label="CareerOrbit AI home"
                            >
                                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-base font-bold text-white shadow-sm">
                                    C
                                </span>

                                <span className="text-xl font-bold tracking-tight text-text-primary">
                                    CareerOrbit <span className="text-primary">AI</span>
                                </span>
                            </Link>
                        </div>

                        {/* Heading */}
                        <div>
                            <p className="text-sm font-semibold text-primary">
                                Get started
                            </p>

                            <h2 className="mt-2 text-3xl font-bold tracking-tight text-text-primary">
                                Create your account
                            </h2>

                            <p className="mt-3 text-sm leading-6 text-text-secondary">
                                We&apos;ll send a 6-digit verification code to your email to
                                activate your account.
                            </p>
                        </div>

                        {/* Error Alert */}
                        {error && (
                            <div
                                role="alert"
                                className="mt-6 rounded-xl border border-danger/20 bg-danger-light px-4 py-3 text-sm font-medium text-danger"
                            >
                                {error}
                            </div>
                        )}

                        {/* Form */}
                        <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
                            {/* Full Name */}
                            <div>
                                <label
                                    htmlFor="full-name"
                                    className="mb-2 block text-sm font-semibold text-text-primary"
                                >
                                    Full name
                                </label>

                                <input
                                    id="full-name"
                                    name="fullName"
                                    type="text"
                                    autoComplete="name"
                                    value={fullName}
                                    onChange={(e) => setFullName(e.target.value)}
                                    disabled={submitting}
                                    placeholder="Enter your full name"
                                    className="h-12 w-full rounded-xl border border-border bg-white px-4 text-sm text-text-primary outline-none transition-all placeholder:text-text-muted focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:cursor-not-allowed disabled:opacity-60"
                                />
                            </div>

                            {/* Email */}
                            <div>
                                <label
                                    htmlFor="email"
                                    className="mb-2 block text-sm font-semibold text-text-primary"
                                >
                                    Email address
                                </label>

                                <input
                                    id="email"
                                    name="email"
                                    type="email"
                                    autoComplete="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    disabled={submitting}
                                    placeholder="you@example.com"
                                    className="h-12 w-full rounded-xl border border-border bg-white px-4 text-sm text-text-primary outline-none transition-all placeholder:text-text-muted focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:cursor-not-allowed disabled:opacity-60"
                                />
                            </div>

                            {/* Password */}
                            <div>
                                <label
                                    htmlFor="password"
                                    className="mb-2 block text-sm font-semibold text-text-primary"
                                >
                                    Password
                                </label>

                                <input
                                    id="password"
                                    name="password"
                                    type="password"
                                    autoComplete="new-password"
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    disabled={submitting}
                                    placeholder="Create a password"
                                    className="h-12 w-full rounded-xl border border-border bg-white px-4 text-sm text-text-primary outline-none transition-all placeholder:text-text-muted focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:cursor-not-allowed disabled:opacity-60"
                                />

                                <p className="mt-2 text-xs leading-5 text-text-muted">
                                    At least 8 characters with uppercase, lowercase, and a
                                    number (e.g. CareerOrbit#2026).
                                </p>
                            </div>

                            {/* Confirm Password */}
                            <div>
                                <label
                                    htmlFor="confirm-password"
                                    className="mb-2 block text-sm font-semibold text-text-primary"
                                >
                                    Confirm password
                                </label>

                                <input
                                    id="confirm-password"
                                    name="confirmPassword"
                                    type="password"
                                    autoComplete="new-password"
                                    required
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    disabled={submitting}
                                    placeholder="Confirm your password"
                                    className="h-12 w-full rounded-xl border border-border bg-white px-4 text-sm text-text-primary outline-none transition-all placeholder:text-text-muted focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:cursor-not-allowed disabled:opacity-60"
                                />
                            </div>

                            {/* Terms */}
                            <div className="flex items-start gap-3">
                                <input
                                    id="terms"
                                    name="terms"
                                    type="checkbox"
                                    checked={termsAccepted}
                                    onChange={(e) => setTermsAccepted(e.target.checked)}
                                    disabled={submitting}
                                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-border text-primary accent-primary focus:ring-primary/20"
                                />

                                <label
                                    htmlFor="terms"
                                    className="text-xs leading-5 text-text-secondary"
                                >
                                    I agree to the CareerOrbit AI terms and understand that
                                    career guidance does not guarantee employment or any
                                    specific career outcome.
                                </label>
                            </div>

                            {/* Create Account Button */}
                            <button
                                type="submit"
                                disabled={submitting}
                                className="h-12 w-full rounded-xl bg-primary px-5 text-sm font-bold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-primary-dark hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
                            >
                                {submitting ? "Sending verification code..." : "Create account"}
                            </button>
                        </form>

                        {/* Divider */}
                        <div className="my-7 flex items-center gap-4">
                            <div className="h-px flex-1 bg-border" />
                            <span className="text-xs text-text-muted">or</span>
                            <div className="h-px flex-1 bg-border" />
                        </div>

                        {/* Login */}
                        <p className="text-center text-sm text-text-secondary">
                            Already have an account?{" "}
                            <Link
                                href="/login"
                                className="font-semibold text-primary transition-colors hover:text-primary-dark"
                            >
                                Sign in
                            </Link>
                        </p>

                        {/* Trust Note */}
                        <div className="mt-8 rounded-xl border border-border bg-slate-50 px-4 py-3">
                            <p className="text-center text-xs leading-5 text-text-muted">
                                Protected with 6-digit OTP email verification, Argon2id
                                password hashing, and HTTP-only session cookies.
                            </p>
                        </div>

                        {/* Back Home */}
                        <div className="mt-6 text-center">
                            <Link
                                href="/"
                                className="text-xs font-medium text-text-muted transition-colors hover:text-primary"
                            >
                                ← Back to home
                            </Link>
                        </div>
                    </div>
                </section>
            </div>
        </main>
    );
}