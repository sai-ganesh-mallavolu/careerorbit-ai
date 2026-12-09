"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type FormEvent } from "react";

import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";

function VerifyEmailForm() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const {
        verifyEmail,
        resendVerification,
        isAuthenticated,
        isLoading,
    } = useAuth();

    const [email, setEmail] = useState("");
    const [otpCode, setOtpCode] = useState("");
    const [cooldown, setCooldown] = useState(60);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [resending, setResending] = useState(false);

    useEffect(() => {
        if (!isLoading && isAuthenticated) {
            router.replace("/dashboard");
        }
    }, [isAuthenticated, isLoading, router]);

    useEffect(() => {
        const paramEmail = searchParams.get("email")?.trim() ?? "";
        if (paramEmail) {
            setEmail(paramEmail);
            return;
        }
        if (typeof window !== "undefined") {
            const storedEmail =
                window.sessionStorage.getItem("careerorbit_pending_verify_email") ?? "";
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

    async function handleVerify(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError(null);
        setNotice(null);

        const trimmedEmail = email.trim();
        const cleanedOtp = otpCode.replace(/\D/g, "").slice(0, 6);

        if (!trimmedEmail) {
            setError("Please enter the email address you registered with.");
            return;
        }

        if (cleanedOtp.length !== 6) {
            setError("Please enter the 6-digit verification code sent to your email.");
            return;
        }

        setSubmitting(true);
        try {
            await verifyEmail(trimmedEmail, cleanedOtp);
            if (typeof window !== "undefined") {
                window.sessionStorage.removeItem("careerorbit_pending_verify_email");
            }
            router.push("/onboarding");
        } catch (err) {
            if (err instanceof ApiError) {
                setError(err.message);
            } else {
                setError("Verification failed. Please check your code and try again.");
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
            setError("Enter your email address first so we can resend your code.");
            return;
        }

        setResending(true);
        try {
            const res = await resendVerification(trimmedEmail);
            setNotice(res.message);
            setCooldown(60);
        } catch (err) {
            if (err instanceof ApiError) {
                setError(err.message);
            } else {
                setError("Could not resend the verification code. Please try again.");
            }
        } finally {
            setResending(false);
        }
    }

    return (
        <main className="min-h-screen bg-background">
            <div className="flex min-h-screen flex-col lg:flex-row">
                {/* Left — Brand / Security Info */}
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
                                Account Verification
                            </span>
                        </div>

                        <h1 className="text-4xl font-bold leading-tight text-white xl:text-5xl">
                            Confirm your email to unlock your CareerOrbit.
                        </h1>

                        <p className="mt-6 max-w-md text-base leading-7 text-white/70">
                            We sent a 6-digit verification code to your inbox. Enter it
                            to activate your workspace and start your onboarding.
                        </p>

                        <div className="mt-10 rounded-2xl border border-white/15 bg-white/10 p-5">
                            <div className="flex items-start gap-4">
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-lg text-white">
                                    ✓
                                </span>

                                <div>
                                    <p className="text-sm font-semibold text-white">
                                        Time-limited 6-digit OTP
                                    </p>
                                    <p className="mt-1 text-xs leading-5 text-white/60">
                                        Your verification code expires in 10 minutes and is
                                        cryptographically hashed before storage.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <p className="text-xs text-white/45">
                        Career guidance for students and early-career professionals.
                    </p>
                </section>

                {/* Right — OTP Verification Form */}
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

                        <div>
                            <p className="text-sm font-semibold text-primary">
                                Step 2 of 2 • Email Verification
                            </p>

                            <h2 className="mt-2 text-3xl font-bold tracking-tight text-text-primary">
                                Enter your 6-digit code
                            </h2>

                            <p className="mt-3 text-sm leading-6 text-text-secondary">
                                Check your inbox{email ? ` (${email})` : ""} and enter the
                                6-digit verification code below.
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

                        <form onSubmit={handleVerify} className="mt-8 space-y-5" noValidate>
                            {/* Email */}
                            <div>
                                <label
                                    htmlFor="verify-email"
                                    className="mb-2 block text-sm font-semibold text-text-primary"
                                >
                                    Email address
                                </label>

                                <input
                                    id="verify-email"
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

                            {/* 6-Digit OTP */}
                            <div>
                                <label
                                    htmlFor="otp-code"
                                    className="mb-2 block text-sm font-semibold text-text-primary"
                                >
                                    6-digit verification code
                                </label>

                                <input
                                    id="otp-code"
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

                                <p className="mt-2 text-xs text-text-muted">
                                    Code expires in 10 minutes. Check spam/junk if you
                                    don&apos;t see it right away.
                                </p>
                            </div>

                            <button
                                type="submit"
                                disabled={submitting}
                                className="h-12 w-full rounded-xl bg-primary px-5 text-sm font-bold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-primary-dark hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
                            >
                                {submitting
                                    ? "Verifying email..."
                                    : "Verify email & continue"}
                            </button>
                        </form>

                        {/* Resend OTP */}
                        <div className="mt-6 flex items-center justify-between rounded-xl border border-border bg-slate-50 px-4 py-3">
                            <span className="text-xs text-text-secondary">
                                Didn&apos;t receive the code?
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

                        <div className="mt-6 text-center">
                            <Link
                                href="/login"
                                className="text-xs font-medium text-text-muted transition-colors hover:text-primary"
                            >
                                ← Back to sign in
                            </Link>
                        </div>
                    </div>
                </section>
            </div>
        </main>
    );
}

export default function VerifyEmailPage() {
    return (
        <Suspense
            fallback={
                <div className="flex min-h-screen items-center justify-center bg-background px-4">
                    <p className="text-sm font-medium text-text-secondary">
                        Loading verification screen...
                    </p>
                </div>
            }
        >
            <VerifyEmailForm />
        </Suspense>
    );
}