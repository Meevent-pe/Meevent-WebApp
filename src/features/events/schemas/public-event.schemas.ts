import { z } from "zod";
import { eventDisplayBanner } from "../../../shared/lib/cloudinary-image.ts";

export const publicEventSchema = z
    .object({
        slug: z.string(),
        visibility: z.enum(["PUBLIC", "UNLISTED", "INVITE_ONLY"]).optional(),
        title: z.string(),
        description: z.string().nullable(),
        bannerUrl: z.string().nullable().transform(eventDisplayBanner),
        ageDeclaration: z
            .object({ version: z.string().min(1).max(32), text: z.string().min(1) })
            .nullish(),
        startDate: z.string().nullable(),
        endDate: z.string().nullable(),
        location: z.string().nullable(),
        latitude: z.number().min(-90).max(90).nullish(),
        longitude: z.number().min(-180).max(180).nullish(),
        category: z.object({ slug: z.string(), name: z.string() }).nullish(),
        publicationStatus: z.enum(["PUBLISHED", "CANCELLED", "CLOSED"]),
        situation: z.string(),
        salesEnabled: z.boolean(),
        cancellationReason: z.string().nullable(),
        organizerDisplayName: z.string().nullable(),
        organizerVerified: z.boolean(),
        salesBlockReason: z.string().nullable(),
        availability: z.string(),
        formSchemaJson: z.string().nullable().optional(),
        formNotice: z.string().nullable().optional(),
        ticketTypes: z.array(
            z.object({
                id: z.number().int(),
                name: z.string(),
                description: z.string().nullable(),
                priceCents: z.number().int().nonnegative(),
                currency: z.string(),
                salesStatus: z.string(),
                maxPerOrder: z.number().int().nonnegative().nullable().optional(),
                quantityTotal: z.number().int().nonnegative().optional(),
                quantitySold: z.number().int().nonnegative().optional(),
                effectiveSalesStartAt: z.string().nullish(),
                effectiveSalesEndAt: z.string().nullish(),
            })
        ),
    })
    .transform((event) =>
        event.salesBlockReason === "EVENT_UPDATE_PENDING" && event.publicationStatus !== "CANCELLED"
            ? {
                  ...event,
                  description: null,
                  startDate: null,
                  endDate: null,
                  location: null,
                  latitude: null,
                  longitude: null,
                  ticketTypes: [],
              }
            : event
    );
