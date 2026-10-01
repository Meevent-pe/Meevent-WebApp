"use client";
import { useState, useTransition } from "react";
import { resendVerificationAction } from "@/features/auth/actions/auth.actions";
import type { ActionResult } from "@/shared/types/action-result.types";

export function ResendVerificationForm() {
    const [pending, startTransition] = useTransition();
    const [result, setResult] = useState<ActionResult>();
    return (
        <form
            className="space-y-4"
            onSubmit={(e) => {
                e.preventDefault();
                const form = new FormData(e.currentTarget);
                startTransition(async () =>
                    setResult(await resendVerificationAction({ email: form.get("email") }))
                );
            }}
        >
            <label className="block">
                Correo
                <input
                    className="mt-1 w-full rounded border p-2"
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                />
            </label>
            <button
                disabled={pending}
                className="w-full rounded bg-neutral-900 p-3 text-white disabled:opacity-50"
            >
                Solicitar correo de verificación
            </button>
            {result && <p role="status">{result.message}</p>}
        </form>
    );
}
