import { z } from "zod";
import { eventDisplayBanner } from "../../../shared/lib/cloudinary-image.ts";

export const eventSlugSchema = z.string().regex(/^[a-z0-9-]{1,120}$/);
export const visibilitySchema = z.enum(["PUBLIC", "UNLISTED", "INVITE_ONLY"]);
export const availabilitySchema = z.enum(["ON_SALE", "COMING_SOON", "SOLD_OUT", "SALES_ENDED"]);
const optionSchema = z.object({ slug: z.string(), name: z.string() });
const citySchema = z.object({ id: z.number().int().positive(), name: z.string() });

export const catalogCardSchema = z.object({
    slug: eventSlugSchema,
    title: z.string(),
    adultsOnly: z.boolean().optional(),
    bannerUrl: z.string().nullable().transform(eventDisplayBanner),
    squareImageUrl: z
        .string()
        .nullish()
        .transform((url) => eventDisplayBanner(url ?? null)),
    startsAt: z.string(),
    endsAt: z.string().nullable(),
    timezone: z.string(),
    venueName: z.string().nullable(),
    city: citySchema.nullable(),
    category: optionSchema,
    organizerName: z.string().nullable(),
    currency: z.literal("PEN"),
    priceFromCents: z.number().int().nonnegative().nullable(),
    availability: availabilitySchema,
});

function paginated<T extends z.ZodType>(schema: T) {
    return z.object({
        content: z.array(schema),
        page: z.object({
            number: z.number().int().nonnegative(),
            totalPages: z.number().int().nonnegative(),
            totalElements: z.number().int().nonnegative(),
        }),
    });
}

export const catalogPageSchema = paginated(catalogCardSchema).extend({
    supportsPriceRange: z.boolean().optional(),
});
export const catalogFiltersSchema = z.object({
    categories: z.array(optionSchema),
    cities: z.array(citySchema),
    categoriesComplete: z.boolean().optional(),
});
export const settingsSchema = z.object({
    visibility: visibilitySchema,
    categorySlug: z.string().nullable(),
});
export const invitationSchema = z.object({
    id: z.number().int().positive(),
    email: z.email(),
    grantedAt: z.string(),
    deliveryStatus: z.enum(["REQUESTED", "SENT", "FAILED"]),
    deliveryRequestedAt: z.string(),
});
export const invitationsSchema = paginated(invitationSchema);

export type CatalogCard = z.infer<typeof catalogCardSchema>;
export type CatalogFilters = z.infer<typeof catalogFiltersSchema>;
export type EventVisibility = z.infer<typeof visibilitySchema>;
export const visibilityLabels = {
    PUBLIC: "Público",
    UNLISTED: "Solo con enlace",
    INVITE_ONLY: "Por invitación",
} satisfies Record<EventVisibility, string>;
