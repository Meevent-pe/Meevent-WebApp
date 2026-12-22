"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSession } from "@/features/auth/session.server";
import { payoutCciError, payoutCciPattern } from "@/features/organizer/lib/payout-cci";
import {
    accountRequest,
    admissionsApi,
    changesPath,
    eventPath,
    orderPath,
    refundPath,
} from "../server/admissions-api.server";
import { refundErrors } from "@/features/admissions/lib/refunds";
import { BackendApiError } from "@/shared/services/backend-client.server";
import { saleLimits, type AssistedSale, type Sale, type Scan } from "../contracts";
import { amountInCents, soles } from "../lib/view";

type Result<T> =
    | { data: T; error?: never; retryAfterSeconds?: never }
    | { data?: never; error: string; retryAfterSeconds?: number };
const idSchema = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
const orderSchema = z.string().regex(/^[a-zA-Z0-9-]{1,80}$/);
const qrSchema = z.string().trim().pipe(z.uuid("El QR es inválido."));

async function run<T>(
    ownerOnly: boolean,
    operation: (token: string) => Promise<T>,
    messages?: Readonly<Record<string, string>>
): Promise<Result<T>> {
    const session = await getSession();
    if (!session) return { error: "Vuelve a iniciar sesión para continuar." };
    if (ownerOnly && session.role !== "ORGANIZER")
        return { error: "No tienes permiso para esta operación." };
    try {
        return { data: await operation(session.accessToken) };
    } catch (error) {
        if (error instanceof BackendApiError) {
            if (error.status === 401)
                return { error: "Tu sesión terminó. Vuelve a iniciar sesión." };
            if (error.status === 403)
                return { error: "Tu cuenta ya no tiene acceso a esta operación." };
            if (error.status >= 500)
                return {
                    error: "La operación no pudo confirmarse. Si reintentas, usa los mismos datos.",
                };
            return {
                error: messages?.[error.payload.code] ?? error.payload.message,
                retryAfterSeconds: error.retryAfterSeconds,
            };
        }
        if (error instanceof z.ZodError)
            return { error: error.issues[0]?.message ?? "Revisa los datos." };
        return { error: "No pudimos confirmar la operación. Si reintentas, usa los mismos datos." };
    }
}

export async function scanTicket(eventId: number, value: string): Promise<Result<Scan>> {
    return run(false, (token) =>
        admissionsApi.scan(token, qrSchema.parse(value), idSchema.parse(eventId))
    );
}

export async function scanTicketByQr(value: string): Promise<Result<Scan>> {
    return run(true, (token) => admissionsApi.scan(token, qrSchema.parse(value)));
}

export async function saveCheckInStaff(
    eventId: number,
    details: { email: string } | { userId: number }
) {
    return run(true, async (token) => {
        const base = `${eventPath(idSchema.parse(eventId))}/check-in-staff`;
        if ("email" in details) {
            const email = z
                .email({ error: "Ingresa un correo válido." })
                .max(150)
                .parse(details.email.trim());
            await accountRequest(token, base, "PUT", { email });
        } else {
            await accountRequest(token, `${base}/${idSchema.parse(details.userId)}`, "DELETE");
        }
        revalidatePath(`/organizador/eventos/${eventId}/ingreso`);
        return true;
    });
}

export async function updateAdmission(eventId: number, ticketId: number, details: unknown) {
    return run(true, async (token) => {
        const input = z
            .object({
                requestId: z.uuid(),
                action: z.enum(["ADMIT", "REVERT"]),
                reason: z.string().trim().min(1, "Escribe el motivo.").max(500),
            })
            .parse(details);
        await accountRequest(
            token,
            changesPath(idSchema.parse(eventId), idSchema.parse(ticketId)),
            "POST",
            input
        );
        revalidatePath(`/organizador/eventos/${eventId}/ingreso`);
        revalidatePath(`/organizador/eventos/${eventId}/ingreso/${ticketId}`);
        return true;
    });
}

export async function recordSale(eventId: number, details: unknown) {
    return run(
        true,
        async (
            token
        ): Promise<
            { assisted: false } | { assisted: true; sale: Pick<AssistedSale, "id" | "orderNumber"> }
        > => {
            const id = idSchema.parse(eventId);
            const values = z
                .object({
                    requestId: z.uuid(),
                    type: z.enum(["door", "assisted"]),
                    ticketTypeId: idSchema,
                    quantity: z.number().int().min(1),
                    amount: z.string(),
                    checkInNow: z.boolean(),
                    buyerEmail: z.union([z.literal(""), z.email().max(150)]),
                    buyerFullName: z.string().max(150),
                    answers: z.string().max(8192),
                })
                .parse(details);
            const limits = saleLimits[values.type];
            if (values.quantity > limits.quantity)
                throw new BackendApiError(400, {
                    code: "VALIDATION_ERROR",
                    message: `Puedes registrar hasta ${limits.quantity} entradas por operación de esta modalidad.`,
                });
            const amountCents = amountInCents(values.amount);
            if (amountCents === null || amountCents > limits.amountCents)
                throw new BackendApiError(400, {
                    code: "VALIDATION_ERROR",
                    message: `Ingresa un importe en soles de hasta ${soles(limits.amountCents)}, con un máximo de dos decimales.`,
                });
            const shared = {
                requestId: values.requestId,
                ticketTypeId: values.ticketTypeId,
                quantity: values.quantity,
                amountCents,
            };
            const result =
                values.type === "door"
                    ? {
                          assisted: false as const,
                          sale: await accountRequest<Sale>(
                              token,
                              `${eventPath(id)}/door-sales`,
                              "POST",
                              shared
                          ),
                      }
                    : {
                          assisted: true as const,
                          sale: await accountRequest<AssistedSale>(
                              token,
                              `${eventPath(id)}/assisted-sales`,
                              "POST",
                              {
                                  ...shared,
                                  checkInNow: values.checkInNow,
                                  buyerEmail: values.buyerEmail || null,
                                  buyerFullName: values.buyerFullName || null,
                                  formResponseJson: values.answers || null,
                              }
                          ),
                      };
            revalidatePath(`/organizador/eventos/${eventId}`);
            revalidatePath(`/organizador/eventos/${eventId}/pedidos`);
            if (!result.assisted) return { assisted: false };
            const { id: saleId, orderNumber } = result.sale;
            return { assisted: true, sale: { id: saleId, orderNumber } };
        }
    );
}

export async function resendOrder(order: string) {
    return run(true, async (token) => {
        await accountRequest(token, `${orderPath(orderSchema.parse(order))}/resend-email`, "POST");
        return true;
    });
}

export async function requestRefund(order: string, change: number, tickets: number[]) {
    return run(
        false,
        async (token) => {
            const changeId = idSchema.parse(change);
            const ticketIds = z
                .array(idSchema)
                .min(1, "Selecciona al menos una entrada.")
                .max(100)
                .parse(tickets);
            await accountRequest(token, refundPath(orderSchema.parse(order)), "POST", {
                changeId,
                ticketIds,
            });
            revalidatePath("/cuenta/entradas");
            revalidatePath(`/cuenta/entradas/${order}/reembolsos`);
            return true;
        },
        refundErrors
    );
}

export async function savePayoutAccount(value: string) {
    return run(true, async (token) => {
        const payoutAccount = z
            .string()
            .regex(new RegExp(`^${payoutCciPattern}$`), payoutCciError)
            .parse(value);
        await accountRequest(token, "/organizer/me", "PATCH", { payoutAccount });
        revalidatePath("/organizador/resultados");
        return true;
    });
}
