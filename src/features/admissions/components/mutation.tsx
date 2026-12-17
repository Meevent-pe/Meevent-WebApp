"use client";

import type { ReactNode } from "react";
import { startTransition, useActionState, useRef, useState } from "react";
import { Button } from "@/shared/components/ui/button";
import { Spinner } from "@/shared/components/ui/spinner";
import { FormAlert } from "@/shared/components/forms/form-alert";
import { cn } from "@/shared/lib/utils";
import { toast } from "sonner";
import { ActionConfirmation } from "@/shared/components/forms/action-confirmation";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/components/ui/tooltip";
import {
    formatAuthEmailCooldown,
    useAuthEmailCooldown,
} from "@/features/auth/hooks/use-auth-email-cooldown";

type Result = { error?: string; retryAfterSeconds?: number };
export function Feedback({ error, success }: { error?: string; success?: string }) {
    return error ? (
        <FormAlert type="error" message={error} />
    ) : success ? (
        <FormAlert type="success" message={success} />
    ) : null;
}

export function Mutation({
    children,
    label,
    success,
    submit,
    confirm,
    intent = "secondary",
    cooldownOnSuccess,
    submitDisabled = false,
    submitClassName,
    submitIcon,
    submitAriaLabel,
    fieldsetClassName,
    feedback = "inline",
}: {
    children?: ReactNode;
    label: string;
    success: string;
    submit: (data: FormData) => Promise<Result>;
    confirm?: string;
    intent?: "primary" | "secondary" | "danger";
    cooldownOnSuccess?: number;
    submitDisabled?: boolean;
    submitClassName?: string;
    submitIcon?: ReactNode;
    submitAriaLabel?: string;
    fieldsetClassName?: string;
    feedback?: "inline" | "toast";
}) {
    const form = useRef<HTMLFormElement>(null);
    const inFlight = useRef(false);
    const [confirmation, setConfirmation] = useState<FormData | null>(null);
    const { isCoolingDown, secondsRemaining, startCooldown } = useAuthEmailCooldown();
    const [state, action, pending] = useActionState(async (_: Result | null, data: FormData) => {
        try {
            const result = await submit(data);
            if (feedback === "toast") {
                if (result.error) toast.error(result.error);
                else toast.success(success);
            }
            if (!result.error) form.current?.reset();
            const wait =
                result.retryAfterSeconds ?? (!result.error ? cooldownOnSuccess : undefined);
            if (wait) startCooldown(wait);
            return result;
        } catch {
            const error = "No pudimos confirmar la operación. Reintenta con los mismos datos.";
            if (feedback === "toast") toast.error(error);
            return { error };
        } finally {
            inFlight.current = false;
        }
    }, null);

    function execute(data: FormData) {
        if (inFlight.current || pending || submitDisabled || isCoolingDown) return;
        inFlight.current = true;
        startTransition(() => action(data));
    }

    const submitText = pending
        ? "Enviando…"
        : isCoolingDown
          ? `Reintenta en ${formatAuthEmailCooldown(secondsRemaining)}`
          : label;
    const submitButton = (
        <Button
            type="submit"
            aria-label={submitAriaLabel}
            disabled={submitDisabled || (!submitIcon && isCoolingDown)}
            aria-disabled={submitIcon && isCoolingDown ? true : undefined}
            variant={submitIcon ? "ghost" : intent === "primary" ? "default" : "outline"}
            className={cn(
                submitIcon
                    ? cn(
                          "size-9 p-0 aria-disabled:opacity-50",
                          intent === "danger" && "text-red-700 hover:bg-red-50 hover:text-red-800"
                      )
                    : intent === "primary"
                      ? "bg-meevent-ink hover:bg-meevent-ink/90 rounded-xl"
                      : intent === "danger"
                        ? "rounded-xl border-red-200 bg-white text-red-800 hover:bg-red-50"
                        : "rounded-xl",
                submitClassName
            )}
        >
            {submitIcon ? (
                pending ? (
                    <Spinner aria-hidden="true" />
                ) : (
                    submitIcon
                )
            ) : (
                <>
                    {pending && <Spinner aria-hidden="true" />}
                    {submitText}
                </>
            )}
        </Button>
    );

    return (
        <form
            ref={form}
            className="space-y-3"
            method="post"
            aria-busy={pending}
            onSubmit={(event) => {
                event.preventDefault();
                if (inFlight.current || pending || submitDisabled || isCoolingDown || confirmation)
                    return;
                const data = new FormData(event.currentTarget);
                if (confirm) setConfirmation(data);
                else execute(data);
            }}
        >
            <fieldset disabled={pending} className={cn("space-y-3", fieldsetClassName)}>
                {children}
                {submitIcon ? (
                    <Tooltip>
                        <TooltipTrigger asChild>{submitButton}</TooltipTrigger>
                        <TooltipContent sideOffset={5}>{submitText}</TooltipContent>
                    </Tooltip>
                ) : (
                    submitButton
                )}
            </fieldset>
            {feedback === "inline" && (
                <Feedback
                    error={state?.error}
                    success={state && !state.error ? success : undefined}
                />
            )}
            {confirm && (
                <ActionConfirmation
                    label={label}
                    description={confirm}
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

export function useRetryIdentifier() {
    const last = useRef<{ fingerprint: string; id: string } | null>(null);
    return {
        forPayload(payload: object) {
            const fingerprint = JSON.stringify(payload);
            if (last.current?.fingerprint !== fingerprint)
                last.current = { fingerprint, id: crypto.randomUUID() };
            return last.current.id;
        },
        clear() {
            last.current = null;
        },
    };
}
