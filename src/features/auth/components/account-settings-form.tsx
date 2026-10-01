"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { accountPasswordAction, linkGoogleAction } from "@/features/auth/actions/account.actions";
import { logoutAction } from "@/features/auth/actions/auth.actions";
import { GoogleAuthButton } from "@/features/auth/components/google-auth-button";
import type { ActionResult } from "@/shared/types/action-result.types";

export function AccountSettingsForm({
    enabledMethods,
}: {
    enabledMethods: ("PASSWORD" | "GOOGLE")[];
}) {
    const [credential, setCredential] = useState("");
    const [result, setResult] = useState<ActionResult>();
    const [pending, startTransition] = useTransition();
    const router = useRouter();
    const hasPassword = enabledMethods.includes("PASSWORD");
    const hasGoogle = enabledMethods.includes("GOOGLE");
    async function complete(action: Promise<ActionResult>, form?: HTMLFormElement) {
        try {
            const response = await action;
            setResult(response);
            if (response.success) {
                form?.reset();
                router.refresh();
            }
        } finally {
            setCredential("");
        }
    }
    return (
        <div className="space-y-6">
            <p>
                Métodos habilitados: {enabledMethods.join(", ")}. No se permite eliminar métodos en
                este MVP.
            </p>
            {(!hasPassword || !hasGoogle) && (
                <section className="space-y-3 rounded border p-4">
                    <p>
                        Confirma tu cuenta con Google para{" "}
                        {hasPassword ? "vincularla" : "establecer una contraseña"}. Usa el mismo
                        correo de tu cuenta. La prueba de identidad vence a los 5 minutos.
                    </p>
                    <GoogleAuthButton onCredential={setCredential} />
                    {credential && (
                        <p role="status">
                            Credencial recibida. Completa y envía el formulario ahora.
                        </p>
                    )}
                </section>
            )}
            <form
                className="space-y-3 rounded border p-4"
                onSubmit={(e) => {
                    e.preventDefault();
                    const element = e.currentTarget;
                    const form = new FormData(element);
                    startTransition(() =>
                        complete(
                            accountPasswordAction({
                                newPassword: form.get("newPassword"),
                                confirmPassword: form.get("confirmPassword"),
                                currentPassword: hasPassword
                                    ? String(form.get("currentPassword"))
                                    : undefined,
                                googleIdToken: !hasPassword ? credential : undefined,
                            }),
                            element
                        )
                    );
                }}
            >
                <h2 className="text-lg font-semibold">
                    {hasPassword ? "Cambiar contraseña" : "Habilitar contraseña"}
                </h2>
                {hasPassword && (
                    <label className="block">
                        Contraseña actual
                        <input
                            name="currentPassword"
                            type="password"
                            required
                            autoComplete="current-password"
                            className="mt-1 w-full rounded border p-2"
                        />
                    </label>
                )}
                <label className="block">
                    Nueva contraseña
                    <input
                        name="newPassword"
                        type="password"
                        required
                        autoComplete="new-password"
                        className="mt-1 w-full rounded border p-2"
                    />
                </label>
                <p className="text-xs">
                    Mínimo 8 caracteres, mayúscula, minúscula, número y símbolo @ # $ % ^ & + =.
                    Máximo 72 bytes UTF-8.
                </p>
                <label className="block">
                    Confirmar contraseña
                    <input
                        name="confirmPassword"
                        type="password"
                        required
                        autoComplete="new-password"
                        className="mt-1 w-full rounded border p-2"
                    />
                </label>
                <button
                    disabled={pending || (!hasPassword && !credential)}
                    className="rounded bg-neutral-900 px-4 py-2 text-white disabled:opacity-50"
                >
                    Guardar contraseña
                </button>
            </form>
            {hasPassword && !hasGoogle && (
                <form
                    className="space-y-3 rounded border p-4"
                    onSubmit={(e) => {
                        e.preventDefault();
                        const element = e.currentTarget;
                        const form = new FormData(element);
                        startTransition(() =>
                            complete(
                                linkGoogleAction({
                                    credential,
                                    currentPassword: form.get("currentPassword"),
                                }),
                                element
                            )
                        );
                    }}
                >
                    <h2 className="text-lg font-semibold">Vincular Google</h2>
                    <label className="block">
                        Contraseña actual
                        <input
                            name="currentPassword"
                            type="password"
                            autoComplete="current-password"
                            required
                            className="mt-1 w-full rounded border p-2"
                        />
                    </label>
                    <button
                        disabled={pending || !credential}
                        className="rounded bg-neutral-900 px-4 py-2 text-white disabled:opacity-50"
                    >
                        Habilitar acceso con Google
                    </button>
                </form>
            )}
            <div className="flex flex-wrap gap-4">
                {[false, true].map((all) => (
                    <button
                        key={String(all)}
                        disabled={pending}
                        className="underline"
                        onClick={() =>
                            startTransition(async () => {
                                const response = await logoutAction(all);
                                setResult(response);
                                if (response.success) {
                                    router.replace("/login");
                                    router.refresh();
                                }
                            })
                        }
                    >
                        {all ? "Cerrar todas las sesiones" : "Cerrar esta sesión"}
                    </button>
                ))}
            </div>
            {result && (
                <div role="status">
                    <p>{result.message}</p>
                    {Object.entries(result.fieldErrors ?? {}).map(([field, message]) => (
                        <p key={field}>{message}</p>
                    ))}
                </div>
            )}
        </div>
    );
}
