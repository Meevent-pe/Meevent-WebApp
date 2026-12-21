import "server-only";

import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { headers as requestHeaders } from "next/headers";
import { getServerEnv } from "@/shared/config/env.server";
import type { ApiErrorDto } from "@/shared/types/api-error.types";

const DEFAULT_TIMEOUT_MS = 10_000;

export class BackendApiError extends Error {
    constructor(
        public readonly status: number,
        public readonly payload: ApiErrorDto,
        public readonly retryAfterSeconds?: number,
        public readonly responseBody?: unknown
    ) {
        super(payload.message);
        this.name = "BackendApiError";
    }
}

interface BackendRequestOptions extends Omit<RequestInit, "body"> {
    body?: unknown;
}

function buildUrl(endpoint: string) {
    const { API_URL } = getServerEnv();
    const baseUrl = API_URL.endsWith("/") ? API_URL.slice(0, -1) : API_URL;
    const path = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;

    return `${baseUrl}${path}`;
}

async function parseResponse(response: Response): Promise<unknown> {
    if (response.status === 204) {
        return undefined;
    }

    const contentType = response.headers.get("content-type") ?? "";

    if (contentType.includes("application/json")) {
        return response.json();
    }

    const text = await response.text();
    return text || undefined;
}

function isApiErrorDto(value: unknown): value is ApiErrorDto {
    if (!value || typeof value !== "object") {
        return false;
    }

    const candidate = value as Partial<ApiErrorDto>;
    return typeof candidate.code === "string" && typeof candidate.message === "string";
}

async function backendFetch(endpoint: string, options: BackendRequestOptions = {}) {
    const headers = new Headers(options.headers);
    const sharedSecret = process.env.MEEVENT_BFF_IP_SECRET;
    if (sharedSecret && process.env.VERCEL === "1") {
        // Vercel replaces the incoming forwarding header at its trusted edge.
        const ip = (await requestHeaders()).get("x-forwarded-for")?.trim();
        if (ip && isIP(ip)) {
            const timestamp = String(Math.floor(Date.now() / 1000));
            const signature = createHmac("sha256", sharedSecret)
                .update(`${timestamp}\n${ip}`)
                .digest("hex");
            headers.set("X-Meevent-Client-IP", ip);
            headers.set("X-Meevent-IP-Timestamp", timestamp);
            headers.set("X-Meevent-IP-Signature", signature);
        }
    }

    if (options.body !== undefined && !headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
    }

    const response = await fetch(buildUrl(endpoint), {
        ...options,
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
        cache: options.cache ?? "no-store",
        headers,
        signal: options.signal ?? AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
    });

    if (!response.ok) {
        const payload = await parseResponse(response);
        const apiError: ApiErrorDto = isApiErrorDto(payload)
            ? payload
            : {
                  code: "HTTP_ERROR",
                  message: `La API respondió con estado ${response.status}.`,
              };

        const retryAfter = Number(response.headers.get("retry-after"));
        throw new BackendApiError(
            response.status,
            apiError,
            Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : undefined,
            payload
        );
    }

    return response;
}

export async function backendRequest<T>(endpoint: string, options: BackendRequestOptions = {}) {
    return (await parseResponse(await backendFetch(endpoint, options))) as T;
}

export function backendDownload(endpoint: string, token: string) {
    return backendFetch(endpoint, { headers: { Authorization: `Bearer ${token}` } });
}
