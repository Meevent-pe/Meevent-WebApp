import { z } from "zod";

const optionalText = <T extends z.ZodType<string>>(schema: T) =>
    z.preprocess(
        (value) => (typeof value === "string" && value.trim() ? value.trim() : undefined),
        schema.optional()
    );

const optionalPrice = optionalText(z.string().regex(/^\d{1,6}(?:[.,]\d{1,2})?$/));

export function budgetCents(value: string) {
    const [soles, decimals = ""] = value.split(/[.,]/);
    return Number(soles) * 100 + Number(decimals.padEnd(2, "0"));
}

export const catalogFieldsSchema = z.object({
    q: optionalText(z.string().max(120)),
    category: optionalText(z.string().regex(/^[a-z0-9-]{1,100}$/)),
    cityId: optionalText(z.string().regex(/^[1-9]\d{0,14}$/)),
    from: optionalText(z.iso.date()),
    to: optionalText(z.iso.date()),
    price: z.enum(["FREE", "PAID"]).optional().catch(undefined),
    minPrice: optionalPrice,
    maxPrice: optionalPrice,
    availability: z
        .enum(["ON_SALE", "COMING_SOON", "SOLD_OUT", "SALES_ENDED"])
        .optional()
        .catch(undefined),
    sort: z.enum(["AVAILABLE_FIRST", "SOONEST"]).catch("AVAILABLE_FIRST"),
    page: z.preprocess(
        (value) => (typeof value === "string" && /^\d+$/.test(value) ? Number(value) : 0),
        z.number().int().min(0).max(2000).catch(0)
    ),
});

export const catalogQuerySchema = catalogFieldsSchema
    .refine(({ from, to }) => !from || !to || from <= to, {
        path: ["to"],
        message: "La fecha final debe ser igual o posterior a la inicial.",
    })
    .refine(
        ({ minPrice, maxPrice }) =>
            !minPrice || !maxPrice || budgetCents(minPrice) <= budgetCents(maxPrice),
        { path: ["maxPrice"], message: "El precio máximo debe ser igual o mayor que el mínimo." }
    );

export type CatalogQuery = z.infer<typeof catalogQuerySchema>;

export function catalogParams(query: CatalogQuery, page = query.page) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries({ ...query, page })) {
        if (value && !(key === "sort" && value === "AVAILABLE_FIRST"))
            params.set(key, String(value));
    }
    return params;
}

export function catalogHref(query: CatalogQuery, page = 0) {
    const params = catalogParams(query, page);
    return params.size ? `/?${params}` : "/";
}
