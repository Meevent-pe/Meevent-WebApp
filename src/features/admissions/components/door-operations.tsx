"use client";

import { Input } from "@/shared/components/ui/input";
import { useRouter } from "next/navigation";
import {
    saveCheckInStaff,
    updateAdmission,
    resendOrder,
    savePayoutAccount,
} from "../actions/admissions.actions";
import type { AdmissionAction } from "../contracts";
import { Mutation, useRetryIdentifier } from "./mutation";

export function AssignStaff({ eventId }: { eventId: number }) {
    return (
        <Mutation
            label="Asignar permiso"
            intent="primary"
            success="Permiso de escaneo asignado."
            submit={(data) => saveCheckInStaff(eventId, { email: String(data.get("email") ?? "") })}
        >
            <label className="block text-sm">
                Correo de una cuenta verificada
                <Input name="email" type="email" autoComplete="off" maxLength={150} required />
            </label>
            <p className="text-sm text-neutral-600">
                La persona verá el evento en Mi cuenta → Check-in asignado. Avísale cuando le des el
                permiso.
            </p>
        </Mutation>
    );
}

export function RevokeStaff({ eventId, userId }: { eventId: number; userId: number }) {
    return (
        <Mutation
            label="Revocar"
            intent="danger"
            success="Permiso revocado."
            confirm="¿Revocar el permiso de escaneo para este evento?"
            submit={() => saveCheckInStaff(eventId, { userId })}
        />
    );
}

export function CorrectAdmission({
    eventId,
    ticketId,
    action,
}: {
    eventId: number;
    ticketId: number;
    action: AdmissionAction;
}) {
    const retry = useRetryIdentifier();
    const label = action === "ADMIT" ? "Registrar ingreso" : "Revertir ingreso";
    return (
        <Mutation
            label={label}
            success="Cambio registrado."
            confirm={`¿Confirmar: ${label.toLowerCase()}?`}
            submit={async (data) => {
                const payload = { action, reason: String(data.get("reason") ?? "").trim() };
                const result = await updateAdmission(eventId, ticketId, {
                    ...payload,
                    requestId: retry.forPayload(payload),
                });
                if (!result.error) retry.clear();
                return result;
            }}
        >
            <label className="block text-sm">
                Motivo del cambio
                <Input name="reason" maxLength={500} required />
            </label>
        </Mutation>
    );
}

export function ResendOrder({ order }: { order: string }) {
    const router = useRouter();
    return (
        <Mutation
            label="Reenviar entradas"
            success="Entradas reenviadas al correo de la orden."
            cooldownOnSuccess={60}
            submit={async () => {
                const result = await resendOrder(order);
                if (!result.error) router.refresh();
                return result;
            }}
        />
    );
}

export function PayoutAccountForm() {
    return (
        <Mutation
            label="Guardar cuenta de abono"
            intent="primary"
            success="Datos de abono guardados."
            submit={(data) => savePayoutAccount(String(data.get("payoutAccount") ?? ""))}
        >
            <label className="block text-sm">
                Banco y número de cuenta o CCI
                <Input name="payoutAccount" autoComplete="off" maxLength={50} required />
            </label>
        </Mutation>
    );
}
