"use client";

import { useRef, useState, useTransition, type FormEvent } from "react";
import { TurnstileChallenge } from "@/features/checkout/turnstile";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Textarea } from "@/shared/components/ui/textarea";
import { submitComplaint } from "./complaint.actions";
import type { ComplaintReceipt } from "./complaint-contract";

const selectClass = "border-input bg-background min-h-10 w-full rounded-md border px-3 py-2 text-sm";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
    return <label className="grid gap-1.5 text-sm font-medium">{label}{children}</label>;
}

export function ComplaintForm() {
    const id = useRef<string>(null);
    const [minor, setMinor] = useState(false);
    const [captcha, setCaptcha] = useState("");
    const [challenge, setChallenge] = useState(0);
    const [error, setError] = useState("");
    const [receipt, setReceipt] = useState<ComplaintReceipt>();
    const [pending, startTransition] = useTransition();
    const successHeading = useRef<HTMLHeadingElement>(null);

    function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (pending || !captcha) return;
        const data = Object.fromEntries(new FormData(event.currentTarget));
        id.current ??= crypto.randomUUID();
        setError("");
        const fields = { ...data, submissionId: id.current, minor, captchaToken: captcha };
        startTransition(async () => {
            try {
                const result = await submitComplaint(fields);
                if (result.success) {
                    setReceipt(result.receipt);
                    requestAnimationFrame(() => successHeading.current?.focus());
                    return;
                }
                setError(result.message);
            } catch {
                setError("No pudimos confirmar el registro. Vuelve a intentarlo con la misma hoja.");
            }
            setCaptcha("");
            setChallenge((current) => current + 1);
        });
    }

    function downloadReceipt(copy: ComplaintReceipt) {
        const url = URL.createObjectURL(new Blob([copy.copy], { type: "text/plain;charset=utf-8" }));
        const download = document.createElement("a");
        download.href = url;
        download.download = copy.number + ".txt";
        download.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    if (receipt) {
        return (
            <section className="space-y-4 rounded-xl border bg-white p-5 sm:p-7" aria-labelledby="hoja-registrada">
                <h2 id="hoja-registrada" ref={successHeading} tabIndex={-1} className="text-xl font-semibold">
                    Tu hoja quedó registrada
                </h2>
                <p role="status" className="text-sm text-neutral-700">
                    Tu número de constancia es <strong>{receipt.number}</strong>. Enviaremos una copia al correo que indicaste.
                </p>
                <pre className="max-h-80 overflow-auto rounded-md bg-neutral-50 p-4 font-sans text-sm wrap-anywhere whitespace-pre-wrap print:max-h-none print:overflow-visible">
                    {receipt.copy}
                </pre>
                <div className="flex flex-wrap gap-2 print:hidden">
                    <Button onClick={() => downloadReceipt(receipt)}>Descargar constancia</Button>
                    <Button variant="outline" onClick={() => window.print()}>Imprimir</Button>
                </div>
            </section>
        );
    }

    return (
        <form onSubmit={submit} data-clarity-mask="true" className="space-y-6 rounded-xl border bg-white p-5 sm:p-7">
            <fieldset disabled={pending} className="space-y-4">
                <legend className="mb-3 text-lg font-semibold">1. Tus datos</legend>
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Nombres y apellidos"><Input name="fullName" autoComplete="name" maxLength={140} required /></Field>
                    <Field label="Documento de identidad"><Input name="document" maxLength={30} required /></Field>
                    <Field label="Domicilio"><Input name="address" autoComplete="street-address" maxLength={180} required /></Field>
                    <Field label="Teléfono"><Input name="phone" type="tel" autoComplete="tel" maxLength={30} required /></Field>
                    <Field label="Correo para recibir la constancia"><Input name="email" type="email" autoComplete="email" maxLength={254} required /></Field>
                </div>
                <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={minor} onChange={(event) => setMinor(event.target.checked)} />
                    La persona consumidora es menor de edad
                </label>
                {minor && (
                    <div className="grid gap-4 rounded-md bg-neutral-50 p-4 sm:grid-cols-2">
                        <Field label="Nombre del representante"><Input name="representativeName" maxLength={140} required /></Field>
                        <Field label="Domicilio del representante"><Input name="representativeAddress" maxLength={180} required /></Field>
                        <Field label="Teléfono del representante"><Input name="representativePhone" type="tel" maxLength={30} required /></Field>
                        <Field label="Correo del representante"><Input name="representativeEmail" type="email" maxLength={254} required /></Field>
                    </div>
                )}
            </fieldset>
            <fieldset disabled={pending} className="space-y-4">
                <legend className="mb-3 text-lg font-semibold">2. Producto o servicio</legend>
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Tipo"><select name="item" className={selectClass} defaultValue="SERVICE">
                        <option value="SERVICE">Servicio</option><option value="PRODUCT">Producto</option>
                    </select></Field>
                    <Field label="Monto en soles"><Input name="amount" inputMode="decimal" placeholder="0.00" maxLength={11} required /></Field>
                </div>
                <Field label="Descripción del producto o servicio"><Input name="product" maxLength={400} required /></Field>
            </fieldset>
            <fieldset disabled={pending} className="space-y-4">
                <legend className="mb-3 text-lg font-semibold">3. Tu reclamo o queja</legend>
                <Field label="Tipo de solicitud"><select name="kind" className={selectClass} defaultValue="CLAIM">
                    <option value="CLAIM">Reclamo sobre un producto o servicio</option>
                    <option value="COMPLAINT">Queja sobre la atención recibida</option>
                </select></Field>
                <Field label="¿Qué pasó?"><Textarea name="detail" rows={5} maxLength={4000} required /></Field>
                <Field label="¿Qué solución solicitas?"><Textarea name="request" rows={3} maxLength={2000} required /></Field>
            </fieldset>
            {error && <p role="alert" className="rounded-md bg-rose-50 p-3 text-sm text-meevent-ink">{error}</p>}
            <TurnstileChallenge key={challenge} onToken={setCaptcha} action="complaint" />
            <Button type="submit" disabled={pending || !captcha}>
                {pending ? "Registrando hoja…" : "Registrar hoja"}
            </Button>
        </form>
    );
}
