import "server-only";
import { z } from "zod";

import {
    organizerProfileDtoSchema,
    organizerReviewDtoSchema,
    type OrganizerProfileDto,
} from "@/features/organizer/schemas/organizer-api.schemas";
import type {
    OnboardOrganizerRequestDto,
    UpdateOrganizerProfileDto,
} from "@/features/organizer/types/organizer-api.types";
import { backendRequest } from "@/shared/services/backend-client.server";

export const organizerApi = {
    async payoutAccount(accessToken: string, reveal = false) {
        return z
            .object({
                configured: z.boolean(),
                lastFour: z
                    .string()
                    .regex(/^\d{4}$/)
                    .nullish()
                    .transform((value) => value ?? null),
                account: z
                    .string()
                    .nullish()
                    .transform((value) => value ?? null),
            })
            .parse(
                await backendRequest(
                    `/organizer/me/payout-account${reveal ? "?reveal=true" : ""}`,
                    {
                        headers: { Authorization: `Bearer ${accessToken}` },
                    }
                )
            );
    },
    async review(accessToken: string) {
        return organizerReviewDtoSchema.parse(
            await backendRequest("/organizer/me/review", {
                headers: { Authorization: `Bearer ${accessToken}` },
            })
        );
    },
    async submitReview(accessToken: string) {
        return organizerReviewDtoSchema.parse(
            await backendRequest("/organizer/me/review", {
                method: "POST",
                headers: { Authorization: `Bearer ${accessToken}` },
            })
        );
    },
    async getCurrent(accessToken: string) {
        const response = await backendRequest<unknown>("/organizer/me", {
            headers: {
                Authorization: `Bearer ${accessToken}`,
            },
        });

        return organizerProfileDtoSchema.parse(response) satisfies OrganizerProfileDto;
    },

    async onboard(payload: OnboardOrganizerRequestDto, accessToken: string) {
        const response = await backendRequest<unknown>("/organizer/onboard", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${accessToken}`,
            },
            body: payload,
        });

        return z
            .object({ profile: organizerProfileDtoSchema, accessToken: z.string().min(1) })
            .parse(response);
    },
    async update(payload: UpdateOrganizerProfileDto, accessToken: string) {
        return organizerProfileDtoSchema.parse(
            await backendRequest<unknown>("/organizer/me", {
                method: "PATCH",
                headers: { Authorization: `Bearer ${accessToken}` },
                body: payload,
            })
        );
    },
};
