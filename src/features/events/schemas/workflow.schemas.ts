import { z } from "zod";

const id = z.number().int().positive();
export const reviewStatusSchema = z.enum([
    "NOT_SUBMITTED",
    "PENDING",
    "IN_REVIEW",
    "APPROVED",
    "REJECTED",
    "REVOKED",
]);
export const eventReviewSchema = z.object({
    status: reviewStatusSchema,
    reason: z.string().nullable(),
    missingFields: z.array(z.string()),
    organizerApproved: z.boolean(),
    editable: z.boolean(),
    firstPublishedAt: z.string().nullable(),
});
export const ticketSchema = z.object({
    id,
    eventId: id,
    name: z.string(),
    description: z.string().nullable(),
    priceCents: z.number().int().nonnegative(),
    currency: z.string(),
    quantityTotal: z.number().int(),
    quantityPaid: z.number().int(),
    quantityReserved: z.number().int(),
    quantityAvailable: z.number().int(),
    maxPerOrder: z.number().int(),
    isActive: z.boolean(),
    salesStatus: z.string(),
    salesStartAt: z.string().nullable(),
    salesEndAt: z.string().nullable(),
    effectiveSalesStartAt: z.string().nullable(),
    effectiveSalesEndAt: z.string().nullable(),
});
export const MAX_TICKET_PRICE_CENTS = 100_000;

export const ticketInputSchema = z
    .object({
        name: z.string().trim().min(3).max(100),
        description: z.string().max(255),
        priceCents: z.number().int().min(0).max(MAX_TICKET_PRICE_CENTS),
        quantityTotal: z.number().int().min(1).max(5000),
        maxPerOrder: z.number().int().min(0).max(10),
        salesStartAt: z.iso.datetime({ offset: true }).optional(),
        salesEndAt: z.iso.datetime({ offset: true }).optional(),
    })
    .refine(
        (v) =>
            !v.salesStartAt ||
            !v.salesEndAt ||
            Date.parse(v.salesStartAt) < Date.parse(v.salesEndAt),
        "El cierre debe ser posterior a la apertura."
    );
export const formFieldSchema = z
    .object({
        key: z.string().regex(/^[a-z][a-z0-9_]{0,49}$/),
        label: z.string().trim().min(1).max(250),
        type: z.enum(["text", "number", "select", "multiselect", "checkbox"]),
        required: z.boolean(),
        options: z.array(z.string().trim().min(1).max(100)).max(20).nullable().optional(),
        minValue: z.number().min(-1e9).max(1e9).nullable().optional(),
        maxValue: z.number().min(-1e9).max(1e9).nullable().optional(),
    })
    .superRefine((field, context) => {
        const selection = field.type === "select" || field.type === "multiselect";
        if (
            selection &&
            (!field.options?.length || new Set(field.options).size !== field.options.length)
        )
            context.addIssue({
                code: "custom",
                message: "Añade opciones únicas para la selección.",
                path: ["options"],
            });
        if (!selection && field.options?.length)
            context.addIssue({
                code: "custom",
                message: "Este tipo no admite opciones.",
                path: ["options"],
            });
        if (field.type !== "number" && (field.minValue != null || field.maxValue != null))
            context.addIssue({
                code: "custom",
                message: "Los límites solo se permiten en preguntas numéricas.",
            });
        if (field.minValue != null && field.maxValue != null && field.minValue > field.maxValue)
            context.addIssue({ code: "custom", message: "Límites incoherentes." });
    });
export const formFieldsSchema = z
    .array(formFieldSchema)
    .max(5)
    .refine(
        (fields) => new Set(fields.map((f) => f.key)).size === fields.length,
        "Las claves deben ser únicas."
    );
export const formSchema = z.object({
    id,
    version: z.number().int(),
    schemaJson: z.array(formFieldSchema),
});
export const changeSchema = z.object({
    id,
    eventId: id,
    sourceVersion: z.number().int(),
    revision: z.number().int(),
    status: z.enum(["DRAFT", "PENDING", "APPROVED", "REJECTED", "WITHDRAWN"]),
    essential: z.boolean(),
    previousData: z.record(z.string(), z.unknown()).optional(),
    proposedData: z.record(z.string(), z.unknown()),
    reason: z.string(),
    decisionReason: z.string().nullable(),
    submittedAt: z.string().nullable(),
    decidedAt: z.string().nullable(),
});
export const answersPageSchema = z.object({
    content: z.array(
        z.object({
            orderNumber: z.string(),
            orderStatus: z.string(),
            schemaId: id,
            schemaVersion: z.number().int(),
            questions: z.array(formFieldSchema),
            answers: z.record(z.string(), z.unknown()),
            submittedAt: z.string(),
        })
    ),
    page: z.number().int(),
    size: z.number().int(),
    totalElements: z.number().int(),
    totalPages: z.number().int(),
});
export type TicketType = z.infer<typeof ticketSchema>;
export type FormField = z.infer<typeof formFieldSchema>;
export type EventChange = z.infer<typeof changeSchema>;

export function configurationEditable(event: {
    editable: boolean;
    firstPublishedAt: string | null;
    reviewStatus: string;
}) {
    return event.editable && event.firstPublishedAt === null && event.reviewStatus !== "IN_REVIEW";
}
