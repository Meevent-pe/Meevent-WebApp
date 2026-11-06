import { z } from "zod";

export const orderNumberSchema = z.string().regex(/^MEV-\d{4}-\d{6,12}$/);
export const registrationSchema = z
    .object({
        captchaToken: z.string().min(1, "Completa la verificación de seguridad.").max(4096),
        buyerEmail: z.email().max(150),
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
});
export const signedReturnSchema = z.object({
    "kr-answer": z.string().min(1).max(65536),
    "kr-hash": z.string().regex(/^[a-fA-F0-9]{64}$/),
    "kr-hash-algorithm": z.literal("sha256_hmac"),
});
export type CheckoutStatus = z.infer<typeof checkoutStatusSchema>;
export function checkoutMessage(order: CheckoutStatus) {
    if (order.fulfillmentBlocked || order.status === "PAID_OVERSOLD")
        return "Recibimos tu pago, pero no pudimos completar la compra. Meevent debe gestionar la devolución. No vuelvas a pagar.";
    switch (order.status) {
        case "PAID":
            return "Pago confirmado. Las entradas se enviarán por correo; la entrega puede tardar unos minutos.";
        case "PENDING_VERIFICATION":
            return "Revisa tu correo para confirmar la inscripción gratuita antes de que venza la reserva.";
        case "EXPIRED":
            return "La reserva venció. Si ya realizaste el pago, consulta nuevamente el estado antes de crear otra compra.";
        case "REFUNDED":
            return "La orden está registrada como reembolsada.";
        case "FAILED":
            return "El pago no se completó. Consulta el estado antes de volver a comprar.";
        default:
            return "Reserva pendiente de pago. La respuesta del formulario se verifica en el servidor.";
    }
}
