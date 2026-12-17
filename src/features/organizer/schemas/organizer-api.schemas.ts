import { z } from "zod";

export const organizerProfileDtoSchema = z.object({
    id: z.number().int().positive(),
    legalName: z.string().nullable(),
    displayName: z.string().nullable(),
    ruc: z.string().nullable(),
    contactPhone: z.string().nullable(),
    bio: z.string().nullable(),
    logoUrl: z.string().nullable(),
    verified: z.boolean(),
    createdAt: z.string().min(1),
    dni: z.string().nullable(),
    birthDate: z.string().nullable(),
    profileComplete: z.boolean(),
    missingFields: z.array(z.string()),
});

export type OrganizerProfileDto = z.infer<typeof organizerProfileDtoSchema>;

const organizerReviewStatus = z.enum(["NOT_SUBMITTED", "PENDING", "APPROVED", "REJECTED", "REVOKED"]);

export const organizerReviewDtoSchema = z.object({
    status: organizerReviewStatus,
    reason: z.string().nullable(),
    nextUpdateAllowedAt: z.string().nullable(),
    canEditIdentity: z.boolean().optional(),
    canSubmit: z.boolean(),
    profileApproved: z.boolean().optional(),
    requestStatus: organizerReviewStatus.nullish(),
    requestReason: z.string().nullish(),
    editBlockReason: z.enum(["ORGANIZER_REVIEW_PENDING", "ORGANIZER_HAS_COMMITMENTS", "ORGANIZER_UPDATE_COOLDOWN"]).nullish(),
    proposedIdentity: z.object({
        legalName: z.string().nullable(),
        displayName: z.string().nullable(),
        ruc: z.string().nullable(),
        contactPhone: z.string().nullable(),
        dni: z.string().nullable(),
        birthDate: z.string().nullable(),
        organizerLegalVersion: z.string().nullable(),
    }),
}).transform((review) => ({
    ...review,
    canEditIdentity:
        review.canEditIdentity ?? (review.status !== "APPROVED" && review.status !== "PENDING"),
}));
export type OrganizerReviewDto = z.infer<typeof organizerReviewDtoSchema>;
