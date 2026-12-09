"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { useAuth } from "@/context/AuthContext";
import { ApiError, api } from "@/lib/api";

interface OnboardingStatusResponse {
    onboarding_completed: boolean;
}

export default function LoginPage() {
    const router = useRouter();
    const { login, resendVerification, isAuthenticated, isLoading } = useAuth();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [remember, setRemember] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [needsVerificationEmail, setNeedsVerificationEmail] = useState<string | null>(
        null,
    );
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!isLoading && isAuthenticated) {
            router.replace("/dashboard");
        }
    }, [isAuthenticated, isLoading, router]);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError(null);
        setNeedsVerificationEmail(null);

        const trimmedEmail = email.trim();
        if (!trimmedEmail || !password) {
            setError("Please enter both your email address and password.");
            return;
        }

        setSubmitting(true);
        try {
            await login(trimmedEmail, password);

            try {
                const onboarding = await api.get<OnboardingStatusResponse>(
                    "/api/v1/onboarding",
                );
                router.push(
                    onboarding.onboarding_completed ? "/dashboard" : "/onboarding",
                );
            } catch {
                router.push("/dashboard");
            }
        } catch (err) {
            if (err instanceof ApiError) {
                if (err.code === "EMAIL_NOT_VERIFIED") {
                    setNeedsVerificationEmail(trimmedEmail);
                    if (typeof window !== "undefined") {
                        window.sessionStorage.setItem(
                            "careerorbit_pending_verify_email",
                            trimmedEmail,
                        );
                    }
                    // Best-effort fresh OTP send (respects server cooldown if recently sent)
                    void resendVerification(trimmedEmail).catch(() => { });
                }
                setError(err.message);
            } else {
                setError("Something went wrong while signing in. Please try again.");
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
                            Keep your career journey moving forward.
                        </h1>

                        <p className="mt-6 max-w-md text-base leading-7 text-white/70">
                            Return to your CareerOrbit, understand where you stand,
                            and continue building the skills that move you toward your
                            career goal.
                        </p>

                        <div className="mt-10 grid max-w-md grid-cols-3 gap-3">
                            <div className="rounded-xl border border-white/15 bg-white/10 p-4">
                                <p className="text-xl font-bold text-white">01</p>
                                <p className="mt-1 text-xs leading-5 text-white/60">
                                    Discover
                                </p>
                            </div>

                            <div className="rounded-xl border border-white/15 bg-white/10 p-4">
                                <p className="text-xl font-bold text-white">02</p>
                                <p className="mt-1 text-xs leading-5 text-white/60">
                                    Build
                                </p>
                            </div>

                            <div className="rounded-xl border border-white/15 bg-white/10 p-4">
                                <p className="text-xl font-bold text-white">03</p>
                                <p className="mt-1 text-xs leading-5 text-white/60">
                                    Grow
                                </p>
                            </div>
                        </div>
                    </div>

                    <p className="text-xs text-white/45">
                        Career guidance for students and early-career professionals.
                    </p>
                </section>

                {/* Right — Login Form */}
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
                                Welcome back
                            </p>

                            <h2 className="mt-2 text-3xl font-bold tracking-tight text-text-primary">
                                Sign in to your account
                            </h2>

                            <p className="mt-3 text-sm leading-6 text-text-secondary">
                                Continue your career journey from where you left off.
                            </p>
                        </div>

                        {/* Error Alert */}
                        {error && (
                            <div
                                role="alert"
                                className="mt-6 rounded-xl border border-danger/20 bg-danger-light px-4 py-3 text-sm font-medium text-danger"
                            >
                                <p>{error}</p>
                                {needsVerificationEmail && (
                                    <Link
                                        href={`/verify-email?email=${encodeURIComponent(
                                            needsVerificationEmail,
                                        )}`}
                                        className="mt-2 inline-flex font-bold underline hover:opacity-80"
                                    >
                                        Enter 6-digit verification code →
                                    </Link>
                                )}
                            </div>
                        )}

                        {/* Form */}
                        <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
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
                                <div className="mb-2 flex items-center justify-between">
                                    <label
                                        htmlFor="password"
                                        className="block text-sm font-semibold text-text-primary"
                                    >
                                        Password
                                    </label>

                                    <Link
                                        href="/forgot-password"
                                        className="text-xs font-semibold text-primary transition-colors hover:text-primary-dark"
                                    >
                                        Forgot password?
                                    </Link>
                                </div>

                                <input
                                    id="password"
                                    name="password"
                                    type="password"
                                    autoComplete="current-password"
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    disabled={submitting}
                                    placeholder="Enter your password"
                                    className="h-12 w-full rounded-xl border border-border bg-white px-4 text-sm text-text-primary outline-none transition-all placeholder:text-text-muted focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:cursor-not-allowed disabled:opacity-60"
                                />
                            </div>

                            {/* Remember Me */}
                            <div className="flex items-center gap-3">
                                <input
                                    id="remember"
                                    name="remember"
                                    type="checkbox"
                                    checked={remember}
                                    onChange={(e) => setRemember(e.target.checked)}
                                    disabled={submitting}
                                    className="h-4 w-4 rounded border-border text-primary accent-primary focus:ring-primary/20"
                                />

                                <label
                                    htmlFor="remember"
                                    className="text-sm text-text-secondary"
                                >
                                    Remember me
                                </label>
                            </div>

                            {/* Login Button */}
                            <button
                                type="submit"
                                disabled={submitting}
                                className="h-12 w-full rounded-xl bg-primary px-5 text-sm font-bold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-primary-dark hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
                            >
                                {submitting ? "Signing in..." : "Sign in"}
                            </button>
                        </form>

                        {/* Divider */}
                        <div className="my-7 flex items-center gap-4">
                            <div className="h-px flex-1 bg-border" />
                            <span className="text-xs text-text-muted">or</span>
                            <div className="h-px flex-1 bg-border" />
                        </div>

                        {/* Register */}
                        <p className="text-center text-sm text-text-secondary">
                            Don&apos;t have an account?{" "}
                            <Link
                                href="/register"
                                className="font-semibold text-primary transition-colors hover:text-primary-dark"
                            >
                                Create an account
                            </Link>
                        </p>

                        {/* Trust Note */}
                        <div className="mt-8 rounded-xl border border-border bg-slate-50 px-4 py-3">
                            <p className="text-center text-xs leading-5 text-text-muted">
                                Protected with HTTP-only session cookies and CSRF security.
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