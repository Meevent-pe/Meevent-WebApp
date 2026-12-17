import { z } from "zod";

export const complaintBookSchema = z.object({
    available: z.boolean(),
    provider: z.object({ name: z.string(), ruc: z.string(), address: z.string() }).nullable(),
});

const text = (max: number) => z.string().trim().min(1).max(max);
const phone = z.string().trim().regex(/^[+0-9 ()-]{7,30}$/);
const email = z.email().max(254);

export const complaintSchema = z.object({
    submissionId: z.uuid(),
    fullName: text(140),
    address: text(180),
    document: z.string().trim().regex(/^[A-Za-z0-9 .-]{3,30}$/),
    phone,
    email,
    minor: z.boolean(),
    representativeName: text(140).optional(),
    representativeAddress: text(180).optional(),
    representativePhone: phone.optional(),
    representativeEmail: email.optional(),
    item: z.enum(["PRODUCT", "SERVICE"]),
    product: text(400),
    amount: z.string().regex(/^\d{1,8}(?:[.,]\d{1,2})?$/).transform(value => Number(value.replace(",", "."))),
    kind: z.enum(["CLAIM", "COMPLAINT"]),
    detail: text(4000),
    request: text(2000),
    captchaToken: text(4096),
}).refine(({ minor, representativeName, representativeAddress, representativePhone, representativeEmail }) =>
    !minor || Boolean(representativeName && representativeAddress && representativePhone && representativeEmail));

export const complaintReceiptSchema = z.object({
    number: z.string(),
    receivedAt: z.string(),
    copy: z.string(),
    pdf: z.base64().optional(),
});

export type ComplaintReceipt = z.infer<typeof complaintReceiptSchema>;
