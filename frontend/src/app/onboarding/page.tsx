"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { useAuth } from "@/context/AuthContext";
import { ApiError, api } from "@/lib/api";

const steps = [
    {
        number: 1,
        title: "About You",
        description: "Tell us a little about yourself.",
    },
    {
        number: 2,
        title: "Education",
        description: "Help us understand your academic background.",
    },
    {
        number: 3,
        title: "Skills",
        description: "Tell us what you already know.",
    },
    {
        number: 4,
        title: "Career Interests",
        description: "Explore the directions that interest you.",
    },
    {
        number: 5,
        title: "Goal & Time",
        description: "Define what you want to achieve.",
    },
    {
        number: 6,
        title: "Review",
        description: "Review your information before continuing.",
    },
];

const defaultCareerOptions = [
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

const defaultSkillOptions = [
    "Python",
    "Java",
    "JavaScript",
    "TypeScript",
    "React",
    "Node.js",
    "SQL",
    "Git & GitHub",
    "Data Structures & Algorithms",
    "Machine Learning",
    "Cloud",
    "Communication",
];

const learningTimeOptions = [
    { value: "Less than 1 hour", label: "Less than 1 hour" },
    { value: "1-2 hours", label: "1–2 hours" },
    { value: "2-3 hours", label: "2–3 hours" },
    { value: "3-4 hours", label: "3–4 hours" },
    { value: "More than 4 hours", label: "More than 4 hours" },
];

interface OnboardingSkillItem {
    name: string;
    proficiency_level: number;
}

interface OnboardingProfilePayload {
    full_name: string;
    education_level: string;
    field_of_study: string;
    graduation_year: number;
    skills: OnboardingSkillItem[];
    career_interests: string[];
    target_career: string;
    daily_learning_time: string;
    career_goal: string;
}

interface OnboardingGetResponse {
    onboarding_completed: boolean;
    profile: OnboardingProfilePayload | null;
}

export default function OnboardingPage() {
    const router = useRouter();
    const { isAuthenticated, isLoading: authLoading } = useAuth();

    const [currentStep, setCurrentStep] = useState(1);
    const [loadingExisting, setLoadingExisting] = useState(true);
    const [submitting, setSubmitting] = useState(false);

    const [skillOptions, setSkillOptions] = useState(defaultSkillOptions);
    const [careerOptions, setCareerOptions] = useState(defaultCareerOptions);
    const [skillProficiencies, setSkillProficiencies] = useState<
        Record<string, number>
    >({});

    const [customSkill, setCustomSkill] = useState("");
    const [customCareer, setCustomCareer] = useState("");
    const [customTargetCareer, setCustomTargetCareer] = useState("");

    const [validationMessage, setValidationMessage] = useState("");

    const [formData, setFormData] = useState({
        fullName: "",
        educationLevel: "",
        fieldOfStudy: "",
        graduationYear: "",
        selectedSkills: [] as string[],
        careerInterests: [] as string[],
        targetCareer: "",
        learningTime: "",
        careerGoal: "",
    });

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

        async function loadOnboarding() {
            try {
                const data = await api.get<OnboardingGetResponse>(
                    "/api/v1/onboarding",
                );
                if (cancelled) {
                    return;
                }

                if (data.profile) {
                    const p = data.profile;
                    const loadedSkillNames = p.skills.map((s) => s.name);
                    const loadedProficiencies: Record<string, number> = {};
                    for (const s of p.skills) {
                        loadedProficiencies[s.name] = s.proficiency_level;
                    }

                    setSkillProficiencies(loadedProficiencies);
                    setSkillOptions((prev) => {
                        const merged = [...prev];
                        for (const name of loadedSkillNames) {
                            if (
                                !merged.some(
                                    (item) =>
                                        item.toLowerCase() === name.toLowerCase(),
                                )
                            ) {
                                merged.push(name);
                            }
                        }
                        return merged;
                    });

                    setCareerOptions((prev) => {
                        const merged = [...prev];
                        for (const interest of p.career_interests) {
                            if (
                                !merged.some(
                                    (item) =>
                                        item.toLowerCase() ===
                                        interest.toLowerCase(),
                                )
                            ) {
                                merged.push(interest);
                            }
                        }
                        return merged;
                    });

                    const isListedTarget = defaultCareerOptions.some(
                        (c) =>
                            c.toLowerCase() === p.target_career.toLowerCase(),
                    );
                    const normalizedTime = p.daily_learning_time.replace(
                        /–/g,
                        "-",
                    );

                    setFormData({
                        fullName: p.full_name || "",
                        educationLevel: p.education_level || "",
                        fieldOfStudy: p.field_of_study || "",
                        graduationYear: p.graduation_year
                            ? String(p.graduation_year)
                            : "",
                        selectedSkills: loadedSkillNames,
                        careerInterests: p.career_interests || [],
                        targetCareer: isListedTarget
                            ? p.target_career
                            : "Other",
                        learningTime: normalizedTime,
                        careerGoal: p.career_goal || "",
                    });

                    if (!isListedTarget && p.target_career) {
                        setCustomTargetCareer(p.target_career);
                    }
                } else if (typeof window !== "undefined") {
                    const prefillName = window.sessionStorage.getItem(
                        "careerorbit_prefill_name",
                    );
                    if (prefillName) {
                        setFormData((prev) => ({
                            ...prev,
                            fullName: prefillName,
                        }));
                    }
                }
            } catch (err) {
                if (!cancelled && err instanceof ApiError && err.status === 401) {
                    router.replace("/login");
                }
            } finally {
                if (!cancelled) {
                    setLoadingExisting(false);
                }
            }
        }

        void loadOnboarding();

        return () => {
            cancelled = true;
        };
    }, [authLoading, isAuthenticated, router]);

    const updateField = (
        field: keyof typeof formData,
        value: string | string[],
    ) => {
        setFormData((current) => ({
            ...current,
            [field]: value,
        }));

        setValidationMessage("");
    };

    const toggleArrayValue = (
        field: "selectedSkills" | "careerInterests",
        value: string,
    ) => {
        setFormData((current) => {
            const currentValues = current[field];

            if (currentValues.includes(value)) {
                return {
                    ...current,
                    [field]: currentValues.filter((item) => item !== value),
                };
            }

            return {
                ...current,
                [field]: [...currentValues, value],
            };
        });

        setValidationMessage("");
    };

    const addCustomSkill = () => {
        const trimmedSkill = customSkill.trim();

        if (!trimmedSkill) {
            return;
        }

        const existingSkill = skillOptions.find(
            (skill) => skill.toLowerCase() === trimmedSkill.toLowerCase(),
        );

        if (existingSkill) {
            toggleArrayValue("selectedSkills", existingSkill);
            setCustomSkill("");
            return;
        }

        setSkillOptions((current) => [...current, trimmedSkill]);

        setFormData((current) => ({
            ...current,
            selectedSkills: [...current.selectedSkills, trimmedSkill],
        }));

        setCustomSkill("");
        setValidationMessage("");
    };

    const addCustomCareer = () => {
        const trimmedCareer = customCareer.trim();

        if (!trimmedCareer) {
            return;
        }

        const existingCareer = careerOptions.find(
            (career) => career.toLowerCase() === trimmedCareer.toLowerCase(),
        );

        if (existingCareer) {
            toggleArrayValue("careerInterests", existingCareer);
            setCustomCareer("");
            return;
        }

        setCareerOptions((current) => [...current, trimmedCareer]);

        setFormData((current) => ({
            ...current,
            careerInterests: [...current.careerInterests, trimmedCareer],
        }));

        setCustomCareer("");
        setValidationMessage("");
    };

    const handleTargetCareerChange = (value: string) => {
        updateField("targetCareer", value);

        if (value !== "Other") {
            setCustomTargetCareer("");
        }
    };

    const validateCurrentStep = () => {
        if (currentStep === 1) {
            if (!formData.fullName.trim()) {
                setValidationMessage("Please enter your full name.");
                return false;
            }

            if (!formData.educationLevel) {
                setValidationMessage("Please select your current status.");
                return false;
            }
        }

        if (currentStep === 2) {
            if (!formData.fieldOfStudy.trim()) {
                setValidationMessage(
                    "Please enter your degree or field of study.",
                );
                return false;
            }

            if (!formData.graduationYear) {
                setValidationMessage("Please select your graduation year.");
                return false;
            }
        }

        if (currentStep === 3) {
            if (formData.selectedSkills.length === 0) {
                setValidationMessage(
                    "Please select at least one skill or add your own skill.",
                );
                return false;
            }
        }

        if (currentStep === 4) {
            if (formData.careerInterests.length === 0) {
                setValidationMessage(
                    "Please select at least one career interest or add your own role.",
                );
                return false;
            }
        }

        if (currentStep === 5) {
            if (!formData.targetCareer) {
                setValidationMessage("Please select your target career.");
                return false;
            }

            if (
                formData.targetCareer === "Other" &&
                !customTargetCareer.trim()
            ) {
                setValidationMessage(
                    "Please enter your target career role.",
                );
                return false;
            }

            if (!formData.learningTime) {
                setValidationMessage(
                    "Please select how much time you can learn each day.",
                );
                return false;
            }

            if (!formData.careerGoal.trim()) {
                setValidationMessage("Please describe your main career goal.");
                return false;
            }
        }

        setValidationMessage("");
        return true;
    };

    const nextStep = () => {
        if (!validateCurrentStep()) {
            return;
        }

        setCurrentStep((current) => Math.min(current + 1, steps.length));

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    };

    const previousStep = () => {
        setValidationMessage("");

        setCurrentStep((current) => Math.max(current - 1, 1));

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    };

    const displayedTargetCareer =
        formData.targetCareer === "Other"
            ? customTargetCareer.trim()
            : formData.targetCareer;

    const handleCompleteOnboarding = async () => {
        setValidationMessage("");
        setSubmitting(true);

        const payload: OnboardingProfilePayload = {
            full_name: formData.fullName.trim(),
            education_level: formData.educationLevel,
            field_of_study: formData.fieldOfStudy.trim(),
            graduation_year: Number(formData.graduationYear),
            skills: formData.selectedSkills.map((name) => ({
                name,
                proficiency_level: skillProficiencies[name] ?? 2,
            })),
            career_interests: formData.careerInterests,
            target_career: displayedTargetCareer,
            daily_learning_time: formData.learningTime.replace(/–/g, "-"),
            career_goal: formData.careerGoal.trim(),
        };

        try {
            await api.put("/api/v1/onboarding", payload);
            if (typeof window !== "undefined") {
                window.sessionStorage.removeItem("careerorbit_prefill_name");
            }
            router.push("/dashboard");
        } catch (err) {
            if (err instanceof ApiError) {
                if (err.status === 401) {
                    router.replace("/login");
                    return;
                }
                setValidationMessage(err.message);
            } else {
                setValidationMessage(
                    "Unable to save your onboarding details. Please try again.",
                );
            }
        } finally {
            setSubmitting(false);
        }
    };

    if (authLoading || loadingExisting) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-background px-4">
                <div className="text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-lg font-bold text-white shadow-sm">
                        C
                    </div>
                    <p className="mt-4 text-sm font-medium text-text-secondary">
                        Preparing your CareerOrbit onboarding...
                    </p>
                </div>
            </main>
        );
    }

    return (
        <main className="min-h-screen bg-background">
            {/* Header */}
            <header className="border-b border-border bg-white">
                <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                    <Link
                        href="/"
                        className="inline-flex items-center gap-2"
                        aria-label="CareerOrbit AI home"
                    >
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white shadow-sm">
                            <span className="text-lg font-bold">C</span>
                        </span>

                        <span className="text-lg font-bold tracking-tight text-text-primary">
                            CareerOrbit <span className="text-primary">AI</span>
                        </span>
                    </Link>

                    <div className="text-xs font-medium text-text-muted sm:text-sm">
                        Step {currentStep} of {steps.length}
                    </div>
                </div>
            </header>

            {/* Progress */}
            <div className="border-b border-border bg-white">
                <div className="mx-auto max-w-5xl px-4 py-5 sm:px-6 lg:px-8">
                    <div className="flex items-center">
                        {steps.map((step, index) => (
                            <div
                                key={step.number}
                                className="flex flex-1 items-center"
                            >
                                <div
                                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors ${currentStep >= step.number
                                        ? "bg-primary text-white"
                                        : "border border-border bg-white text-text-muted"
                                        }`}
                                >
                                    {currentStep > step.number ? "✓" : step.number}
                                </div>

                                {index < steps.length - 1 && (
                                    <div
                                        className={`mx-2 h-0.5 flex-1 transition-colors sm:mx-3 ${currentStep > step.number
                                            ? "bg-primary"
                                            : "bg-border"
                                            }`}
                                    />
                                )}
                            </div>
                        ))}
                    </div>

                    <div className="mt-3 hidden justify-between lg:flex">
                        {steps.map((step) => (
                            <div
                                key={step.number}
                                className={`text-xs font-medium ${currentStep >= step.number
                                    ? "text-primary"
                                    : "text-text-muted"
                                    }`}
                            >
                                {step.title}
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <section className="px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-14">
                <div className="mx-auto max-w-3xl">
                    {/* Step 1 */}
                    {currentStep === 1 && (
                        <div>
                            <StepHeading
                                step="Step 1"
                                title="Let's get to know you."
                                description="Start with a few basic details. This helps CareerOrbit understand your starting point."
                            />

                            <div className="space-y-5 rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-7">
                                <div>
                                    <label
                                        htmlFor="fullName"
                                        className="mb-2 block text-sm font-semibold text-text-primary"
                                    >
                                        Full name <Required />
                                    </label>

                                    <input
                                        id="fullName"
                                        type="text"
                                        value={formData.fullName}
                                        onChange={(event) =>
                                            updateField("fullName", event.target.value)
                                        }
                                        placeholder="Enter your full name"
                                        className={inputClassName}
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="educationLevel"
                                        className="mb-2 block text-sm font-semibold text-text-primary"
                                    >
                                        Current status <Required />
                                    </label>

                                    <select
                                        id="educationLevel"
                                        value={formData.educationLevel}
                                        onChange={(event) =>
                                            updateField(
                                                "educationLevel",
                                                event.target.value,
                                            )
                                        }
                                        className={selectClassName}
                                    >
                                        <option value="">
                                            Select your current status
                                        </option>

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
                            </div>
                        </div>
                    )}

                    {/* Step 2 */}
                    {currentStep === 2 && (
                        <div>
                            <StepHeading
                                step="Step 2"
                                title="Tell us about your education."
                                description="Your academic background gives us more context about your current career starting point."
                            />

                            <div className="space-y-5 rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-7">
                                <div>
                                    <label
                                        htmlFor="fieldOfStudy"
                                        className="mb-2 block text-sm font-semibold text-text-primary"
                                    >
                                        Degree / field of study <Required />
                                    </label>

                                    <input
                                        id="fieldOfStudy"
                                        type="text"
                                        value={formData.fieldOfStudy}
                                        onChange={(event) =>
                                            updateField(
                                                "fieldOfStudy",
                                                event.target.value,
                                            )
                                        }
                                        placeholder="e.g. B.Tech Computer Science"
                                        className={inputClassName}
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="graduationYear"
                                        className="mb-2 block text-sm font-semibold text-text-primary"
                                    >
                                        Graduation year <Required />
                                    </label>

                                    <select
                                        id="graduationYear"
                                        value={formData.graduationYear}
                                        onChange={(event) =>
                                            updateField(
                                                "graduationYear",
                                                event.target.value,
                                            )
                                        }
                                        className={selectClassName}
                                    >
                                        <option value="">Select year</option>

                                        {Array.from({ length: 8 }, (_, index) => {
                                            const year =
                                                new Date().getFullYear() + index - 3;

                                            return (
                                                <option key={year} value={year}>
                                                    {year}
                                                </option>
                                            );
                                        })}
                                    </select>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Step 3 — Skills */}
                    {currentStep === 3 && (
                        <div>
                            <StepHeading
                                step="Step 3"
                                title="What skills do you already have?"
                                description="Select the skills you have some experience with. You can fine-tune exact proficiency levels anytime in Profile."
                            />

                            <div className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-7">
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    {skillOptions.map((skill) => {
                                        const isSelected =
                                            formData.selectedSkills.includes(skill);

                                        return (
                                            <button
                                                key={skill}
                                                type="button"
                                                onClick={() =>
                                                    toggleArrayValue(
                                                        "selectedSkills",
                                                        skill,
                                                    )
                                                }
                                                className={`flex min-h-14 items-center justify-between rounded-xl border px-4 text-left text-sm font-medium transition-all sm:min-h-12 ${isSelected
                                                    ? "border-primary bg-primary-light text-primary"
                                                    : "border-border bg-white text-text-secondary hover:border-primary/40 hover:bg-primary-light/50"
                                                    }`}
                                            >
                                                <span>{skill}</span>

                                                <span
                                                    aria-hidden="true"
                                                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-sm transition-all sm:h-5 sm:w-5 sm:text-xs ${isSelected
                                                        ? "bg-primary text-white"
                                                        : "border border-border text-transparent"
                                                        }`}
                                                >
                                                    ✓
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>

                                {/* Custom Skill */}
                                <div className="mt-6 border-t border-border pt-6">
                                    <label
                                        htmlFor="customSkill"
                                        className="mb-2 block text-sm font-semibold text-text-primary"
                                    >
                                        Can&apos;t find your skill?
                                    </label>

                                    <div className="flex w-full items-center gap-2">
                                        <input
                                            id="customSkill"
                                            type="text"
                                            value={customSkill}
                                            onChange={(event) => {
                                                setCustomSkill(event.target.value);
                                                setValidationMessage("");
                                            }}
                                            onKeyDown={(event) => {
                                                if (event.key === "Enter") {
                                                    event.preventDefault();
                                                    addCustomSkill();
                                                }
                                            }}
                                            placeholder="e.g. Docker, Figma, Excel..."
                                            className={`${inputClassName} min-w-0 flex-1`}
                                        />

                                        <button
                                            type="button"
                                            onClick={addCustomSkill}
                                            disabled={!customSkill.trim()}
                                            className="h-12 shrink-0 rounded-xl border border-primary px-4 text-sm font-semibold text-primary transition-colors hover:bg-primary-light disabled:cursor-not-allowed disabled:opacity-40 sm:px-5"
                                        >
                                            Add Skill
                                        </button>
                                    </div>

                                    <p className="mt-3 text-sm leading-6 text-text-muted sm:text-xs sm:leading-5">
                                        You can add any technical or professional skill
                                        that represents your current experience.
                                    </p>
                                </div>

                                <p className="mt-5 text-sm font-medium text-text-muted sm:text-xs">
                                    Selected: {formData.selectedSkills.length} skill
                                    {formData.selectedSkills.length === 1
                                        ? ""
                                        : "s"}
                                </p>
                            </div>
                        </div>
                    )}

                    {/* Step 4 — Career Interests */}
                    {currentStep === 4 && (
                        <div>
                            <StepHeading
                                step="Step 4"
                                title="Which career paths interest you?"
                                description="Select the career paths you are interested in. You can select multiple paths."
                            />

                            <div className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-7">
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    {careerOptions.map((career) => {
                                        const isSelected =
                                            formData.careerInterests.includes(career);

                                        return (
                                            <button
                                                key={career}
                                                type="button"
                                                onClick={() =>
                                                    toggleArrayValue(
                                                        "careerInterests",
                                                        career,
                                                    )
                                                }
                                                className={`flex min-h-14 items-center justify-between rounded-xl border px-4 text-left text-sm font-medium transition-all sm:min-h-12 ${isSelected
                                                    ? "border-primary bg-primary-light text-primary"
                                                    : "border-border bg-white text-text-secondary hover:border-primary/40 hover:bg-primary-light/50"
                                                    }`}
                                            >
                                                <span>{career}</span>

                                                <span
                                                    aria-hidden="true"
                                                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-sm transition-all sm:h-5 sm:w-5 sm:text-xs ${isSelected
                                                        ? "bg-primary text-white"
                                                        : "border border-border text-transparent"
                                                        }`}
                                                >
                                                    ✓
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>

                                {/* Custom Career */}
                                <div className="mt-6 border-t border-border pt-6">
                                    <label
                                        htmlFor="customCareer"
                                        className="mb-2 block text-sm font-semibold text-text-primary"
                                    >
                                        Don&apos;t see your career role?
                                    </label>

                                    <div className="flex w-full items-center gap-2">
                                        <input
                                            id="customCareer"
                                            type="text"
                                            value={customCareer}
                                            onChange={(event) => {
                                                setCustomCareer(event.target.value);
                                                setValidationMessage("");
                                            }}
                                            onKeyDown={(event) => {
                                                if (event.key === "Enter") {
                                                    event.preventDefault();
                                                    addCustomCareer();
                                                }
                                            }}
                                            placeholder="e.g. Game Developer, UI/UX Designer..."
                                            className={`${inputClassName} min-w-0 flex-1`}
                                        />

                                        <button
                                            type="button"
                                            onClick={addCustomCareer}
                                            disabled={!customCareer.trim()}
                                            className="h-12 shrink-0 rounded-xl border border-primary px-4 text-sm font-semibold text-primary transition-colors hover:bg-primary-light disabled:cursor-not-allowed disabled:opacity-40 sm:px-5"
                                        >
                                            Add Role
                                        </button>
                                    </div>

                                    <p className="mt-3 text-sm leading-6 text-text-muted sm:text-xs sm:leading-5">
                                        Add any career role you are interested in
                                        exploring.
                                    </p>
                                </div>

                                <p className="mt-5 text-sm font-medium text-text-muted sm:text-xs">
                                    Selected: {formData.careerInterests.length} career
                                    path
                                    {formData.careerInterests.length === 1
                                        ? ""
                                        : "s"}
                                </p>
                            </div>
                        </div>
                    )}

                    {/* Step 5 */}
                    {currentStep === 5 && (
                        <div>
                            <StepHeading
                                step="Step 5"
                                title="Define your career goal."
                                description="Tell us what you want to work toward and how much time you can consistently invest."
                            />

                            <div className="space-y-5 rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-7">
                                {/* Target Career */}
                                <div>
                                    <label
                                        htmlFor="targetCareer"
                                        className="mb-2 block text-sm font-semibold text-text-primary"
                                    >
                                        Target career <Required />
                                    </label>

                                    <select
                                        id="targetCareer"
                                        value={formData.targetCareer}
                                        onChange={(event) =>
                                            handleTargetCareerChange(event.target.value)
                                        }
                                        className={selectClassName}
                                    >
                                        <option value="">
                                            Select your target career
                                        </option>

                                        {careerOptions.map((career) => (
                                            <option key={career} value={career}>
                                                {career}
                                            </option>
                                        ))}

                                        <option value="Other">Other</option>
                                    </select>

                                    <p className="mt-2 text-xs text-text-muted">
                                        If your target career is not listed, select
                                        &quot;Other&quot; and enter it below.
                                    </p>
                                </div>

                                {/* Other Target Career */}
                                {formData.targetCareer === "Other" && (
                                    <div className="rounded-xl border border-primary/15 bg-primary-light/40 p-4">
                                        <label
                                            htmlFor="customTargetCareer"
                                            className="mb-2 block text-sm font-semibold text-text-primary"
                                        >
                                            Enter your target career <Required />
                                        </label>

                                        <input
                                            id="customTargetCareer"
                                            type="text"
                                            value={customTargetCareer}
                                            onChange={(event) => {
                                                setCustomTargetCareer(event.target.value);
                                                setValidationMessage("");
                                            }}
                                            placeholder="e.g. Game Developer, Robotics Engineer..."
                                            className={inputClassName}
                                            autoFocus
                                        />

                                        <p className="mt-2 text-xs text-text-muted">
                                            Enter the exact career role you want CareerOrbit
                                            to help you work toward.
                                        </p>
                                    </div>
                                )}

                                {/* Learning Time */}
                                <div>
                                    <label
                                        htmlFor="learningTime"
                                        className="mb-2 block text-sm font-semibold text-text-primary"
                                    >
                                        Available learning time per day <Required />
                                    </label>

                                    <select
                                        id="learningTime"
                                        value={formData.learningTime}
                                        onChange={(event) =>
                                            updateField(
                                                "learningTime",
                                                event.target.value,
                                            )
                                        }
                                        className={selectClassName}
                                    >
                                        <option value="">
                                            Select available time
                                        </option>

                                        {learningTimeOptions.map((time) => (
                                            <option key={time.value} value={time.value}>
                                                {time.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                {/* Career Goal */}
                                <div>
                                    <label
                                        htmlFor="careerGoal"
                                        className="mb-2 block text-sm font-semibold text-text-primary"
                                    >
                                        What is your main career goal? <Required />
                                    </label>

                                    <textarea
                                        id="careerGoal"
                                        value={formData.careerGoal}
                                        onChange={(event) =>
                                            updateField(
                                                "careerGoal",
                                                event.target.value,
                                            )
                                        }
                                        rows={4}
                                        placeholder="e.g. I want to become a job-ready software engineer and build strong projects before graduation."
                                        className="w-full resize-none rounded-xl border border-border px-4 py-3 text-sm leading-6 text-text-primary outline-none transition-all placeholder:text-text-muted focus:border-primary focus:ring-4 focus:ring-primary/10"
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Step 6 */}
                    {currentStep === 6 && (
                        <div>
                            <StepHeading
                                step="Step 6"
                                title="Review your starting point."
                                description="Make sure your information looks right before saving to your CareerOrbit account."
                            />

                            <div className="space-y-4">
                                <ReviewCard
                                    title="About You"
                                    items={[
                                        {
                                            label: "Full name",
                                            value:
                                                formData.fullName || "Not provided",
                                        },
                                        {
                                            label: "Current status",
                                            value:
                                                formData.educationLevel ||
                                                "Not provided",
                                        },
                                    ]}
                                />

                                <ReviewCard
                                    title="Education"
                                    items={[
                                        {
                                            label: "Field of study",
                                            value:
                                                formData.fieldOfStudy ||
                                                "Not provided",
                                        },
                                        {
                                            label: "Graduation year",
                                            value:
                                                formData.graduationYear ||
                                                "Not provided",
                                        },
                                    ]}
                                />

                                <ReviewCard
                                    title="Skills"
                                    items={[
                                        {
                                            label: "Selected skills",
                                            value:
                                                formData.selectedSkills.length > 0
                                                    ? formData.selectedSkills.join(", ")
                                                    : "No skills selected",
                                        },
                                    ]}
                                />

                                <ReviewCard
                                    title="Career Interests"
                                    items={[
                                        {
                                            label: "Interested paths",
                                            value:
                                                formData.careerInterests.length > 0
                                                    ? formData.careerInterests.join(", ")
                                                    : "No career paths selected",
                                        },
                                    ]}
                                />

                                <ReviewCard
                                    title="Goal & Time"
                                    items={[
                                        {
                                            label: "Target career",
                                            value:
                                                displayedTargetCareer ||
                                                "Not provided",
                                        },
                                        {
                                            label: "Learning time",
                                            value:
                                                formData.learningTime ||
                                                "Not provided",
                                        },
                                        {
                                            label: "Career goal",
                                            value:
                                                formData.careerGoal ||
                                                "Not provided",
                                        },
                                    ]}
                                />
                            </div>
                        </div>
                    )}

                    {/* Validation / API Error Message */}
                    {validationMessage && (
                        <div
                            role="alert"
                            className="mt-5 flex items-start gap-3 rounded-xl border border-danger/20 bg-danger-light px-4 py-3"
                        >
                            <span
                                aria-hidden="true"
                                className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-danger text-[10px] font-bold text-white"
                            >
                                !
                            </span>

                            <p className="text-xs font-medium leading-5 text-danger">
                                {validationMessage}
                            </p>
                        </div>
                    )}

                    {/* Navigation */}
                    <div className="mt-8 flex items-center justify-between gap-4 border-t border-border pt-6">
                        <button
                            type="button"
                            onClick={previousStep}
                            disabled={currentStep === 1 || submitting}
                            className={`min-h-11 rounded-xl px-5 text-sm font-semibold transition-colors ${currentStep === 1 || submitting
                                ? "cursor-not-allowed text-text-muted/40"
                                : "text-text-secondary hover:bg-slate-100 hover:text-text-primary"
                                }`}
                        >
                            ← Back
                        </button>

                        {currentStep < steps.length ? (
                            <button
                                type="button"
                                onClick={nextStep}
                                className="min-h-11 rounded-xl bg-primary px-6 text-sm font-bold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-primary-dark hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                            >
                                Continue →
                            </button>
                        ) : (
                            <button
                                type="button"
                                onClick={handleCompleteOnboarding}
                                disabled={submitting}
                                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-6 text-sm font-bold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-primary-dark hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
                            >
                                {submitting
                                    ? "Saving your profile..."
                                    : "Continue to CareerOrbit →"}
                            </button>
                        )}
                    </div>

                    {/* Security / Data Note */}
                    <p className="mx-auto mt-7 max-w-xl text-center text-[11px] leading-5 text-text-muted">
                        Your onboarding profile is securely saved to your CareerOrbit AI
                        account to personalize your skill gaps, roadmap, and daily missions.
                    </p>
                </div>
            </section>
        </main>
    );
}

function StepHeading({
    step,
    title,
    description,
}: {
    step: string;
    title: string;
    description: string;
}) {
    return (
        <div className="mb-8">
            <p className="text-sm font-semibold text-primary">
                {step}
            </p>

            <h1 className="mt-2 text-3xl font-bold tracking-tight text-text-primary sm:text-4xl">
                {title}
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-6 text-text-secondary sm:text-base">
                {description}
            </p>
        </div>
    );
}

function ReviewCard({
    title,
    items,
}: {
    title: string;
    items: {
        label: string;
        value: string;
    }[];
}) {
    return (
        <div className="rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-sm font-bold text-text-primary">
                {title}
            </h2>

            <div className="mt-4 space-y-3">
                {items.map((item) => (
                    <div
                        key={item.label}
                        className="flex flex-col gap-1 border-b border-border pb-3 last:border-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between sm:gap-6"
                    >
                        <span className="text-xs font-medium text-text-muted">
                            {item.label}
                        </span>

                        <span className="text-sm font-medium text-text-secondary sm:max-w-[65%] sm:text-right">
                            {item.value}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
}

function Required() {
    return <span className="text-danger">*</span>;
}

const inputClassName =
    "h-12 w-full rounded-xl border border-border bg-white px-4 text-sm text-text-primary outline-none transition-all placeholder:text-text-muted focus:border-primary focus:ring-4 focus:ring-primary/10";

const selectClassName =
    "h-12 w-full rounded-xl border border-border bg-white px-4 text-sm text-text-primary outline-none transition-all focus:border-primary focus:ring-4 focus:ring-primary/10";