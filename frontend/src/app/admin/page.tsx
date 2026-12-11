"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { useAuth } from "@/context/AuthContext";
import { ApiError, api } from "@/lib/api";

type UserFilterStatus = "all" | "verified" | "unverified" | "suspended" | "admins";

interface AdminOverview {
    total_users: number;
    verified_users: number;
    unverified_users: number;
    active_users: number;
    suspended_users: number;
    onboarded_users: number;
    admin_users: number;
}

interface AdminUserItem {
    id: number;
    email: string;
    full_name: string | null;
    target_career: string | null;
    education_level: string | null;
    location: string | null;
    onboarding_completed: boolean;
    is_active: boolean;
    is_verified: boolean;
    is_admin: boolean;
    verified_at: string | null;
    created_at: string;
}

interface AdminUserListResponse {
    total: number;
    users: AdminUserItem[];
}

interface AdminActionResponse {
    message: string;
}

const workspaceNavigationItems = [
    { label: "Dashboard", href: "/dashboard", icon: "⌂" },
    { label: "Career Path", href: "/career", icon: "◎" },
    { label: "Skill Gap", href: "/skill-gap", icon: "◇" },
    { label: "Roadmap", href: "/roadmap", icon: "→" },
    { label: "Career Twin", href: "/career-twin", icon: "◉" },
    { label: "Daily Missions", href: "/missions", icon: "✓" },
    { label: "Progress", href: "/progress", icon: "↗" },
    { label: "Profile", href: "/profile", icon: "○" },
];

const filterTabs: { id: UserFilterStatus; label: string }[] = [
    { id: "all", label: "All Users" },
    { id: "verified", label: "Verified" },
    { id: "unverified", label: "Unverified" },
    { id: "suspended", label: "Suspended" },
    { id: "admins", label: "Admins" },
];

function AdminWorkspaceSidebar({
    isOpen,
    onClose,
    onLogout,
}: {
    isOpen: boolean;
    onClose: () => void;
    onLogout: () => void;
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
                        href="/dashboard"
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

                    <nav className="space-y-1" aria-label="Workspace navigation">
                        {workspaceNavigationItems.map((item) => (
                            <Link
                                key={item.href}
                                href={item.href}
                                onClick={onClose}
                                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-text-secondary transition-colors hover:bg-slate-50 hover:text-text-primary"
                            >
                                <span
                                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-50 text-base text-text-muted"
                                    aria-hidden="true"
                                >
                                    {item.icon}
                                </span>

                                <span>{item.label}</span>
                            </Link>
                        ))}

                        <div className="pt-3">
                            <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                                Administration
                            </p>
                            <Link
                                href="/admin"
                                onClick={onClose}
                                className="flex items-center justify-between rounded-xl bg-primary-light px-3 py-2.5 text-sm font-semibold text-primary"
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
                                    Active
                                </span>
                            </Link>
                        </div>
                    </nav>
                </div>

                <div className="shrink-0 space-y-2 border-t border-border p-4">
                    <button
                        type="button"
                        onClick={onLogout}
                        className="w-full rounded-xl border border-border bg-white px-3 py-2 text-xs font-semibold text-text-secondary transition-colors hover:bg-slate-100 hover:text-text-primary"
                    >
                        Log out
                    </button>
                </div>
            </aside>
        </>
    );
}

function AdminMobileHeader({
    avatarInitial,
    onMenuClick,
}: {
    avatarInitial: string;
    onMenuClick: () => void;
}) {
    return (
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-white/95 px-4 backdrop-blur-md lg:hidden">
            <button
                type="button"
                onClick={onMenuClick}
                aria-label="Open workspace navigation"
                className="flex h-10 w-10 items-center justify-center rounded-lg text-text-secondary hover:bg-slate-100"
            >
                <span className="sr-only">Open navigation</span>

                <span className="flex flex-col gap-1.5">
                    <span className="block h-0.5 w-5 bg-current" />
                    <span className="block h-0.5 w-5 bg-current" />
                    <span className="block h-0.5 w-5 bg-current" />
                </span>
            </button>

            <Link href="/dashboard" className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white">
                    <span className="font-bold">C</span>
                </div>

                <span className="text-base font-bold text-text-primary">
                    CareerOrbit<span className="text-primary"> AI</span>
                </span>
            </Link>

            <Link
                href="/dashboard"
                aria-label="Back to dashboard"
                className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-light text-sm font-bold text-primary"
            >
                {avatarInitial}
            </Link>
        </header>
    );
}

export default function AdminPage() {
    const router = useRouter();
    const { user, isAuthenticated, isLoading, logout } = useAuth();

    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [overview, setOverview] = useState<AdminOverview | null>(null);
    const [users, setUsers] = useState<AdminUserItem[]>([]);
    const [totalUsersCount, setTotalUsersCount] = useState(0);
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState<UserFilterStatus>("all");

    const [isFetching, setIsFetching] = useState(true);
    const [busyUserId, setBusyUserId] = useState<number | null>(null);
    const [isCleaning, setIsCleaning] = useState(false);

    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [userToDelete, setUserToDelete] = useState<AdminUserItem | null>(null);

    useEffect(() => {
        if (isLoading) return;
        if (!isAuthenticated) {
            router.replace("/login");
            return;
        }
        if (!user?.is_admin) {
            router.replace("/dashboard");
        }
    }, [isAuthenticated, isLoading, router, user]);

    const loadAdminData = useCallback(async () => {
        if (!user?.is_admin) return;
        setIsFetching(true);
        setErrorMessage(null);

        try {
            const params = new URLSearchParams();
            if (searchQuery.trim()) {
                params.set("search", searchQuery.trim());
            }
            params.set("status", statusFilter);
            params.set("limit", "100");

            const [overviewData, usersData] = await Promise.all([
                api.get<AdminOverview>("/api/v1/admin/overview"),
                api.get<AdminUserListResponse>(
                    `/api/v1/admin/users?${params.toString()}`,
                ),
            ]);

            setOverview(overviewData);
            setUsers(usersData.users);
            setTotalUsersCount(usersData.total);
        } catch (error) {
            if (error instanceof ApiError) {
                setErrorMessage(error.message);
            } else {
                setErrorMessage("Failed to load admin dashboard data.");
            }
        } finally {
            setIsFetching(false);
        }
    }, [searchQuery, statusFilter, user?.is_admin]);

    useEffect(() => {
        if (!isLoading && user?.is_admin) {
            const timer = setTimeout(() => {
                void loadAdminData();
            }, 250);
            return () => clearTimeout(timer);
        }
    }, [isLoading, loadAdminData, user?.is_admin]);

    const handleLogout = async () => {
        setIsSidebarOpen(false);
        await logout();
        router.push("/login");
    };

    const handleVerifyUser = async (target: AdminUserItem) => {
        setBusyUserId(target.id);
        setErrorMessage(null);
        setSuccessMessage(null);

        try {
            const res = await api.patch<AdminActionResponse>(
                `/api/v1/admin/users/${target.id}/verify`,
            );
            setSuccessMessage(res.message);
            await loadAdminData();
        } catch (error) {
            setErrorMessage(
                error instanceof ApiError
                    ? error.message
                    : "Unable to verify user.",
            );
        } finally {
            setBusyUserId(null);
        }
    };

    const handleToggleActive = async (target: AdminUserItem) => {
        setBusyUserId(target.id);
        setErrorMessage(null);
        setSuccessMessage(null);

        try {
            const res = await api.patch<AdminActionResponse>(
                `/api/v1/admin/users/${target.id}/status`,
                { is_active: !target.is_active },
            );
            setSuccessMessage(res.message);
            await loadAdminData();
        } catch (error) {
            setErrorMessage(
                error instanceof ApiError
                    ? error.message
                    : "Unable to update account status.",
            );
        } finally {
            setBusyUserId(null);
        }
    };

    const handleConfirmDelete = async () => {
        if (!userToDelete) return;
        const target = userToDelete;
        setBusyUserId(target.id);
        setErrorMessage(null);
        setSuccessMessage(null);

        try {
            const res = await api.delete<AdminActionResponse>(
                `/api/v1/admin/users/${target.id}`,
            );
            setUserToDelete(null);
            setSuccessMessage(res.message);
            await loadAdminData();
        } catch (error) {
            setErrorMessage(
                error instanceof ApiError
                    ? error.message
                    : "Unable to delete user.",
            );
        } finally {
            setBusyUserId(null);
        }
    };

    const handlePurgeUnverified = async () => {
        setIsCleaning(true);
        setErrorMessage(null);
        setSuccessMessage(null);

        try {
            const res = await api.delete<AdminActionResponse>(
                "/api/v1/admin/users/cleanup/unverified",
            );
            setSuccessMessage(res.message);
            await loadAdminData();
        } catch (error) {
            setErrorMessage(
                error instanceof ApiError
                    ? error.message
                    : "Unable to clean up stale unverified users.",
            );
        } finally {
            setIsCleaning(false);
        }
    };

    const handleExportCsv = () => {
        const headers = [
            "ID",
            "Full Name",
            "Email",
            "Target Career",
            "Verified",
            "Active",
            "Admin",
            "Joined At",
        ];
        const rows = users.map((u) => [
            u.id,
            `"${(u.full_name ?? "Not onboarded").replace(/"/g, '""')}"`,
            `"${u.email}"`,
            `"${(u.target_career ?? "-").replace(/"/g, '""')}"`,
            u.is_verified ? "Yes" : "No",
            u.is_active ? "Active" : "Suspended",
            u.is_admin ? "Admin" : "User",
            new Date(u.created_at).toISOString(),
        ]);

        const csvContent =
            "data:text/csv;charset=utf-8," +
            [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute(
            "download",
            `careerorbit-users-${new Date().toISOString().slice(0, 10)}.csv`,
        );
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    if (isLoading || !user?.is_admin) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-background px-4">
                <p className="text-sm font-medium text-text-secondary">
                    Verifying administrator access...
                </p>
            </div>
        );
    }

    const verificationRate =
        overview && overview.total_users > 0
            ? Math.round((overview.verified_users / overview.total_users) * 100)
            : 0;

    const avatarInitial = user.email.charAt(0).toUpperCase();

    return (
        <div className="min-h-screen bg-background">
            <AdminWorkspaceSidebar
                isOpen={isSidebarOpen}
                onClose={() => setIsSidebarOpen(false)}
                onLogout={() => void handleLogout()}
            />

            <div className="min-h-screen lg:pl-64">
                <AdminMobileHeader
                    avatarInitial={avatarInitial}
                    onMenuClick={() => setIsSidebarOpen(true)}
                />

                <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
                    {/* Header */}
                    <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-primary">
                                Admin Command Center
                            </div>
                            <h1 className="mt-2 text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
                                Users &amp; Platform Management
                            </h1>
                            <p className="mt-1 text-sm text-text-secondary">
                                Signed in as{" "}
                                <span className="font-semibold text-text-primary">
                                    {user.email}
                                </span>
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                            <Link
                                href="/dashboard"
                                className="rounded-lg border border-border bg-white px-3.5 py-2 text-xs font-semibold text-text-primary shadow-sm transition-colors hover:bg-slate-50"
                            >
                                ← Back to Dashboard
                            </Link>

                            <button
                                type="button"
                                onClick={handleExportCsv}
                                disabled={users.length === 0}
                                className="rounded-lg border border-border bg-white px-3.5 py-2 text-xs font-semibold text-text-primary shadow-sm transition-colors hover:bg-slate-50 disabled:opacity-50"
                            >
                                Export CSV
                            </button>

                            <button
                                type="button"
                                onClick={handlePurgeUnverified}
                                disabled={isCleaning}
                                className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 transition-colors hover:bg-amber-100 disabled:opacity-50"
                            >
                                {isCleaning
                                    ? "Cleaning..."
                                    : "Clean Unverified (>24h)"}
                            </button>

                            <button
                                type="button"
                                onClick={() => void loadAdminData()}
                                className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-primary-dark"
                            >
                                Refresh
                            </button>
                        </div>
                    </div>

                    {/* Alerts */}
                    {errorMessage && (
                        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                            {errorMessage}
                        </div>
                    )}

                    {successMessage && (
                        <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                            {successMessage}
                        </div>
                    )}

                    {/* KPI Cards */}
                    <section className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <div className="rounded-xl border border-border bg-white p-5 shadow-sm">
                            <p className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
                                Total Accounts
                            </p>
                            <p className="mt-2 text-3xl font-bold text-text-primary">
                                {overview?.total_users ?? "-"}
                            </p>
                            <p className="mt-1 text-xs text-text-secondary">
                                {overview?.admin_users ?? 0} admin(s) included
                            </p>
                        </div>

                        <div className="rounded-xl border border-border bg-white p-5 shadow-sm">
                            <p className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
                                Verified Users
                            </p>
                            <p className="mt-2 text-3xl font-bold text-emerald-600">
                                {overview?.verified_users ?? "-"}
                            </p>
                            <p className="mt-1 text-xs text-text-secondary">
                                {verificationRate}% email verification rate
                            </p>
                        </div>

                        <div className="rounded-xl border border-border bg-white p-5 shadow-sm">
                            <p className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
                                Onboarding Completed
                            </p>
                            <p className="mt-2 text-3xl font-bold text-primary">
                                {overview?.onboarded_users ?? "-"}
                            </p>
                            <p className="mt-1 text-xs text-text-secondary">
                                Users with active career profiles
                            </p>
                        </div>

                        <div className="rounded-xl border border-border bg-white p-5 shadow-sm">
                            <p className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
                                Unverified / Suspended
                            </p>
                            <p className="mt-2 text-3xl font-bold text-amber-600">
                                {overview
                                    ? `${overview.unverified_users} / ${overview.suspended_users}`
                                    : "-"}
                            </p>
                            <p className="mt-1 text-xs text-text-secondary">
                                Pending OTP / disabled accounts
                            </p>
                        </div>
                    </section>

                    {/* Search & Filter Controls */}
                    <section className="mt-8 rounded-2xl border border-border bg-white shadow-sm">
                        <div className="flex flex-col gap-4 border-b border-border p-5 lg:flex-row lg:items-center lg:justify-between">
                            <div className="flex flex-wrap items-center gap-2">
                                {filterTabs.map((tab) => {
                                    const active = statusFilter === tab.id;
                                    return (
                                        <button
                                            key={tab.id}
                                            type="button"
                                            onClick={() => setStatusFilter(tab.id)}
                                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${active
                                                    ? "bg-primary text-white"
                                                    : "bg-slate-100 text-text-secondary hover:bg-slate-200"
                                                }`}
                                        >
                                            {tab.label}
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="flex items-center gap-3">
                                <input
                                    type="search"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Search by user name, email, or role..."
                                    className="w-full rounded-lg border border-border px-3.5 py-2 text-sm text-text-primary placeholder:text-slate-400 focus:border-primary focus:outline-none sm:w-80"
                                />
                                <span className="shrink-0 text-xs font-medium text-text-secondary">
                                    {totalUsersCount} result(s)
                                </span>
                            </div>
                        </div>

                        {/* Users Table */}
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-border text-left text-sm">
                                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-text-secondary">
                                    <tr>
                                        <th className="px-5 py-3.5">
                                            User Name &amp; Email
                                        </th>
                                        <th className="px-5 py-3.5">
                                            Target Career
                                        </th>
                                        <th className="px-5 py-3.5">Status</th>
                                        <th className="px-5 py-3.5">Joined</th>
                                        <th className="px-5 py-3.5 text-right">
                                            Actions
                                        </th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-border bg-white">
                                    {isFetching ? (
                                        <tr>
                                            <td
                                                colSpan={5}
                                                className="px-5 py-10 text-center text-sm text-text-secondary"
                                            >
                                                Loading users...
                                            </td>
                                        </tr>
                                    ) : users.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={5}
                                                className="px-5 py-10 text-center text-sm text-text-secondary"
                                            >
                                                No matching users found.
                                            </td>
                                        </tr>
                                    ) : (
                                        users.map((item) => {
                                            const isSelf = item.id === user.id;
                                            const isRowBusy =
                                                busyUserId === item.id;

                                            return (
                                                <tr
                                                    key={item.id}
                                                    className="transition-colors hover:bg-slate-50/70"
                                                >
                                                    <td className="px-5 py-4">
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-semibold text-text-primary">
                                                                {item.full_name ||
                                                                    "Not onboarded"}
                                                            </span>
                                                            {item.is_admin && (
                                                                <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-semibold text-primary">
                                                                    Admin
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="mt-0.5 text-xs text-text-secondary">
                                                            {item.email}
                                                        </p>
                                                    </td>

                                                    <td className="px-5 py-4">
                                                        <p className="font-medium text-text-primary">
                                                            {item.target_career ||
                                                                "-"}
                                                        </p>
                                                        <p className="mt-0.5 text-xs text-text-secondary">
                                                            {item.location ||
                                                                item.education_level ||
                                                                "Profile incomplete"}
                                                        </p>
                                                    </td>

                                                    <td className="px-5 py-4">
                                                        <div className="flex flex-wrap gap-1.5">
                                                            {item.is_verified ? (
                                                                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                                                                    Verified
                                                                </span>
                                                            ) : (
                                                                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-200">
                                                                    Unverified
                                                                </span>
                                                            )}

                                                            {!item.is_active && (
                                                                <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700 ring-1 ring-inset ring-red-200">
                                                                    Suspended
                                                                </span>
                                                            )}
                                                        </div>
                                                    </td>

                                                    <td className="px-5 py-4 text-xs text-text-secondary">
                                                        {new Date(
                                                            item.created_at,
                                                        ).toLocaleDateString(
                                                            "en-IN",
                                                            {
                                                                day: "2-digit",
                                                                month: "short",
                                                                year: "numeric",
                                                            },
                                                        )}
                                                    </td>

                                                    <td className="px-5 py-4 text-right">
                                                        <div className="inline-flex flex-wrap items-center justify-end gap-2">
                                                            {!item.is_verified && (
                                                                <button
                                                                    type="button"
                                                                    disabled={
                                                                        isRowBusy
                                                                    }
                                                                    onClick={() =>
                                                                        void handleVerifyUser(
                                                                            item,
                                                                        )
                                                                    }
                                                                    className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-100 disabled:opacity-50"
                                                                >
                                                                    Verify
                                                                </button>
                                                            )}

                                                            <button
                                                                type="button"
                                                                disabled={
                                                                    isSelf ||
                                                                    isRowBusy
                                                                }
                                                                onClick={() =>
                                                                    void handleToggleActive(
                                                                        item,
                                                                    )
                                                                }
                                                                className="rounded-lg border border-border bg-white px-2.5 py-1.5 text-xs font-semibold text-text-secondary transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                                                            >
                                                                {item.is_active
                                                                    ? "Suspend"
                                                                    : "Activate"}
                                                            </button>

                                                            <button
                                                                type="button"
                                                                disabled={
                                                                    isSelf ||
                                                                    isRowBusy
                                                                }
                                                                onClick={() =>
                                                                    setUserToDelete(
                                                                        item,
                                                                    )
                                                                }
                                                                className="rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40"
                                                            >
                                                                Delete
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </section>
                </main>
            </div>

            {/* Delete Confirmation Modal */}
            {userToDelete && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4">
                    <div className="w-full max-w-md rounded-2xl border border-border bg-white p-6 shadow-xl">
                        <h2 className="text-lg font-bold text-text-primary">
                            Delete User Account?
                        </h2>
                        <p className="mt-2 text-sm text-text-secondary">
                            This will permanently delete{" "}
                            <span className="font-semibold text-text-primary">
                                {userToDelete.full_name || userToDelete.email}
                            </span>{" "}
                            ({userToDelete.email}) along with their profile,
                            roadmap, missions, and active sessions. This action
                            cannot be undone.
                        </p>

                        <div className="mt-6 flex justify-end gap-3">
                            <button
                                type="button"
                                disabled={busyUserId === userToDelete.id}
                                onClick={() => setUserToDelete(null)}
                                className="rounded-lg border border-border px-4 py-2 text-sm font-semibold text-text-secondary hover:bg-slate-100"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={busyUserId === userToDelete.id}
                                onClick={() => void handleConfirmDelete()}
                                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                            >
                                {busyUserId === userToDelete.id
                                    ? "Deleting..."
                                    : "Yes, Delete Permanently"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}