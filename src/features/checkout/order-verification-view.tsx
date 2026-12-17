"use client";

import { useActionState } from "react";
import Link from "next/link";
import { CircleAlert, CircleCheck, MailCheck } from "lucide-react";
import { Button, buttonVariants } from "@/shared/components/ui/button";
import {
    formatAuthEmailCooldown,
    useAuthEmailCooldown,
} from "@/features/auth/hooks/use-auth-email-cooldown";
import type { VerificationState } from "./order-verification";

const copy = {
    READY: [
        "Confirma tu inscripción",
        "Al confirmar, enviaremos tus entradas al correo que usaste para reservar.",
    ],
    CONFIRMED: [
        "Inscripción confirmada",
        "Recibirás tus entradas por correo. También puedes verlas en Mis entradas con tu correo verificado.",
    ],
    ALREADY_USED: [
        "Tu inscripción ya está confirmada",
        "Revisa tu correo o entra a Mis entradas con tu correo verificado.",
    ],
    EXPIRED: [
        "El enlace venció",
        "Si la venta sigue abierta, vuelve al evento para hacer una nueva reserva.",
    ],
    ORDER_UNAVAILABLE: [
        "La reserva ya no está disponible",
        "El evento o las condiciones de la reserva cambiaron. Consulta el evento para conocer las opciones vigentes.",
    ],
    INVALID: [
        "El enlace no es válido",
        "Abre el enlace completo que recibiste en tu correo más reciente.",
    ],
    RETRY: [
        "No pudimos consultar la inscripción",
        "Espera un momento y vuelve a consultar el enlace.",
    ],
} as const;

export function OrderVerificationView({
    initial,
    confirm,
}: {
    initial: VerificationState;
    confirm: () => Promise<VerificationState>;
}) {
    const { isCoolingDown, secondsRemaining, startCooldown } = useAuthEmailCooldown();
    const [state, submit, pending] = useActionState(async () => {
        const result = await confirm().catch(() => ({ status: "RETRY" }) as const);
        if (result.status === "RETRY" && "retryAfterSeconds" in result && result.retryAfterSeconds)
            startCooldown(result.retryAfterSeconds);
        return result;
    }, initial);
    const canSubmit =
        state.status === "READY" || (initial.status === "READY" && state.status === "RETRY");
    const confirmed = state.status === "CONFIRMED" || state.status === "ALREADY_USED";
    const Icon = confirmed ? CircleCheck : canSubmit ? MailCheck : CircleAlert;
    const [title, description] = copy[canSubmit ? "READY" : state.status];
    return (
        <section className="space-y-5 rounded-2xl border border-neutral-200 bg-white p-5 shadow-xs sm:p-8">
            <div
                className={`grid size-12 place-items-center rounded-xl ${confirmed ? "bg-emerald-50 text-emerald-800" : "text-meevent-ink bg-rose-50"}`}
            >
                <Icon className="size-6" aria-hidden="true" />
            </div>
            <div className="space-y-2" aria-live="polite">
                <h1 className="text-2xl font-semibold tracking-tight text-[#291820] sm:text-3xl">
                    {title}
                </h1>
                <p className="text-sm leading-6 text-neutral-600">{description}</p>
            </div>
            {(canSubmit || confirmed) && "orderNumber" in (canSubmit ? initial : state) && (
                <VerificationOrder state={canSubmit ? initial : state} />
            )}
            {canSubmit && (
                <form action={submit} className="space-y-3">
                    <Button
                        className="bg-meevent-ink hover:bg-meevent-ink/90 min-h-11 w-full rounded-xl sm:w-auto"
                        disabled={pending || isCoolingDown}
                        type="submit"
                    >
                        {pending
                            ? "Confirmando…"
                            : isCoolingDown
                              ? `Reintenta en ${formatAuthEmailCooldown(secondsRemaining)}`
                              : "Confirmar inscripción"}
                    </Button>
                    {state.status === "RETRY" && (
                        <p role="alert" className="text-sm text-red-800">
                            {isCoolingDown
                                ? "Alcanzaste el límite de intentos. Espera antes de volver a confirmar."
                                : "La respuesta se interrumpió. Puedes consultar el mismo enlace o volver a intentar."}
                        </p>
                    )}
                </form>
            )}
            {confirmed && (
                <Link className={buttonVariants({ variant: "outline" })} href="/cuenta/entradas">
                    Ir a Mis entradas
                </Link>
            )}
        </section>
    );
}

function VerificationOrder({ state }: { state: VerificationState }) {
    if (!("orderNumber" in state)) return null;
    return (
        <div className="space-y-1 rounded-xl bg-neutral-50 p-4">
            {state.eventTitle && <p className="font-semibold">{state.eventTitle}</p>}
            <p className="text-sm break-words text-neutral-600">Orden {state.orderNumber}</p>
        </div>
    );
}
