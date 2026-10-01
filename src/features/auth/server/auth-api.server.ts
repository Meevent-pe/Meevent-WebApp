import "server-only";
import { z } from "zod";

import {
    authMessageResponseSchema,
    authResponseDtoSchema,
    type AuthResponseDto,
} from "@/features/auth/schemas/auth-api.schemas";
import { backendRequest } from "@/shared/services/backend-client.server";
import type {
    ForgotPasswordRequestDto,
    GoogleLoginRequestDto,
    LoginRequestDto,
    RegisterRequestDto,
    ResetPasswordRequestDto,
} from "@/features/auth/types/auth-api.types";

export const authApi = {
    async login(payload: LoginRequestDto) {
        const response = await backendRequest<unknown>("/auth/login", {
            method: "POST",
            body: payload,
        });
        return authResponseDtoSchema.parse(response) satisfies AuthResponseDto;
    },

    async register(
        payload: RegisterRequestDto,
        organizer?: { accepted_organizer_legal: boolean; organizer_legal_version: string }
    ) {
        const response = await backendRequest<unknown>(
            organizer ? "/auth/organizer/register" : "/auth/register",
            {
                method: "POST",
                body: organizer ? { account: payload, ...organizer } : payload,
            }
        );
        return authMessageResponseSchema.parse(response);
    },

    async verifyEmail(token: string) {
        const query = new URLSearchParams({ token });
        const response = await backendRequest<unknown>(`/auth/verify-email?${query}`, {
            method: "POST",
        });
        return authResponseDtoSchema.parse(response) satisfies AuthResponseDto;
    },

    async forgotPassword(payload: ForgotPasswordRequestDto) {
        const response = await backendRequest<unknown>("/auth/forgot-password", {
            method: "POST",
            body: payload,
        });
        return authMessageResponseSchema.parse(response);
    },

    async resetPassword(payload: ResetPasswordRequestDto) {
        const response = await backendRequest<unknown>("/auth/reset-password", {
            method: "POST",
            body: payload,
        });
        return authMessageResponseSchema.parse(response);
    },

    async googleLogin(payload: GoogleLoginRequestDto) {
        const response = await backendRequest<unknown>("/auth/google/login", {
            method: "POST",
            body: payload,
        });
        return authResponseDtoSchema.parse(response) satisfies AuthResponseDto;
    },

    async legalVersions() {
        return z
            .object({
                legal_version: z.string().min(1),
                organizer_legal_version: z.string().min(1),
            })
            .parse(await backendRequest<unknown>("/public/legal/versions"));
    },

    async googleRegister(
        payload: GoogleLoginRequestDto & { accepted_legal: boolean; legal_version: string },
        organizer?: { accepted_organizer_legal: boolean; organizer_legal_version: string }
    ) {
        return authResponseDtoSchema.parse(
            await backendRequest<unknown>(
                organizer ? "/auth/organizer/google/register" : "/auth/google/register",
                {
                    method: "POST",
                    body: organizer ? { account: payload, ...organizer } : payload,
                }
            )
        );
    },

    async resendVerification(email: string) {
        return authMessageResponseSchema.parse(
            await backendRequest<unknown>("/auth/resend-verification", {
                method: "POST",
                body: { email },
            })
        );
    },
    async logout(token: string, all = false) {
        await backendRequest(all ? "/auth/logout-all" : "/auth/logout", {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` },
        });
    },
};
