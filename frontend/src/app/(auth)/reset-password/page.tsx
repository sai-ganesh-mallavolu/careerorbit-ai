"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type FormEvent } from "react";

import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";

function ResetPasswordForm() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { resetPassword, forgotPassword } = useAuth();

    const [email, setEmail] = useState("");
    const [otpCode, setOtpCode] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [cooldown, setCooldown] = useState(60);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [resending, setResending] = useState(false);

    useEffect(() => {
        const paramEmail = searchParams.get("email")?.trim() ?? "";
        if (paramEmail) {
            setEmail(paramEmail);
            setNotice(`We sent a 6-digit password reset code to ${paramEmail}.`);
            return;
        }
        if (typeof window !== "undefined") {
            const storedEmail =
                window.sessionStorage.getItem("careerorbit_reset_email") ?? "";
            if (storedEmail) {
                setEmail(storedEmail);
            }
        }
    }, [searchParams]);

    useEffect(() => {
        if (cooldown <= 0) {
            return;
        }
        const timer = window.setInterval(() => {
            setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
        }, 1000);
        return () => window.clearInterval(timer);
    }, [cooldown]);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError(null);
        setNotice(null);

        const trimmedEmail = email.trim();
        const cleanedOtp = otpCode.replace(/\D/g, "").slice(0, 6);

        if (!trimmedEmail) {
            setError("Please enter your email address.");
            return;
        }

        if (cleanedOtp.length !== 6) {
            setError("Please enter the 6-digit reset code sent to your email.");
            return;
        }

        if (!newPassword) {
            setError("Please enter a new password.");
            return;
        }

        if (newPassword !== confirmPassword) {
            setError("New passwords do not match.");
            return;
        }

        setSubmitting(true);
        try {
            const res = await resetPassword(trimmedEmail, cleanedOtp, newPassword);
            if (typeof window !== "undefined") {
                window.sessionStorage.removeItem("careerorbit_reset_email");
            }
            setNotice(res.message);
            window.setTimeout(() => {
                router.push("/login");
            }, 1200);
        } catch (err) {
            if (err instanceof ApiError) {
                setError(err.message);
            } else {
                setError("Unable to reset password. Please try again.");
            }
        } finally {
            setSubmitting(false);
        }
    }

    async function handleResend() {
        setError(null);
        setNotice(null);

        const trimmedEmail = email.trim();
        if (!trimmedEmail) {
            setError("Enter your email address first so we can resend a reset code.");
            return;
        }

        setResending(true);
        try {
            const res = await forgotPassword(trimmedEmail);
            setNotice(res.message);
            setCooldown(60);
        } catch (err) {
            if (err instanceof ApiError) {
                setError(err.message);
            } else {
                setError("Could not resend the reset code. Please try again.");
            }
        } finally {
            setResending(false);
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
                            Get back to your career journey.
                        </h1>

                        <p className="mt-6 max-w-md text-base leading-7 text-white/70">
                            Create a new password and continue your CareerOrbit journey
                            with your account protected.
                        </p>

                        <div className="mt-10 space-y-3">
                            <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/10 px-4 py-3">
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-sm font-bold text-white">
                                    01
                                </span>

                                <div>
                                    <p className="text-sm font-semibold text-white">
                                        Verify 6-digit OTP
                                    </p>

                                    <p className="mt-0.5 text-xs text-white/55">
                                        Confirm ownership of your email inbox.
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/10 px-4 py-3">
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-sm font-bold text-white">
                                    02
                                </span>

                                <div>
                                    <p className="text-sm font-semibold text-white">
                                        Session revocation
                                    </p>

                                    <p className="mt-0.5 text-xs text-white/55">
                                        All older sessions are invalidated automatically.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <p className="text-xs text-white/45">
                        Career guidance for students and early-career professionals.
                    </p>
                </section>

                {/* Right — Reset Password Form */}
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
                                Set new password
                            </p>

                            <h2 className="mt-2 text-3xl font-bold tracking-tight text-text-primary">
                                Reset your password
                            </h2>

                            <p className="mt-3 text-sm leading-6 text-text-secondary">
                                Enter the 6-digit code sent to your email along with your
                                new password.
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

                        {notice && (
                            <div
                                role="status"
                                className="mt-6 rounded-xl border border-success/20 bg-success-light px-4 py-3 text-sm font-medium text-success"
                            >
                                {notice}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
                            {/* Email */}
                            <div>
                                <label
                                    htmlFor="reset-email"
                                    className="mb-2 block text-sm font-semibold text-text-primary"
                                >
                                    Email address
                                </label>

                                <input
                                    id="reset-email"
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

                            {/* 6-Digit Reset OTP */}
                            <div>
                                <label
                                    htmlFor="reset-otp"
                                    className="mb-2 block text-sm font-semibold text-text-primary"
                                >
                                    6-digit reset code
                                </label>

                                <input
                                    id="reset-otp"
                                    name="otpCode"
                                    type="text"
                                    inputMode="numeric"
                                    autoComplete="one-time-code"
                                    maxLength={6}
                                    required
                                    value={otpCode}
                                    onChange={(e) =>
                                        setOtpCode(
                                            e.target.value.replace(/\D/g, "").slice(0, 6),
                                        )
                                    }
                                    disabled={submitting}
                                    placeholder="000000"
                                    className="h-14 w-full rounded-xl border border-border bg-white px-4 text-center font-mono text-2xl font-bold tracking-[0.45em] text-text-primary outline-none transition-all placeholder:tracking-[0.45em] placeholder:text-text-muted/50 focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:cursor-not-allowed disabled:opacity-60"
                                />
                            </div>

                            {/* New Password */}
                            <div>
                                <label
                                    htmlFor="new-password"
                                    className="mb-2 block text-sm font-semibold text-text-primary"
                                >
                                    New password
                                </label>

                                <input
                                    id="new-password"
                                    name="newPassword"
                                    type="password"
                                    autoComplete="new-password"
                                    required
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    disabled={submitting}
                                    placeholder="Create a new password"
                                    className="h-12 w-full rounded-xl border border-border bg-white px-4 text-sm text-text-primary outline-none transition-all placeholder:text-text-muted focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:cursor-not-allowed disabled:opacity-60"
                                />

                                <p className="mt-2 text-xs leading-5 text-text-muted">
                                    At least 8 characters with uppercase, lowercase, and a
                                    number.
                                </p>
                            </div>

                            {/* Confirm New Password */}
                            <div>
                                <label
                                    htmlFor="confirm-new-password"
                                    className="mb-2 block text-sm font-semibold text-text-primary"
                                >
                                    Confirm new password
                                </label>

                                <input
                                    id="confirm-new-password"
                                    name="confirmPassword"
                                    type="password"
                                    autoComplete="new-password"
                                    required
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    disabled={submitting}
                                    placeholder="Confirm your new password"
                                    className="h-12 w-full rounded-xl border border-border bg-white px-4 text-sm text-text-primary outline-none transition-all placeholder:text-text-muted focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:cursor-not-allowed disabled:opacity-60"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={submitting}
                                className="h-12 w-full rounded-xl bg-primary px-5 text-sm font-bold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-primary-dark hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
                            >
                                {submitting ? "Updating password..." : "Reset password"}
                            </button>
                        </form>

                        {/* Resend Reset Code */}
                        <div className="mt-6 flex items-center justify-between rounded-xl border border-border bg-slate-50 px-4 py-3">
                            <span className="text-xs text-text-secondary">
                                Need a fresh reset code?
                            </span>

                            <button
                                type="button"
                                disabled={resending || cooldown > 0}
                                onClick={() => void handleResend()}
                                className="text-xs font-semibold text-primary transition-colors hover:text-primary-dark disabled:cursor-not-allowed disabled:text-text-muted"
                            >
                                {resending
                                    ? "Sending..."
                                    : cooldown > 0
                                        ? `Resend in ${cooldown}s`
                                        : "Resend code"}
                            </button>
                        </div>
                    </div>
                </section>
            </div>
        </main>
    );
}

export default function ResetPasswordPage() {
    return (
        <Suspense
            fallback={
                <div className="flex min-h-screen items-center justify-center bg-background px-4">
                    <p className="text-sm font-medium text-text-secondary">
                        Loading password reset...
                    </p>
                </div>
            }
        >
            <ResetPasswordForm />
        </Suspense>
    );
}