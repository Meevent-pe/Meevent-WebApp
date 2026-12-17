"use client";

import { Eye, EyeOff, Landmark, Pencil } from "lucide-react";
import { useId, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { savePayoutAccount } from "@/features/admissions/actions/admissions.actions";
import { Mutation } from "@/features/admissions/components/mutation";
import { revealOrganizerPayoutAccount } from "@/features/organizer/actions/organizer.actions";
import {
    payoutCciError,
    payoutCciLength,
    payoutCciPattern,
} from "@/features/organizer/lib/payout-cci";
import { FormField } from "@/shared/components/forms/form-field";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from "@/shared/components/ui/sheet";
import { Spinner } from "@/shared/components/ui/spinner";

export function PayoutAccountSheet({
    summary,
    initiallyOpen,
}: {
    summary: { configured: boolean; lastFour: string | null } | null;
    initiallyOpen: boolean;
}) {
    const [editing, setEditing] = useState(false);
    const [cci, setCci] = useState("");
    const [account, setAccount] = useState<string | null>(null);
    const [pending, start] = useTransition();
    const accountId = useId();
    const request = useRef(0);

    function hide() {
        request.current += 1;
        setAccount(null);
    }

    function closeEditor() {
        setEditing(false);
        setCci("");
    }

    function show() {
        const id = ++request.current;
        start(async () => {
            const value = await revealOrganizerPayoutAccount().catch(() => null);
            if (request.current !== id) return;
            if (value) setAccount(value);
            else toast.error("No pudimos consultar la cuenta guardada.");
        });
    }

    return (
        <Sheet
            defaultOpen={initiallyOpen}
            onOpenChange={(open) => {
                if (open) return;
                hide();
                closeEditor();
                if (initiallyOpen) {
                    const url = new URL(window.location.href);
                    url.searchParams.delete("cuenta");
                    window.history.replaceState(null, "", url);
                }
            }}
        >
            <SheetTrigger asChild>
                <Button variant="outline">
                    <Landmark className="size-4" aria-hidden="true" /> Cuenta bancaria
                </Button>
            </SheetTrigger>
            <SheetContent className="w-full gap-0 sm:max-w-lg">
                <SheetHeader className="border-b border-neutral-200 p-5 pr-12 sm:px-6">
                    <span className="text-meevent-ink mb-1 grid size-10 place-items-center rounded-lg bg-rose-50">
                        <Landmark className="size-5" aria-hidden="true" />
                    </span>
                    <SheetTitle className="text-xl tracking-tight">Cuenta bancaria</SheetTitle>
                    <SheetDescription>
                        Esta cuenta se usa para los abonos web de tus eventos.
                    </SheetDescription>
                </SheetHeader>
                <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5 sm:px-6">
                    <section className="space-y-3 rounded-lg border border-neutral-200 bg-neutral-50 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="text-sm font-semibold">Cuenta de abono</h3>
                            {summary && (
                                <Badge
                                    variant="outline"
                                    className={
                                        summary.configured
                                            ? "border-emerald-100 bg-emerald-50 text-emerald-800"
                                            : "bg-white text-neutral-700"
                                    }
                                >
                                    {summary.configured ? "Configurada" : "Pendiente"}
                                </Badge>
                            )}
                        </div>
                        <p className="text-sm font-medium wrap-anywhere text-neutral-800 tabular-nums">
                            {account ||
                                (summary?.configured
                                    ? summary.lastFour
                                        ? `Terminación •••• ${summary.lastFour}`
                                        : "Cuenta guardada"
                                    : summary
                                      ? "Aún no has registrado una cuenta."
                                      : "No pudimos consultar la cuenta guardada.")}
                        </p>
                        {!editing && summary?.configured && (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={account ? hide : show}
                                disabled={pending}
                            >
                                {pending ? (
                                    <Spinner aria-hidden="true" />
                                ) : account ? (
                                    <EyeOff className="size-4" aria-hidden="true" />
                                ) : (
                                    <Eye className="size-4" aria-hidden="true" />
                                )}
                                {pending ? "Consultando…" : account ? "Ocultar" : "Mostrar cuenta"}
                            </Button>
                        )}
                    </section>

                    {editing ? (
                        <section className="space-y-4 rounded-lg border border-rose-100 p-4">
                            <div className="flex items-center justify-between gap-2">
                                <h3 className="text-sm font-semibold">
                                    {summary?.configured ? "Cambiar cuenta" : "Registrar cuenta"}
                                </h3>
                                <Button variant="ghost" size="sm" onClick={closeEditor}>
                                    Volver
                                </Button>
                            </div>
                            <Mutation
                                label="Guardar cuenta de abono"
                                feedback="toast"
                                intent="primary"
                                submitDisabled={cci.length !== payoutCciLength}
                                success="Datos de abono guardados."
                                submitClassName="rounded-md"
                                submit={async (data) => {
                                    const result = await savePayoutAccount(
                                        String(data.get("payoutAccount") ?? "")
                                    );
                                    if (!result.error) closeEditor();
                                    return result;
                                }}
                            >
                                <FormField
                                    id={accountId}
                                    label="Código de Cuenta Interbancario (CCI)"
                                    hint={`${cci.length} de ${payoutCciLength} dígitos. Puedes copiar el CCI desde la app de tu banco.`}
                                >
                                    <Input
                                        id={accountId}
                                        name="payoutAccount"
                                        aria-describedby={`${accountId}-hint`}
                                        autoComplete="off"
                                        type="text"
                                        inputMode="numeric"
                                        maxLength={payoutCciLength}
                                        pattern={payoutCciPattern}
                                        value={cci}
                                        onChange={(event) =>
                                            setCci(event.currentTarget.value.replace(/\D/g, ""))
                                        }
                                        onPaste={(event) => {
                                            event.preventDefault();
                                            const input = event.currentTarget;
                                            const pasted = event.clipboardData
                                                .getData("text")
                                                .replace(/[\s-]/g, "");
                                            const start = input.selectionStart ?? cci.length;
                                            const end = input.selectionEnd ?? start;
                                            if (
                                                /[^0-9]/.test(pasted) ||
                                                cci.length - (end - start) + pasted.length >
                                                    payoutCciLength
                                            ) {
                                                toast.error(payoutCciError);
                                                return;
                                            }
                                            if (!pasted) return;
                                            input.setRangeText(pasted, start, end, "end");
                                            setCci(input.value);
                                        }}
                                        required
                                    />
                                </FormField>
                            </Mutation>
                        </section>
                    ) : (
                        <Button
                            onClick={() => {
                                hide();
                                setEditing(true);
                            }}
                        >
                            <Pencil className="size-4" aria-hidden="true" />
                            {summary?.configured
                                ? "Cambiar cuenta"
                                : summary
                                  ? "Registrar cuenta"
                                  : "Ingresar datos de abono"}
                        </Button>
                    )}
                </div>
            </SheetContent>
        </Sheet>
    );
}
