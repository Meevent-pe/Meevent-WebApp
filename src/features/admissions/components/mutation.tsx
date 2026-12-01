"use client";

import type { ReactNode } from "react";
import { startTransition, useActionState, useRef } from "react";
import { Button } from "@/shared/components/ui/button";
import { FormAlert } from "@/shared/components/forms/form-alert";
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
}: {
    children?: ReactNode;
    label: string;
    success: string;
    submit: (data: FormData) => Promise<Result>;
    confirm?: string;
    intent?: "primary" | "secondary" | "danger";
    cooldownOnSuccess?: number;
    submitDisabled?: boolean;
}) {
    const form = useRef<HTMLFormElement>(null);
    const inFlight = useRef(false);
    const { isCoolingDown, secondsRemaining, startCooldown } = useAuthEmailCooldown();
    const [state, action, pending] = useActionState(async (_: Result | null, data: FormData) => {
        try {
            const result = await submit(data);
            if (!result.error) form.current?.reset();
            const wait =
                result.retryAfterSeconds ?? (!result.error ? cooldownOnSuccess : undefined);
            if (wait) startCooldown(wait);
            return result;
        } catch {
            return { error: "No pudimos confirmar la operación. Reintenta con los mismos datos." };
        } finally {
            inFlight.current = false;
        }
    }, null);
    return (
        <form
            ref={form}
            className="space-y-3"
            method="post"
            onSubmit={(event) => {
                event.preventDefault();
                if (
                    inFlight.current ||
                    pending ||
                    submitDisabled ||
                    isCoolingDown ||
                    (confirm && !window.confirm(confirm))
                )
                    return;
                const data = new FormData(event.currentTarget);
                inFlight.current = true;
                startTransition(() => action(data));
            }}
        >
            <fieldset disabled={pending} className="space-y-3">
                {children}
                <Button
                    type="submit"
                    disabled={submitDisabled || isCoolingDown}
                    variant={intent === "primary" ? "default" : "outline"}
                    className={
                        intent === "primary"
                            ? "bg-meevent-ink hover:bg-meevent-ink/90 rounded-xl"
                            : intent === "danger"
                              ? "rounded-xl border-red-200 bg-white text-red-800 hover:bg-red-50"
                              : "rounded-xl"
                    }
                >
                    {pending
                        ? "Enviando…"
                        : isCoolingDown
                          ? `Reintenta en ${formatAuthEmailCooldown(secondsRemaining)}`
                          : label}
                </Button>
            </fieldset>
            <Feedback error={state?.error} success={state && !state.error ? success : undefined} />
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
