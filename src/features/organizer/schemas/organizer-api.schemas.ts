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

export const organizerReviewDtoSchema = z.object({
    status: z.enum(["NOT_SUBMITTED", "PENDING", "APPROVED", "REJECTED", "REVOKED"]),
    reason: z.string().nullable(),
    nextUpdateAllowedAt: z.string().nullable(),
    canEditIdentity: z.boolean().optional(),
    canSubmit: z.boolean(),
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
