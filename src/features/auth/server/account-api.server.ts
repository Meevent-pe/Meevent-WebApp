import "server-only";
import { z } from "zod";
import { authResponseDtoSchema } from "@/features/auth/schemas/auth-api.schemas";
import { backendRequest } from "@/shared/services/backend-client.server";

export const accountApi = {
    async loginMethods(token: string) {
        return z
            .object({ enabledMethods: z.array(z.enum(["PASSWORD", "GOOGLE"])) })
            .parse(
                await backendRequest<unknown>("/account/login-methods", {
                    headers: { Authorization: `Bearer ${token}` },
                })
            );
    },
    async password(
        token: string,
        body: { new_password: string; current_password?: string; google_id_token?: string }
    ) {
        return authResponseDtoSchema.parse(
            await backendRequest<unknown>("/account/password", {
                method: "PUT",
                headers: { Authorization: `Bearer ${token}` },
                body,
            })
        );
    },
    async linkGoogle(token: string, body: { id_token: string; current_password: string }) {
        return authResponseDtoSchema.parse(
            await backendRequest<unknown>("/account/google/link", {
                method: "POST",
                headers: { Authorization: `Bearer ${token}` },
                body,
            })
        );
    },
};
