import { z } from "zod";
import { trustedCloudinaryImage } from "../../shared/lib/cloudinary-image.ts";

export const orderNumberSchema = z.string().regex(/^MEV-\d{4}-\d{6,12}$/);
export const registrationSchema = z
    .object({
        captchaToken: z.string().min(1, "Completa la verificación de seguridad.").max(4096),
        buyerEmail: z.email().max(150).optional(),
        ageDeclarationVersion: z.string().min(1).max(32).optional(),
        buyerFullName: z.string().trim().min(1).max(150),
        buyerDni: z.string().regex(/^\d{8}$/, "El DNI debe tener ocho dígitos."),
        buyerPhone: z.string().max(20).optional(),
        formResponseJson: z.string().max(8192).optional(),
        items: z
            .array(
                z.object({
                    ticketTypeId: z.number().int().positive(),
                    quantity: z.number().int().min(1).max(10),
                })
            )
            .min(1)
            .max(10),
    })
    .refine(
        (v) => v.items.reduce((n, i) => n + i.quantity, 0) <= 10,
        "Máximo diez entradas por compra."
    );
export const guestRegistrationSchema = registrationSchema.safeExtend({
    buyerEmail: z.email().max(150),
});
export const registrationResponseSchema = z.object({
    orderNumber: orderNumberSchema,
    checkoutAccessToken: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
    totalCents: z.number().int().nonnegative().safe(),
    expiresAt: z.string(),
    formToken: z.string().nullish(),
    publicKey: z.string().nullish(),
});
export const paymentFormSchema = z.object({
    formToken: z.string().min(1),
    publicKey: z.string().min(1),
});
export const pendingReservationSchema = z.object({
    orderNumber: orderNumberSchema,
    title: z.string(),
    slug: z.string(),
    bannerUrl: z.string().nullable().transform(trustedCloudinaryImage),
    totalCents: z.number().int().nonnegative().safe(),
    expiresAt: z.string(),
});
export const checkoutStatusSchema = z.object({
    orderNumber: orderNumberSchema,
    status: z.enum([
        "PENDING",
        "PENDING_VERIFICATION",
        "PAID",
        "FAILED",
        "EXPIRED",
        "REFUNDED",
        "PAID_OVERSOLD",
    ]),
    totalCents: z.number().int().nonnegative().safe(),
    expiresAt: z.string().nullable(),
    fulfillmentBlocked: z.boolean(),
    awaitingPaymentConfirmation: z.boolean().optional(),
    summary: z
        .object({
            event: z.object({
                slug: z.string().regex(/^[a-z0-9-]{1,120}$/),
                title: z.string(),
                bannerUrl: z.string().nullable().transform(trustedCloudinaryImage),
                startsAt: z.string().nullable(),
                location: z.string().nullable(),
            }),
            items: z.array(
                z.object({
                    id: z.number().int().positive().safe(),
                    name: z.string(),
                    quantity: z.number().int().positive().safe(),
                    unitPriceCents: z.number().int().nonnegative().safe(),
                })
            ),
        })
        .nullish(),
});
export const signedReturnSchema = z.object({
    "kr-answer": z.string().min(1).max(65536),
    "kr-hash": z.string().regex(/^[a-fA-F0-9]{64}$/),
    "kr-hash-algorithm": z.literal("sha256_hmac"),
});
export type CheckoutStatus = z.infer<typeof checkoutStatusSchema>;
export function showsPaymentStep(order: CheckoutStatus) {
    return (
        order.status === "PENDING" &&
        !order.fulfillmentBlocked &&
        !order.awaitingPaymentConfirmation
    );
}

export function checkoutMessage(order: CheckoutStatus) {
    if (order.status === "REFUNDED") return "La orden está registrada como reembolsada.";
    if (order.fulfillmentBlocked || order.status === "PAID_OVERSOLD")
        return "Recibimos tu pago, pero no pudimos completar la compra. Meevent debe gestionar la devolución. No vuelvas a pagar.";
    if (
        order.awaitingPaymentConfirmation &&
        (order.status === "PENDING" || order.status === "EXPIRED")
    )
        return "Estamos verificando la autorización con Izipay. No vuelvas a pagar.";
    switch (order.status) {
        case "PAID":
            return order.totalCents === 0
                ? "Inscripción confirmada. Las entradas se enviarán por correo."
                : "Compra confirmada. Te enviaremos tus entradas por correo. La entrega puede tardar unos minutos.";
        case "PENDING_VERIFICATION":
            return "Revisa tu correo para confirmar la inscripción gratuita antes de que venza la reserva.";
        case "EXPIRED":
            return "La reserva venció. Si ya realizaste el pago, consulta nuevamente el estado antes de crear otra compra.";
        case "FAILED":
            return "El pago no se completó. Consulta el estado antes de volver a comprar.";
        default:
            return "Reserva pendiente de pago. La respuesta del formulario se verifica en el servidor.";
    }
}
