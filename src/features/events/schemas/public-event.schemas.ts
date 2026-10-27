import { z } from "zod";

export const publicEventSchema = z
    .object({
        slug: z.string(),
        title: z.string(),
        description: z.string().nullable(),
        bannerUrl: z.string().nullable(),
        startDate: z.string().nullable(),
        endDate: z.string().nullable(),
        location: z.string().nullable(),
        publicationStatus: z.enum(["PUBLISHED", "CANCELLED", "CLOSED"]),
        situation: z.string(),
        salesEnabled: z.boolean(),
        cancellationReason: z.string().nullable(),
        organizerDisplayName: z.string().nullable(),
        organizerVerified: z.boolean(),
        salesBlockReason: z.string().nullable(),
        availability: z.string(),
        ticketTypes: z.array(
            z.object({
                id: z.number().int(),
                name: z.string(),
                description: z.string().nullable(),
                priceCents: z.number().int().nonnegative(),
                currency: z.string(),
                salesStatus: z.string(),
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
                  ticketTypes: [],
              }
            : event
    );
