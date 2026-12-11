"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useAuth } from "@/context/AuthContext";
import { ApiError, api } from "@/lib/api";

const navigationItems = [
    { label: "Dashboard", href: "/dashboard", icon: "⌂" },
    { label: "Career Path", href: "/career", icon: "◎" },
    { label: "Skill Gap", href: "/skill-gap", icon: "◇" },
    { label: "Roadmap", href: "/roadmap", icon: "→" },
    { label: "Career Twin", href: "/career-twin", icon: "◉" },
    { label: "Daily Missions", href: "/missions", icon: "✓" },
    { label: "Progress", href: "/progress", icon: "↗" },
    { label: "Profile", href: "/profile", icon: "○" },
];

const targetCareerOptions = [
    "Software Engineer",
    "Frontend Developer",
    "Backend Developer",
    "Full Stack Developer",
    "Data Analyst",
    "Data Scientist",
    "Data Engineer",
    "AI / ML Engineer",
    "Cloud Engineer",
    "DevOps Engineer",
    "Cybersecurity Engineer",
    "Business Analyst",
];

const learningTimeOptions = [
    { value: "Less than 1 hour", label: "Less than 1 hour" },
    { value: "1-2 hours", label: "1–2 hours" },
    { value: "2-3 hours", label: "2–3 hours" },
    { value: "3-4 hours", label: "3–4 hours" },
    { value: "More than 4 hours", label: "More than 4 hours" },
];

interface ProfileSkill {
    skill_id: number;
    name: string;
    category: string | null;
    proficiency_level: number;
}

interface ProfileData {
    email: string;
    profile_completeness: number;
    full_name: string;
    education_level: string;
    field_of_study: string;
    graduation_year: number;
    target_career: string;
    daily_learning_time: string;
    career_goal: string;
    career_interests: string[];
    skills: ProfileSkill[];
}

interface ProfileUpdateApiResponse {
    message: string;
    profile: ProfileData;
}

function normalizeProfilePayload(
    raw: ProfileData | ProfileUpdateApiResponse,
): ProfileData {
    if (
        raw &&
        typeof raw === "object" &&
        "profile" in raw &&
        raw.profile &&
        typeof raw.profile === "object"
    ) {
        return {
            ...raw.profile,
            email:
                raw.profile.email ??
                ("email" in raw && typeof raw.email === "string"
                    ? raw.email
                    : ""),
            profile_completeness:
                typeof raw.profile.profile_completeness === "number"
                    ? raw.profile.profile_completeness
                    : "profile_completeness" in raw &&
                        typeof raw.profile_completeness === "number"
                        ? raw.profile_completeness
                        : 0,
        };
    }

    return raw as ProfileData;
}

function Sidebar({
    isOpen,
    onClose,
    isAdmin,
}: {
    isOpen: boolean;
    onClose: () => void;
    isAdmin: boolean;
}) {
    return (
        <>
            {isOpen && (
                <button
                    type="button"
                    aria-label="Close sidebar"
                    onClick={onClose}
                    className="fixed inset-0 z-40 bg-slate-900/30 lg:hidden"
                />
            )}

            <aside
                className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-border bg-white transition-transform duration-200 ${isOpen ? "translate-x-0" : "-translate-x-full"
                    } lg:translate-x-0`}
            >
                <div className="flex h-16 shrink-0 items-center border-b border-border px-5">
                    <Link
                        href="/"
                        onClick={onClose}
                        className="flex items-center gap-2"
                    >
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white shadow-sm">
                            <span className="text-lg font-bold">C</span>
                        </div>

                        <span className="text-lg font-bold tracking-tight text-text-primary">
                            CareerOrbit
                            <span className="text-primary"> AI</span>
                        </span>
                    </Link>
                </div>

                <div className="flex-1 overflow-y-auto px-3 py-5">
                    <p className="px-3 pb-3 text-xs font-semibold uppercase tracking-wider text-text-muted">
                        Workspace
                    </p>

                    <nav className="space-y-1" aria-label="Profile navigation">
                        {navigationItems.map((item) => {
                            const isActive = item.href === "/profile";

                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={onClose}
                                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${isActive
                                            ? "bg-primary-light text-primary"
                                            : "text-text-secondary hover:bg-slate-50 hover:text-text-primary"
                                        }`}
                                >
                                    <span
                                        className={`flex h-8 w-8 items-center justify-center rounded-lg text-base ${isActive
                                                ? "bg-white text-primary shadow-sm"
                                                : "bg-slate-50 text-text-muted"
                                            }`}
                                        aria-hidden="true"
                                    >
                                        {item.icon}
                                    </span>

                                    <span>{item.label}</span>
                                </Link>
                            );
                        })}

                        {isAdmin && (
                            <div className="pt-3">
                                <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                                    Administration
                                </p>
                                <Link
                                    href="/admin"
                                    onClick={onClose}
                                    className="flex items-center justify-between rounded-xl border border-indigo-200/80 bg-indigo-50/70 px-3 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-indigo-100/80"
                                >
                                    <span className="flex items-center gap-3">
                                        <span
                                            className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-base text-primary shadow-sm"
                                            aria-hidden="true"
                                        >
                                            ✦
                                        </span>
                                        <span>Admin Console</span>
                                    </span>
                                    <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                                        Admin
                                    </span>
                                </Link>
                            </div>
                        )}
                    </nav>
                </div>

                <div className="shrink-0 border-t border-border p-4">
                    <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-xs font-semibold text-text-primary">
                            CareerOrbit AI
                        </p>

                        <p className="mt-1 text-xs leading-5 text-text-muted">
                            Your career journey, clearly mapped.
                        </p>
                    </div>
                </div>
            </aside>
        </>
    );
}

function MobileHeader({
    onMenuClick,
}: {
    onMenuClick: () => void;
}) {
    return (
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-white/95 px-4 backdrop-blur-md lg:hidden">
            <button
                type="button"
                onClick={onMenuClick}
                aria-label="Open navigation"
                className="flex h-10 w-10 items-center justify-center rounded-lg text-text-secondary hover:bg-slate-100"
            >
                <span className="sr-only">Open navigation</span>

                <span className="flex flex-col gap-1.5">
                    <span className="block h-0.5 w-5 bg-current" />
                    <span className="block h-0.5 w-5 bg-current" />
                    <span className="block h-0.5 w-5 bg-current" />
                </span>
            </button>

            <Link href="/" className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white">
                    <span className="font-bold">C</span>
                </div>

                <span className="text-base font-bold text-text-primary">
                    CareerOrbit<span className="text-primary"> AI</span>
                </span>
            </Link>

            <div aria-hidden="true" className="h-10 w-10" />
        </header>
    );
}

function PageHeader() {
    return (
        <div>
            <p className="text-sm font-medium text-primary">Your Profile</p>

            <h1 className="mt-1 text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
                Keep your career profile up to date.
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-text-secondary sm:text-base">
                Your profile powers your Orbit Score, skill-gap analysis, roadmap,
                Career Twin simulations, and daily missions.
            </p>
        </div>
    );
}

function ProfileSummary({
    name,
    targetCareer,
    completeness,
}: {
    name: string;
    targetCareer: string;
    completeness: number;
}) {
    return (
        <section className="rounded-2xl border border-primary/20 bg-primary-light/50 p-5 sm:p-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-4">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-primary text-xl font-bold text-white shadow-sm">
                        {name.trim().charAt(0).toUpperCase() || "S"}
                    </div>

                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                            Career Profile
                        </p>

                        <h2 className="mt-1 text-xl font-bold text-text-primary">
                            {name || "Learner"}
                        </h2>

                        <p className="mt-1 text-sm text-text-secondary">
                            Target career:{" "}
                            <span className="font-semibold text-text-primary">
                                {targetCareer || "Not set"}
                            </span>
                        </p>
                    </div>
                </div>

                <div className="w-full sm:w-64">
                    <div className="mb-2 flex items-center justify-between text-xs">
                        <span className="font-medium text-text-secondary">
                            Profile completeness
                        </span>

                        <span className="font-bold text-primary">
                            {completeness}%
                        </span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-white">
                        <div
                            className="h-full rounded-full bg-primary transition-all"
                            style={{ width: `${Math.min(completeness, 100)}%` }}
                        />
                    </div>

                    <p className="mt-2 text-[10px] text-text-muted">
                        Complete your profile to improve personalization.
                    </p>
                </div>
            </div>
        </section>
    );
}

function SectionTitle({
    eyebrow,
    title,
    description,
}: {
    eyebrow: string;
    title: string;
    description: string;
}) {
    return (
        <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
                {eyebrow}
            </p>

            <h2 className="mt-2 text-xl font-bold text-text-primary">{title}</h2>

            <p className="mt-1 text-sm leading-6 text-text-secondary">
                {description}
            </p>
        </div>
    );
}

function FieldLabel({
    children,
    required = false,
}: {
    children: React.ReactNode;
    required?: boolean;
}) {
    return (
        <label className="mb-2 block text-xs font-semibold text-text-primary">
            {children}
            {required && <span className="ml-1 text-danger">*</span>}
        </label>
    );
}

const inputClassName =
    "h-12 w-full rounded-xl border border-border bg-white px-4 text-sm text-text-primary outline-none transition-colors placeholder:text-text-muted focus:border-primary focus:ring-2 focus:ring-primary/10";

const selectClassName =
    "h-12 w-full rounded-xl border border-border bg-white px-4 text-sm text-text-primary outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/10";

export default function ProfilePage() {
    const router = useRouter();
    const {
        user: authUser,
        isAuthenticated,
        isLoading: authLoading,
        logout,
    } = useAuth();

    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [signingOut, setSigningOut] = useState(false);
    const [skillBusy, setSkillBusy] = useState(false);

    const [email, setEmail] = useState("");
    const [completeness, setCompleteness] = useState(0);

    const [name, setName] = useState("");
    const [educationLevel, setEducationLevel] = useState("undergraduate");
    const [fieldOfStudy, setFieldOfStudy] = useState("");
    const [graduationYear, setGraduationYear] = useState("2027");
    const [targetCareer, setTargetCareer] = useState("Software Engineer");
    const [learningTime, setLearningTime] = useState("1-2 hours");
    const [careerGoal, setCareerGoal] = useState("");

    const [skills, setSkills] = useState<ProfileSkill[]>([]);
    const [interests, setInterests] = useState<string[]>([]);

    const [customSkill, setCustomSkill] = useState("");
    const [customSkillLevel, setCustomSkillLevel] = useState(3);
    const [customInterest, setCustomInterest] = useState("");

    const [statusMessage, setStatusMessage] = useState<{
        type: "success" | "error";
        text: string;
    } | null>(null);

    const applyProfileResponse = (
        raw: ProfileData | ProfileUpdateApiResponse,
    ) => {
        const p = normalizeProfilePayload(raw);
        setEmail(p.email ?? authUser?.email ?? "");
        setCompleteness(
            typeof p.profile_completeness === "number"
                ? p.profile_completeness
                : 0,
        );
        setName(p.full_name ?? "");
        setEducationLevel(p.education_level ?? "undergraduate");
        setFieldOfStudy(p.field_of_study ?? "");
        setGraduationYear(String(p.graduation_year ?? 2027));
        setTargetCareer(p.target_career ?? "Software Engineer");
        setLearningTime(
            (p.daily_learning_time ?? "1-2 hours").replace(/–/g, "-"),
        );
        setCareerGoal(p.career_goal ?? "");
        setSkills(Array.isArray(p.skills) ? p.skills : []);
        setInterests(
            Array.isArray(p.career_interests) ? p.career_interests : [],
        );
    };

    useEffect(() => {
        if (!authLoading && !isAuthenticated) {
            router.replace("/login");
        }
    }, [authLoading, isAuthenticated, router]);

    useEffect(() => {
        if (authLoading || !isAuthenticated) {
            return;
        }

        let cancelled = false;

        async function fetchProfile() {
            try {
                const data = await api.get<
                    ProfileData | ProfileUpdateApiResponse
                >("/api/v1/profile");
                if (!cancelled) {
                    applyProfileResponse(data);
                }
            } catch (err) {
                if (cancelled) {
                    return;
                }
                if (err instanceof ApiError) {
                    if (err.status === 401) {
                        router.replace("/login");
                        return;
                    }
                    if (err.status === 404) {
                        router.replace("/onboarding");
                        return;
                    }
                    setStatusMessage({ type: "error", text: err.message });
                } else {
                    setStatusMessage({
                        type: "error",
                        text: "Unable to load your profile.",
                    });
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        void fetchProfile();

        return () => {
            cancelled = true;
        };
    }, [authLoading, isAuthenticated, router]);

    const handleAddSkill = async () => {
        const trimmed = customSkill.trim();
        if (!trimmed) {
            return;
        }
        setStatusMessage(null);
        setSkillBusy(true);
        try {
            await api.post("/api/v1/profile/skills", {
                name: trimmed,
                proficiency_level: customSkillLevel,
            });
            const refreshed = await api.get<
                ProfileData | ProfileUpdateApiResponse
            >("/api/v1/profile");
            applyProfileResponse(refreshed);
            setCustomSkill("");
            setStatusMessage({
                type: "success",
                text: `Added "${trimmed}" to your skills.`,
            });
        } catch (err) {
            setStatusMessage({
                type: "error",
                text:
                    err instanceof ApiError
                        ? err.message
                        : "Could not add skill.",
            });
        } finally {
            setSkillBusy(false);
        }
    };

    const handleUpdateSkillLevel = async (skillId: number, level: number) => {
        setStatusMessage(null);
        setSkillBusy(true);
        try {
            await api.patch(`/api/v1/profile/skills/${skillId}`, {
                proficiency_level: level,
            });
            setSkills((current) =>
                current.map((s) =>
                    s.skill_id === skillId
                        ? { ...s, proficiency_level: level }
                        : s,
                ),
            );
        } catch (err) {
            setStatusMessage({
                type: "error",
                text:
                    err instanceof ApiError
                        ? err.message
                        : "Could not update skill level.",
            });
        } finally {
            setSkillBusy(false);
        }
    };

    const handleRemoveSkill = async (skillId: number, skillName: string) => {
        setStatusMessage(null);
        setSkillBusy(true);
        try {
            await api.delete(`/api/v1/profile/skills/${skillId}`);
            const refreshed = await api.get<
                ProfileData | ProfileUpdateApiResponse
            >("/api/v1/profile");
            applyProfileResponse(refreshed);
            setStatusMessage({
                type: "success",
                text: `Removed "${skillName}" from your skills.`,
            });
        } catch (err) {
            setStatusMessage({
                type: "error",
                text:
                    err instanceof ApiError
                        ? err.message
                        : "Could not remove skill.",
            });
        } finally {
            setSkillBusy(false);
        }
    };

    const addInterest = () => {
        const value = customInterest.trim();
        if (!value) {
            return;
        }
        const exists = interests.some(
            (interest) => interest.toLowerCase() === value.toLowerCase(),
        );
        if (exists) {
            setCustomInterest("");
            return;
        }
        setInterests((current) => [...current, value]);
        setCustomInterest("");
    };

    const removeInterest = (interestToRemove: string) => {
        setInterests((current) =>
            current.filter((interest) => interest !== interestToRemove),
        );
    };

    const handleSaveProfile = async () => {
        setStatusMessage(null);

        if (!name.trim()) {
            setStatusMessage({
                type: "error",
                text: "Please enter your full name.",
            });
            return;
        }

        if (!targetCareer.trim()) {
            setStatusMessage({
                type: "error",
                text: "Please select your target career.",
            });
            return;
        }

        if (interests.length === 0) {
            setStatusMessage({
                type: "error",
                text: "Please keep at least one career interest.",
            });
            return;
        }

        setSaving(true);
        try {
            const updated = await api.patch<
                ProfileData | ProfileUpdateApiResponse
            >("/api/v1/profile", {
                full_name: name.trim(),
                education_level: educationLevel,
                field_of_study: fieldOfStudy.trim(),
                graduation_year: Number(graduationYear),
                target_career: targetCareer.trim(),
                daily_learning_time: learningTime.replace(/–/g, "-"),
                career_goal: careerGoal.trim(),
                career_interests: interests,
            });
            applyProfileResponse(updated);
            setStatusMessage({
                type: "success",
                text: "Profile changes saved to your CareerOrbit account.",
            });
        } catch (err) {
            setStatusMessage({
                type: "error",
                text:
                    err instanceof ApiError
                        ? err.message
                        : "Could not save profile changes.",
            });
        } finally {
            setSaving(false);
        }
    };

    const handleSignOut = async () => {
        setSigningOut(true);
        try {
            await logout();
            router.push("/login");
        } finally {
            setSigningOut(false);
        }
    };

    if (authLoading || loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-background px-4">
                <p className="text-sm font-medium text-text-secondary">
                    Loading your profile...
                </p>
            </div>
        );
    }

    const availableCareerOptions = targetCareerOptions.includes(targetCareer)
        ? targetCareerOptions
        : [targetCareer, ...targetCareerOptions];

    return (
        <div className="min-h-screen bg-background">
            <Sidebar
                isOpen={isSidebarOpen}
                onClose={() => setIsSidebarOpen(false)}
                isAdmin={Boolean(authUser?.is_admin)}
            />

            <div className="min-h-screen lg:pl-64">
                <MobileHeader onMenuClick={() => setIsSidebarOpen(true)} />

                <main className="min-h-screen">
                    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
                        <PageHeader />

                        <div className="mt-8 space-y-6">
                            <ProfileSummary
                                name={name}
                                targetCareer={targetCareer}
                                completeness={completeness}
                            />

                            {/* Personal Information */}
                            <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
                                <SectionTitle
                                    eyebrow="Basic Information"
                                    title="Personal information"
                                    description="Keep the basic details associated with your career profile accurate."
                                />

                                <div className="mt-6 grid gap-5 md:grid-cols-2">
                                    <div>
                                        <FieldLabel required>Full name</FieldLabel>
                                        <input
                                            type="text"
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            placeholder="Enter your name"
                                            className={inputClassName}
                                        />
                                    </div>

                                    <div>
                                        <FieldLabel>Email</FieldLabel>
                                        <input
                                            type="email"
                                            value={email}
                                            disabled
                                            className={`${inputClassName} cursor-not-allowed bg-slate-50 text-text-muted`}
                                        />
                                    </div>

                                    <div>
                                        <FieldLabel>Current status</FieldLabel>
                                        <select
                                            value={educationLevel}
                                            onChange={(e) =>
                                                setEducationLevel(e.target.value)
                                            }
                                            className={selectClassName}
                                        >
                                            <option value="school">
                                                School student
                                            </option>
                                            <option value="undergraduate">
                                                Undergraduate student
                                            </option>
                                            <option value="postgraduate">
                                                Postgraduate student
                                            </option>
                                            <option value="graduate">
                                                Recent graduate
                                            </option>
                                            <option value="working">
                                                Working professional
                                            </option>
                                        </select>
                                    </div>

                                    <div>
                                        <FieldLabel>Graduation year</FieldLabel>
                                        <input
                                            type="number"
                                            min={1990}
                                            max={2040}
                                            value={graduationYear}
                                            onChange={(e) =>
                                                setGraduationYear(e.target.value)
                                            }
                                            className={inputClassName}
                                        />
                                    </div>

                                    <div className="md:col-span-2">
                                        <FieldLabel>Field of study</FieldLabel>
                                        <input
                                            type="text"
                                            value={fieldOfStudy}
                                            onChange={(e) =>
                                                setFieldOfStudy(e.target.value)
                                            }
                                            placeholder="e.g. B.Tech Computer Science"
                                            className={inputClassName}
                                        />
                                    </div>
                                </div>
                            </section>

                            {/* Career Preferences */}
                            <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
                                <SectionTitle
                                    eyebrow="Career Direction"
                                    title="Career preferences"
                                    description="These preferences directly drive your roadmap, skill gaps, and daily missions."
                                />

                                <div className="mt-6 grid gap-5 md:grid-cols-2">
                                    <div>
                                        <FieldLabel required>
                                            Target career
                                        </FieldLabel>

                                        <select
                                            value={targetCareer}
                                            onChange={(e) =>
                                                setTargetCareer(e.target.value)
                                            }
                                            className={selectClassName}
                                        >
                                            {availableCareerOptions.map((role) => (
                                                <option key={role} value={role}>
                                                    {role}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <FieldLabel>
                                            Learning availability
                                        </FieldLabel>

                                        <select
                                            value={learningTime}
                                            onChange={(e) =>
                                                setLearningTime(e.target.value)
                                            }
                                            className={selectClassName}
                                        >
                                            {learningTimeOptions.map((option) => (
                                                <option
                                                    key={option.value}
                                                    value={option.value}
                                                >
                                                    {option.label}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="md:col-span-2">
                                        <FieldLabel>Main career goal</FieldLabel>
                                        <textarea
                                            rows={3}
                                            value={careerGoal}
                                            onChange={(e) =>
                                                setCareerGoal(e.target.value)
                                            }
                                            className="w-full resize-none rounded-xl border border-border bg-white px-4 py-3 text-sm leading-6 text-text-primary outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/10"
                                        />
                                    </div>
                                </div>
                            </section>

                            {/* Skills & Interests */}
                            <div className="grid gap-6 lg:grid-cols-2">
                                <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
                                    <SectionTitle
                                        eyebrow="Current Capabilities"
                                        title="Skills & proficiency"
                                        description="Changes to your skills save immediately and recalculate your Skill Gap and Orbit Score."
                                    />

                                    <div className="mt-6 space-y-2.5">
                                        {skills.map((skill) => (
                                            <div
                                                key={skill.skill_id}
                                                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-slate-50/70 px-3.5 py-2.5"
                                            >
                                                <span className="truncate text-xs font-semibold text-text-primary">
                                                    {skill.name}
                                                </span>

                                                <div className="flex items-center gap-2">
                                                    <select
                                                        aria-label={`${skill.name} proficiency`}
                                                        value={skill.proficiency_level}
                                                        disabled={skillBusy}
                                                        onChange={(e) =>
                                                            void handleUpdateSkillLevel(
                                                                skill.skill_id,
                                                                Number(e.target.value),
                                                            )
                                                        }
                                                        className="rounded-lg border border-border bg-white px-2 py-1 text-xs font-semibold text-primary outline-none focus:border-primary"
                                                    >
                                                        {[1, 2, 3, 4, 5].map(
                                                            (lvl) => (
                                                                <option
                                                                    key={lvl}
                                                                    value={lvl}
                                                                >
                                                                    {lvl}/5
                                                                </option>
                                                            ),
                                                        )}
                                                    </select>

                                                    <button
                                                        type="button"
                                                        disabled={skillBusy}
                                                        onClick={() =>
                                                            void handleRemoveSkill(
                                                                skill.skill_id,
                                                                skill.name,
                                                            )
                                                        }
                                                        aria-label={`Remove ${skill.name}`}
                                                        className="flex h-7 w-7 items-center justify-center rounded-lg text-text-muted hover:bg-white hover:text-danger disabled:opacity-40"
                                                    >
                                                        ×
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    <div className="mt-5 flex gap-2">
                                        <input
                                            type="text"
                                            value={customSkill}
                                            onChange={(e) =>
                                                setCustomSkill(e.target.value)
                                            }
                                            onKeyDown={(e) => {
                                                if (e.key === "Enter") {
                                                    e.preventDefault();
                                                    void handleAddSkill();
                                                }
                                            }}
                                            placeholder="Add a skill (e.g. Docker)"
                                            className={`${inputClassName} min-w-0 flex-1`}
                                        />

                                        <select
                                            aria-label="New skill proficiency"
                                            value={customSkillLevel}
                                            onChange={(e) =>
                                                setCustomSkillLevel(
                                                    Number(e.target.value),
                                                )
                                            }
                                            className="h-12 rounded-xl border border-border bg-white px-3 text-xs font-semibold text-text-primary outline-none focus:border-primary"
                                        >
                                            {[1, 2, 3, 4, 5].map((lvl) => (
                                                <option key={lvl} value={lvl}>
                                                    {lvl}/5
                                                </option>
                                            ))}
                                        </select>

                                        <button
                                            type="button"
                                            onClick={() => void handleAddSkill()}
                                            disabled={!customSkill.trim() || skillBusy}
                                            className="h-12 shrink-0 rounded-xl border border-primary px-4 text-sm font-semibold text-primary transition-colors hover:bg-primary-light disabled:cursor-not-allowed disabled:opacity-40"
                                        >
                                            Add
                                        </button>
                                    </div>
                                </section>

                                <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
                                    <SectionTitle
                                        eyebrow="Personalization"
                                        title="Interests"
                                        description="Click Save Changes below after updating your career interests."
                                    />

                                    <div className="mt-6 flex flex-wrap gap-2">
                                        {interests.map((interest) => (
                                            <span
                                                key={interest}
                                                className="inline-flex items-center gap-2 rounded-xl bg-ai-light px-3 py-2 text-xs font-semibold text-ai"
                                            >
                                                {interest}

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        removeInterest(interest)
                                                    }
                                                    aria-label={`Remove ${interest}`}
                                                    className="flex h-5 w-5 items-center justify-center rounded-md text-ai/70 hover:bg-white hover:text-danger"
                                                >
                                                    ×
                                                </button>
                                            </span>
                                        ))}
                                    </div>

                                    <div className="mt-5 flex gap-2">
                                        <input
                                            type="text"
                                            value={customInterest}
                                            onChange={(e) =>
                                                setCustomInterest(e.target.value)
                                            }
                                            onKeyDown={(e) => {
                                                if (e.key === "Enter") {
                                                    e.preventDefault();
                                                    addInterest();
                                                }
                                            }}
                                            placeholder="Add another interest"
                                            className={`${inputClassName} min-w-0 flex-1`}
                                        />

                                        <button
                                            type="button"
                                            onClick={addInterest}
                                            disabled={!customInterest.trim()}
                                            className="h-12 shrink-0 rounded-xl border border-primary px-4 text-sm font-semibold text-primary transition-colors hover:bg-primary-light disabled:cursor-not-allowed disabled:opacity-40 sm:px-5"
                                        >
                                            Add
                                        </button>
                                    </div>
                                </section>
                            </div>

                            {/* Security & Account */}
                            <section className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
                                <SectionTitle
                                    eyebrow="Account"
                                    title="Security & account"
                                    description="Manage your active session securely."
                                />

                                <div className="mt-6 space-y-3">
                                    <div className="flex flex-col gap-4 rounded-xl border border-border p-4 sm:flex-row sm:items-center sm:justify-between">
                                        <div>
                                            <p className="text-sm font-semibold text-text-primary">
                                                Sign out
                                            </p>

                                            <p className="mt-1 text-xs text-text-muted">
                                                Revoke your current HTTP-only session on this
                                                device.
                                            </p>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => void handleSignOut()}
                                            disabled={signingOut}
                                            className="inline-flex w-full items-center justify-center rounded-xl border border-danger/20 px-4 py-2.5 text-xs font-semibold text-danger transition-colors hover:bg-danger-light disabled:opacity-50 sm:w-auto"
                                        >
                                            {signingOut
                                                ? "Signing out..."
                                                : "Sign Out"}
                                        </button>
                                    </div>
                                </div>
                            </section>

                            {statusMessage && (
                                <div
                                    role="status"
                                    className={`rounded-xl border px-4 py-3 text-sm font-medium ${statusMessage.type === "success"
                                            ? "border-success/20 bg-success-light text-success"
                                            : "border-danger/20 bg-danger-light text-danger"
                                        }`}
                                >
                                    {statusMessage.text}
                                </div>
                            )}

                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                <Link
                                    href="/career"
                                    className="inline-flex items-center text-sm font-semibold text-primary hover:text-primary-dark"
                                >
                                    Explore Career Paths →
                                </Link>

                                <button
                                    type="button"
                                    onClick={() => void handleSaveProfile()}
                                    disabled={saving}
                                    className="inline-flex shrink-0 items-center justify-center rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-primary-dark hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {saving ? "Saving changes..." : "Save Changes"}
                                </button>
                            </div>
                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
}