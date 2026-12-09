const API_BASE_URL = (
    process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000"
).replace(/\/+$/, "");

const CSRF_STORAGE_KEY = "careerorbit_csrf_token";
const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

let inMemoryCsrfToken: string | null = null;

export interface ApiErrorPayload {
    error?: {
        code?: string;
        message?: string;
        details?: unknown;
    };
    detail?: unknown;
}

export class ApiError extends Error {
    status: number;
    code: string;
    details: unknown;

    constructor(
        message: string,
        status: number,
        code = "API_ERROR",
        details: unknown = null,
    ) {
        super(message);
        this.name = "ApiError";
        this.status = status;
        this.code = code;
        this.details = details;
    }
}

export function setCsrfToken(token: string | null): void {
    inMemoryCsrfToken = token;
    if (typeof window === "undefined") {
        return;
    }
    if (token) {
        window.sessionStorage.setItem(CSRF_STORAGE_KEY, token);
    } else {
        window.sessionStorage.removeItem(CSRF_STORAGE_KEY);
    }
}

export function getCsrfToken(): string | null {
    if (inMemoryCsrfToken) {
        return inMemoryCsrfToken;
    }
    if (typeof window === "undefined") {
        return null;
    }
    const stored = window.sessionStorage.getItem(CSRF_STORAGE_KEY);
    if (stored) {
        inMemoryCsrfToken = stored;
    }
    return inMemoryCsrfToken;
}

export function clearCsrfToken(): void {
    setCsrfToken(null);
}

function extractErrorMessage(payload: ApiErrorPayload | null, status: number): {
    message: string;
    code: string;
    details: unknown;
} {
    if (payload?.error) {
        return {
            message: payload.error.message || `Request failed with status ${status}.`,
            code: payload.error.code || "API_ERROR",
            details: payload.error.details ?? null,
        };
    }

    if (typeof payload?.detail === "string") {
        return {
            message: payload.detail,
            code: "API_ERROR",
            details: null,
        };
    }

    return {
        message: `Request failed with status ${status}.`,
        code: "API_ERROR",
        details: payload?.detail ?? null,
    };
}

export interface RequestOptions {
    method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
    body?: unknown;
    headers?: Record<string, string>;
    signal?: AbortSignal;
}

export async function apiRequest<T>(
    path: string,
    options: RequestOptions = {},
): Promise<T> {
    const method = (options.method ?? "GET").toUpperCase();
    const url = path.startsWith("http")
        ? path
        : `${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;

    const headers: Record<string, string> = {
        Accept: "application/json",
        ...(options.headers ?? {}),
    };

    if (options.body !== undefined) {
        headers["Content-Type"] = "application/json";
    }

    if (MUTATING_METHODS.has(method)) {
        const csrfToken = getCsrfToken();
        if (csrfToken) {
            headers["X-CSRF-Token"] = csrfToken;
        }
    }

    let response: Response;
    try {
        response = await fetch(url, {
            method,
            headers,
            body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
            credentials: "include",
            cache: "no-store",
            signal: options.signal,
        });
    } catch {
        throw new ApiError(
            "Unable to reach the CareerOrbit server. Please wait a moment and try again.",
            0,
            "NETWORK_ERROR",
        );
    }

    if (response.status === 204) {
        return undefined as T;
    }

    let payload: unknown = null;
    const contentType = response.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
        payload = await response.json().catch(() => null);
    }

    if (!response.ok) {
        const parsed = extractErrorMessage(
            (payload as ApiErrorPayload | null) ?? null,
            response.status,
        );
        throw new ApiError(
            parsed.message,
            response.status,
            parsed.code,
            parsed.details,
        );
    }

    // Automatically sync csrf_token if the backend returns one (register, login, /auth/me)
    if (
        payload &&
        typeof payload === "object" &&
        "csrf_token" in payload &&
        typeof (payload as { csrf_token?: unknown }).csrf_token === "string"
    ) {
        setCsrfToken((payload as { csrf_token: string }).csrf_token);
    }

    return payload as T;
}

export const api = {
    get: <T>(path: string, signal?: AbortSignal) =>
        apiRequest<T>(path, { method: "GET", signal }),
    post: <T>(path: string, body?: unknown) =>
        apiRequest<T>(path, { method: "POST", body }),
    put: <T>(path: string, body?: unknown) =>
        apiRequest<T>(path, { method: "PUT", body }),
    patch: <T>(path: string, body?: unknown) =>
        apiRequest<T>(path, { method: "PATCH", body }),
    delete: <T>(path: string) =>
        apiRequest<T>(path, { method: "DELETE" }),
};