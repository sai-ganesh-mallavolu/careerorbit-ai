"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";

export default function ForgotPasswordPage() {
    const router = useRouter();
    const { forgotPassword } = useAuth();

    const [email, setEmail] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError(null);

        const trimmedEmail = email.trim();
        if (!trimmedEmail) {
            setError("Please enter your registered email address.");
            return;
        }

        setSubmitting(true);
        try {
            await forgotPassword(trimmedEmail);
            if (typeof window !== "undefined") {
                window.sessionStorage.setItem(
                    "careerorbit_reset_email",
                    trimmedEmail,
                );
            }
            router.push(
                `/reset-password?email=${encodeURIComponent(trimmedEmail)}`,
            );
        } catch (err) {
            if (err instanceof ApiError) {
                setError(err.message);
            } else {
                setError(
                    "Unable to process your password reset request. Please try again.",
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
                            Your career journey is worth protecting.
                        </h1>

                        <p className="mt-6 max-w-md text-base leading-7 text-white/70">
                            Keep your CareerOrbit account secure and get back to your
                            personalized career journey whenever you need it.
                        </p>

                        <div className="mt-10 rounded-2xl border border-white/15 bg-white/10 p-5">
                            <div className="flex items-start gap-4">
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-lg text-white">
                                    ✓
                                </span>

                                <div>
                                    <p className="text-sm font-semibold text-white">
                                        Secure 6-digit recovery code
                                    </p>

                                    <p className="mt-1 text-xs leading-5 text-white/60">
                                        We&apos;ll send a 10-minute verification code to
                                        your email and automatically revoke old sessions
                                        once you set a new password.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <p className="text-xs text-white/45">
                        Career guidance for students and early-career professionals.
                    </p>
                </section>

                {/* Right — Forgot Password Form */}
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

                        {/* Back to Login */}
                        <Link
                            href="/login"
                            className="inline-flex items-center text-sm font-medium text-text-muted transition-colors hover:text-primary"
                        >
                            ← Back to sign in
                        </Link>

                        <div className="mt-6">
                            <p className="text-sm font-semibold text-primary">
                                Account recovery
                            </p>

                            <h2 className="mt-2 text-3xl font-bold tracking-tight text-text-primary">
                                Forgot your password?
                            </h2>

                            <p className="mt-3 text-sm leading-6 text-text-secondary">
                                Enter your email address and we&apos;ll send you a 6-digit
                                code to reset your password.
                            </p>
                        </div>

                        {error && (
                            <div
                                role="alert"
                                className="mt-6 rounded-xl border border-danger/20 bg-danger-light px-4 py-3 text-sm font-medium text-danger"
                            >
                                {error}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
                            <div>
                                <label
                                    htmlFor="forgot-email"
                                    className="mb-2 block text-sm font-semibold text-text-primary"
                                >
                                    Email address
                                </label>

                                <input
                                    id="forgot-email"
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

                            <button
                                type="submit"
                                disabled={submitting}
                                className="h-12 w-full rounded-xl bg-primary px-5 text-sm font-bold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-primary-dark hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
                            >
                                {submitting
                                    ? "Sending reset code..."
                                    : "Send 6-digit reset code"}
                            </button>
                        </form>

                        <div className="mt-6 text-center">
                            <Link
                                href="/reset-password"
                                className="text-xs font-semibold text-primary transition-colors hover:text-primary-dark"
                            >
                                Already have a reset code? Enter it here →
                            </Link>
                        </div>
                    </div>
                </section>
            </div>
        </main>
    );
}