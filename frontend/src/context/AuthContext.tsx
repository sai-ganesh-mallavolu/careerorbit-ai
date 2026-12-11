"use client";

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from "react";

import { ApiError, api, clearCsrfToken, setCsrfToken } from "@/lib/api";

export interface AuthUser {
    id: number;
    email: string;
    is_active?: boolean;
    is_verified?: boolean;
    is_admin?: boolean;
    verified_at?: string | null;
    created_at?: string;
}

export interface AuthSessionResponse {
    user: AuthUser;
    csrf_token?: string;
    message?: string;
    onboarding_completed?: boolean;
}

export interface RegisterOtpResponse {
    message: string;
    email: string;
    verification_required: boolean;
    otp_expires_in_minutes: number;
    resend_cooldown_seconds: number;
}

export interface MessageResponse {
    message: string;
}

interface AuthContextValue {
    user: AuthUser | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    refreshSession: () => Promise<AuthUser | null>;
    login: (email: string, password: string) => Promise<AuthSessionResponse>;
    register: (email: string, password: string) => Promise<RegisterOtpResponse>;
    verifyEmail: (email: string, otpCode: string) => Promise<AuthSessionResponse>;
    resendVerification: (email: string) => Promise<MessageResponse>;
    forgotPassword: (email: string) => Promise<MessageResponse>;
    resetPassword: (
        email: string,
        otpCode: string,
        newPassword: string,
    ) => Promise<MessageResponse>;
    logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<AuthUser | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    const refreshSession = useCallback(async (): Promise<AuthUser | null> => {
        try {
            const data = await api.get<AuthSessionResponse>("/api/v1/auth/me");
            if (data.csrf_token) {
                setCsrfToken(data.csrf_token);
            }
            setUser(data.user);
            return data.user;
        } catch (error) {
            if (error instanceof ApiError && error.status === 401) {
                clearCsrfToken();
                setUser(null);
                return null;
            }
            setUser(null);
            return null;
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void refreshSession();
    }, [refreshSession]);

    const login = useCallback(
        async (email: string, password: string): Promise<AuthSessionResponse> => {
            const data = await api.post<AuthSessionResponse>("/api/v1/auth/login", {
                email,
                password,
            });
            if (data.csrf_token) {
                setCsrfToken(data.csrf_token);
            }
            setUser(data.user);
            return data;
        },
        [],
    );

    const register = useCallback(
        async (email: string, password: string): Promise<RegisterOtpResponse> => {
            return api.post<RegisterOtpResponse>("/api/v1/auth/register", {
                email,
                password,
            });
        },
        [],
    );

    const verifyEmail = useCallback(
        async (email: string, otpCode: string): Promise<AuthSessionResponse> => {
            const data = await api.post<AuthSessionResponse>(
                "/api/v1/auth/verify-email",
                {
                    email,
                    otp_code: otpCode,
                },
            );
            if (data.csrf_token) {
                setCsrfToken(data.csrf_token);
            }
            setUser(data.user);
            return data;
        },
        [],
    );

    const resendVerification = useCallback(
        async (email: string): Promise<MessageResponse> => {
            return api.post<MessageResponse>("/api/v1/auth/resend-verification", {
                email,
            });
        },
        [],
    );

    const forgotPassword = useCallback(
        async (email: string): Promise<MessageResponse> => {
            return api.post<MessageResponse>("/api/v1/auth/forgot-password", {
                email,
            });
        },
        [],
    );

    const resetPassword = useCallback(
        async (
            email: string,
            otpCode: string,
            newPassword: string,
        ): Promise<MessageResponse> => {
            const data = await api.post<MessageResponse>(
                "/api/v1/auth/reset-password",
                {
                    email,
                    otp_code: otpCode,
                    new_password: newPassword,
                },
            );
            clearCsrfToken();
            setUser(null);
            return data;
        },
        [],
    );

    const logout = useCallback(async (): Promise<void> => {
        try {
            await api.post("/api/v1/auth/logout");
        } finally {
            clearCsrfToken();
            setUser(null);
        }
    }, []);

    const value = useMemo<AuthContextValue>(
        () => ({
            user,
            isAuthenticated: user !== null,
            isLoading,
            refreshSession,
            login,
            register,
            verifyEmail,
            resendVerification,
            forgotPassword,
            resetPassword,
            logout,
        }),
        [
            user,
            isLoading,
            refreshSession,
            login,
            register,
            verifyEmail,
            resendVerification,
            forgotPassword,
            resetPassword,
            logout,
        ],
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
    const ctx = useContext(AuthContext);
    if (!ctx) {
        throw new Error("useAuth must be used within an AuthProvider.");
    }
    return ctx;
}