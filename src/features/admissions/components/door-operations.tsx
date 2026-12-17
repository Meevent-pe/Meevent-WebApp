"use client";

import { Input } from "@/shared/components/ui/input";
import { useId, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/shared/components/ui/alert-dialog";
import { Button } from "@/shared/components/ui/button";
import { Spinner } from "@/shared/components/ui/spinner";
import { saveCheckInStaff, updateAdmission, resendOrder } from "../actions/admissions.actions";
import type { AdmissionAction } from "../contracts";
import { Mutation, useRetryIdentifier } from "./mutation";

export function AssignStaff({ eventId }: { eventId: number }) {
    const emailId = useId();
    return (
        <div className="space-y-2">
            <Mutation
                label="Asignar permiso"
                feedback="toast"
                intent="primary"
                fieldsetClassName="grid items-end gap-2 space-y-0 min-[420px]:grid-cols-[minmax(0,1fr)_auto]"
                submitClassName="rounded-md"
                success="Permiso de escaneo asignado."
                submit={(data) =>
                    saveCheckInStaff(eventId, { email: String(data.get("email") ?? "") })
                }
            >
                <label htmlFor={emailId} className="block min-w-0 space-y-1.5 text-sm font-medium">
                    <span className="sr-only">Correo de una cuenta verificada</span>
                    <Input
                        id={emailId}
                        name="email"
                        type="email"
                        autoComplete="off"
                        maxLength={150}
                        placeholder="Correo de una cuenta verificada"
                        aria-describedby={`${emailId}-hint`}
                        className="h-10"
                        required
                    />
                </label>
            </Mutation>
            <p id={`${emailId}-hint`} className="text-xs text-neutral-600">
                El evento aparecerá en «Check-in asignado» de su cuenta.
            </p>
        </div>
    );
}

export function RevokeStaff({
    eventId,
    userId,
    email,
}: {
    eventId: number;
    userId: number;
    email: string;
}) {
    const [open, setOpen] = useState(false);
    const [pending, startTransition] = useTransition();
    const inFlight = useRef(false);

    function revoke() {
        if (inFlight.current) return;
        inFlight.current = true;
        startTransition(async () => {
            try {
                const result = await saveCheckInStaff(eventId, { userId });
                if (result.error) {
                    toast.error(result.error);
                    return;
                }
                setOpen(false);
                toast.success("Permiso revocado.");
            } catch {
                toast.error("No se pudo revocar el permiso. Vuelve a intentarlo.");
            } finally {
                inFlight.current = false;
            }
        });
    }

    return (
        <AlertDialog
            open={open}
            onOpenChange={(next) => {
                if (!inFlight.current) setOpen(next);
            }}
        >
            <AlertDialogTrigger asChild>
                <Button
                    variant="outline"
                    size="sm"
                    className="h-8 border-red-200 px-2.5 text-xs text-red-800 hover:bg-red-50"
                    aria-label={`Revocar acceso de ${email}`}
                >
                    Revocar
                </Button>
            </AlertDialogTrigger>
            <AlertDialogContent size="sm">
                <AlertDialogHeader>
                    <AlertDialogTitle>¿Revocar acceso?</AlertDialogTitle>
                    <AlertDialogDescription className="wrap-anywhere">
                        {email} ya no podrá escanear entradas para este evento.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel disabled={pending}>Cancelar</AlertDialogCancel>
                    <AlertDialogAction
                        disabled={pending}
                        className="bg-red-700 hover:bg-red-800"
                        onClick={(event) => {
                            event.preventDefault();
                            revoke();
                        }}
                    >
                        {pending && <Spinner aria-hidden="true" />}
                        {pending ? "Revocando…" : "Revocar acceso"}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}

export function CorrectAdmission({
    eventId,
    ticketId,
    action,
    onSuccess,
}: {
    eventId: number;
    ticketId: number;
    action: AdmissionAction;
    onSuccess?: () => void;
}) {
    const retry = useRetryIdentifier();
    const label = action === "ADMIT" ? "Registrar ingreso" : "Revertir ingreso";
    return (
        <Mutation
            label={label}
            feedback="toast"
            success="Cambio registrado."
            submit={async (data) => {
                const payload = { action, reason: String(data.get("reason") ?? "").trim() };
                const result = await updateAdmission(eventId, ticketId, {
                    ...payload,
                    requestId: retry.forPayload(payload),
                });
                if (!result.error) {
                    retry.clear();
                    onSuccess?.();
                }
                return result;
            }}
        >
            <label className="block max-w-lg space-y-1 text-sm">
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
            feedback="toast"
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
