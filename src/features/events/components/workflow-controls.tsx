"use client";
import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/shared/components/ui/button";
import { FormAlert } from "@/shared/components/forms/form-alert";
import type { ActionResult } from "@/shared/types/action-result.types";

export function MutationForm({
    children,
    submit,
    action,
    disabled = false,
    confirm,
}: {
    children?: ReactNode;
    submit: string;
    action: (data: FormData) => Promise<ActionResult>;
    disabled?: boolean;
    confirm?: string;
}) {
    const router = useRouter();
    const [pending, start] = useTransition();
    const [result, setResult] = useState<ActionResult>();
    return (
        <form
            className="space-y-3"
            onSubmit={(e) => {
                e.preventDefault();
                if (confirm && !window.confirm(confirm)) return;
                const data = new FormData(e.currentTarget);
                start(async () => {
                    try {
                        const response = await action(data);
                        setResult(response);
                        if (response.success) {
                            if (response.redirectTo) router.push(response.redirectTo);
                            router.refresh();
                        }
                    } catch {
                        setResult({
                            success: false,
                            message:
                                "No se pudo completar la operación. Comprueba el estado antes de reintentar.",
                        });
                    }
                });
            }}
        >
            <fieldset disabled={pending || disabled} className="space-y-3">
                {children}
                <Button type="submit" disabled={pending || disabled}>
                    {pending ? "Procesando…" : submit}
                </Button>
            </fieldset>
            {result && (
                <FormAlert
                    type={result.success ? "success" : "error"}
                    message={result.message}
                    traceId={result.traceId}
                />
            )}
        </form>
    );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
    return (
        <label className="block space-y-1 text-sm">
            <span className="font-medium">{label}</span>
            {children}
        </label>
    );
}
