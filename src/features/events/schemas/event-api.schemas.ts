import { z } from "zod";
import { trustedCloudinaryImage } from "../../../shared/lib/cloudinary-image.ts";

export const eventResponseDtoSchema = z.object({
    id: z.number().int().positive(),
    slug: z.string().min(1),
    title: z.string(),
    categorySlug: z.string().nullish(),
    description: z.string().nullable(),
    bannerUrl: z.string().nullable().transform(trustedCloudinaryImage),
    squareImageUrl: z
        .string()
        .nullish()
        .transform((url) => trustedCloudinaryImage(url ?? null)),
    adultsOnly: z.boolean().default(false),
    status: z.enum(["DRAFT", "PUBLISHED", "CANCELLED", "CLOSED"]),
    startsAt: z.string().nullable(),
    endsAt: z.string().nullable(),
    timezone: z.string().nullable(),
    venueName: z.string().nullable(),
    address: z.string().nullable(),
    cityId: z.number().int().positive().nullable(),
    latitude: z.number().nullable(),
    longitude: z.number().nullable(),
    salesOpenAt: z.string().nullable(),
    salesCloseAt: z.string().nullable(),
    reviewStatus: z.enum([
        "NOT_SUBMITTED",
        "PENDING",
        "IN_REVIEW",
        "APPROVED",
        "REJECTED",
        "REVOKED",
    ]),
    reviewReason: z.string().nullable(),
    editable: z.boolean(),
    firstPublishedAt: z.string().nullable(),
    deletedAt: z.string().nullable(),
    cancelledAt: z.string().nullable(),
    cancellationReason: z.string().nullable(),
    situation: z.string(),
    salesEnabled: z.boolean(),
    contentVersion: z.number().int().nonnegative(),
    salesPaused: z.boolean(),
});

export const eventPageDtoSchema = z
    .object({
        content: z.array(eventResponseDtoSchema),
        page: z.object({
            size: z.number().int().nonnegative(),
            number: z.number().int().nonnegative(),
            totalElements: z.number().int().nonnegative(),
            totalPages: z.number().int().nonnegative(),
        }),
    })
    .transform(({ content, page }) => ({
        content,
        ...page,
        first: page.number === 0,
        last: page.totalPages === 0 || page.number >= page.totalPages - 1,
    }));

export const cloudinaryUploadResponseSchema = z.object({
    secure_url: z.string().refine((value) => trustedCloudinaryImage(value) !== null),
    public_id: z.string().min(1),
    resource_type: z.literal("image"),
    width: z.number().int().positive(),
    height: z.number().int().positive(),
    bytes: z.number().int().positive(),
    format: z.string().toLowerCase(),
});
