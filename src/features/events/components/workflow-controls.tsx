"use client";
import { useRef, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/shared/components/ui/button";
import { Spinner } from "@/shared/components/ui/spinner";
import { ActionConfirmation } from "@/shared/components/forms/action-confirmation";
import { toast } from "sonner";
import type { ActionResult } from "@/shared/types/action-result.types";
import { cn } from "@/shared/lib/utils";

export function MutationForm({
    children,
    submit,
    action,
    disabled = false,
    submitDisabled = false,
    confirm,
    destructiveConfirmation = false,
    variant = "default",
    submitClassName,
    fieldsetClassName,
}: {
    children?: ReactNode;
    submit: string;
    action: (data: FormData) => Promise<ActionResult>;
    disabled?: boolean;
    submitDisabled?: boolean;
    confirm?: string;
    destructiveConfirmation?: boolean;
    variant?: "default" | "outline";
    submitClassName?: string;
    fieldsetClassName?: string;
}) {
    const router = useRouter();
    const [pending, start] = useTransition();
    const inFlight = useRef(false);
    const [confirmation, setConfirmation] = useState<FormData | null>(null);

    function execute(data: FormData) {
        if (disabled || submitDisabled || pending || inFlight.current) return;
        inFlight.current = true;
        start(async () => {
            try {
                const response = await action(data);
                if (response.success) {
                    toast.success(response.message);
                    if (response.redirectTo) router.push(response.redirectTo);
                    router.refresh();
                } else {
                    toast.error(response.message, {
                        description:
                            response.traceId && `Código de seguimiento: ${response.traceId}`,
                    });
                }
            } catch {
                toast.error(
                    "No se pudo completar la operación. Comprueba el estado antes de reintentar."
                );
            } finally {
                inFlight.current = false;
            }
        });
    }

    return (
        <form
            className="space-y-3"
            aria-busy={pending}
            onSubmit={(e) => {
                e.preventDefault();
                if (disabled || submitDisabled || pending || inFlight.current || confirmation)
                    return;
                const data = new FormData(e.currentTarget);
                if (confirm) setConfirmation(data);
                else execute(data);
            }}
        >
            <fieldset
                disabled={pending || disabled}
                className={cn("min-w-0 space-y-3", fieldsetClassName)}
            >
                {children}
                <Button
                    type="submit"
                    variant={variant}
                    className={submitClassName}
                    disabled={pending || disabled || submitDisabled}
                >
                    {pending && <Spinner aria-hidden="true" />}
                    {pending ? "Procesando…" : submit}
                </Button>
            </fieldset>
            {confirm && (
                <ActionConfirmation
                    label={submit}
                    description={confirm}
                    destructive={destructiveConfirmation}
                    open={Boolean(confirmation)}
                    onCancel={() => setConfirmation(null)}
                    onConfirm={() => {
                        if (confirmation) execute(confirmation);
                        setConfirmation(null);
                    }}
                />
            )}
        </form>
    );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
    return (
        <label className="block space-y-1 text-sm">
            <span className="block font-medium">{label}</span>
            {children}
        </label>
    );
}
