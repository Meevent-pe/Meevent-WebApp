"use client";

import { Check, Download, Printer } from "lucide-react";
import Link from "next/link";
import { useRef, useState, useTransition, type FormEvent } from "react";
import { TurnstileChallenge } from "@/features/checkout/turnstile";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Textarea } from "@/shared/components/ui/textarea";
import { submitComplaint } from "./complaint.actions";
import type { ComplaintReceipt } from "./complaint-contract";

const selectClass = "border-input bg-background min-h-10 w-full rounded-md border px-3 py-2 text-sm";
const sectionClass = "min-w-0 border-b border-[#ede3e8] px-5 pb-5 sm:px-7 sm:pb-6";
const sectionTitle = "mb-3 pt-5 text-base font-semibold sm:pt-6 sm:text-lg";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
    return <label className="grid min-w-0 gap-1.5 text-sm font-medium">{label}{children}</label>;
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
        const file = copy.pdf
            ? new Blob([Uint8Array.from(atob(copy.pdf), character => character.charCodeAt(0))], { type: "application/pdf" })
            : new Blob([copy.copy], { type: "text/plain;charset=utf-8" });
        const url = URL.createObjectURL(file);
        const download = document.createElement("a");
        download.href = url;
        download.download = copy.number + (copy.pdf ? ".pdf" : ".txt");
        download.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    if (receipt) {
        return (
            <section data-clarity-mask="true" className="space-y-5 rounded-lg border border-[#ebdfe3] bg-white p-5 sm:p-7 print:border-0 print:p-0" aria-labelledby="hoja-registrada">
                <header className="flex items-start gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-700 print:hidden">
                        <Check className="size-5" aria-hidden />
                    </span>
                    <div className="min-w-0">
                        <h2 id="hoja-registrada" ref={successHeading} tabIndex={-1} className="text-xl font-semibold tracking-tight">
                            Tu hoja quedó registrada
                        </h2>
                        <p role="status" className="mt-1 text-sm leading-relaxed text-[#624954]">
                            Número de hoja <strong className="text-[#291820]">{receipt.number}</strong>.
                            {receipt.pdf
                                ? " Puedes descargar tu PDF ahora. También enviaremos una copia al correo que indicaste."
                                : " Enviaremos una copia al correo que indicaste."}
                        </p>
                    </div>
                </header>
                <pre className="max-h-80 overflow-auto rounded-md border border-[#ebdfe3] bg-[#fbf8f9] p-4 font-sans text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap print:max-h-none print:overflow-visible print:bg-white">
                    {receipt.copy}
                </pre>
                <div className="flex flex-wrap gap-2 print:hidden">
                    <Button className="bg-meevent-ink hover:bg-meevent-ink/90" onClick={() => downloadReceipt(receipt)}>
                        <Download className="size-4" aria-hidden /> {receipt.pdf ? "Descargar PDF" : "Descargar hoja (.txt)"}
                    </Button>
                    <Button variant="outline" className="bg-white" onClick={() => window.print()}>
                        <Printer className="size-4" aria-hidden /> Imprimir
                    </Button>
                </div>
            </section>
        );
    }

    return (
        <form onSubmit={submit} data-clarity-mask="true" className="overflow-hidden rounded-lg border border-[#ebdfe3] bg-white">
            <header className="border-b border-[#ede3e8] bg-[#fcf9fb] px-5 py-4 sm:px-7 sm:py-5">
                <h2 className="text-lg font-semibold tracking-tight">Hoja de reclamación</h2>
                <p className="mt-1 text-sm leading-relaxed text-[#624954]">Completa los campos para registrar tu hoja y recibir una copia por correo.</p>
            </header>
            <fieldset disabled={pending} className={sectionClass}>
                <legend className={sectionTitle}>Tus datos</legend>
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Nombres y apellidos"><Input name="fullName" autoComplete="name" maxLength={140} required /></Field>
                    <Field label="Documento de identidad"><Input name="document" maxLength={30} required /></Field>
                    <Field label="Domicilio"><Input name="address" autoComplete="street-address" maxLength={180} required /></Field>
                    <Field label="Teléfono"><Input name="phone" type="tel" autoComplete="tel" maxLength={30} required /></Field>
                    <Field label="Correo para recibir la constancia"><Input name="email" type="email" autoComplete="email" maxLength={254} required /></Field>
                </div>
                <label className="mt-4 flex min-h-10 items-center gap-2 text-sm">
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
            <fieldset disabled={pending} className={sectionClass}>
                <legend className={sectionTitle}>Producto o servicio</legend>
                <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Tipo"><select name="item" className={selectClass} defaultValue="SERVICE">
                        <option value="SERVICE">Servicio</option><option value="PRODUCT">Producto</option>
                    </select></Field>
                    <Field label="Monto en soles"><Input name="amount" inputMode="decimal" placeholder="0.00" maxLength={11} required /></Field>
                </div>
                <div className="mt-4">
                    <Field label="Descripción del producto o servicio"><Input name="product" maxLength={400} required /></Field>
                </div>
            </fieldset>
            <fieldset disabled={pending} className={sectionClass}>
                <legend className={sectionTitle}>Tu reclamo o queja</legend>
                <div className="space-y-4">
                    <Field label="Tipo de solicitud"><select name="kind" className={selectClass} defaultValue="CLAIM">
                        <option value="CLAIM">Reclamo sobre un producto o servicio</option>
                        <option value="COMPLAINT">Queja sobre la atención recibida</option>
                    </select></Field>
                    <Field label="¿Qué pasó?"><Textarea name="detail" rows={5} maxLength={4000} required /></Field>
                    <Field label="¿Qué solución solicitas?"><Textarea name="request" rows={3} maxLength={2000} required /></Field>
                </div>
            </fieldset>
            <div className="space-y-4 bg-[#fcf9fb] px-5 py-5 sm:px-7">
                {error && <p role="alert" className="rounded-md bg-rose-50 p-3 text-sm text-meevent-ink">{error}</p>}
                <TurnstileChallenge key={challenge} onToken={setCaptcha} action="complaint" />
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <Link href="/politica-de-privacidad" className="text-sm font-medium text-meevent-ink underline-offset-4 hover:underline">
                        Política de privacidad
                    </Link>
                    <Button type="submit" className="bg-meevent-ink hover:bg-meevent-ink/90" disabled={pending || !captcha}>
                        {pending ? "Registrando hoja…" : "Registrar hoja"}
                    </Button>
                </div>
            </div>
        </form>
    );
}
