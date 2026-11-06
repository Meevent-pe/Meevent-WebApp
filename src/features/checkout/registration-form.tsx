"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { z } from "zod";
import type { publicEventSchema } from "@/features/events/schemas/public-event.schemas";
import type { FormField } from "@/features/events/schemas/workflow.schemas";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { registerForEvent } from "./actions";
import { TurnstileChallenge } from "./turnstile";

export function RegistrationForm({
    event,
    questions,
}: {
    event: z.infer<typeof publicEventSchema>;
    questions: FormField[];
}) {
    const router = useRouter();
    const [token, setToken] = useState("");
    const [challenge, setChallenge] = useState(0);
    const [message, setMessage] = useState("");
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    const [traceId, setTraceId] = useState<string>();
    const [review, setReview] = useState<{
        name: string;
        email: string;
        dni: string;
        phone: string;
    } | null>(null);
    const formRef = useRef<HTMLFormElement>(null);
    const inFlight = useRef(false);
    const [submitted, setSubmitted] = useState(false);
    const [pending, start] = useTransition();
    const [quantities, setQuantities] = useState<Record<number, number>>({});
    const total = event.ticketTypes.reduce(
        (sum, t) => sum + t.priceCents * (quantities[t.id] ?? 0),
        0
    );
    const count = Object.values(quantities).reduce((sum, n) => sum + n, 0);
    return (
        <form
            ref={formRef}
            className="space-y-5"
            onSubmit={(e) => {
                e.preventDefault();
                if (inFlight.current || submitted) return;
                const data = new FormData(e.currentTarget);
                if (!review) {
                    setMessage("");
                    setFieldErrors({});
                    setTraceId(undefined);
                    setReview({
                        name: String(data.get("buyerFullName") ?? ""),
                        email: String(data.get("buyerEmail") ?? ""),
                        dni: String(data.get("buyerDni") ?? ""),
                        phone: String(data.get("buyerPhone") ?? ""),
                    });
                    return;
                }
                const answers: Record<string, unknown> = {};
                for (const q of questions) {
                    const value = data.get(q.key);
                    if (q.type === "checkbox") answers[q.key] = value === "on";
                    else if (q.type === "multiselect") {
                        const values = data.getAll(q.key);
                        if (values.length) answers[q.key] = values;
                    } else if (value !== null && String(value) !== "")
                        answers[q.key] = q.type === "number" ? Number(value) : String(value);
                }
                setMessage("");
                inFlight.current = true;
                start(async () => {
                    try {
                        const result = await registerForEvent(event.slug, {
                            captchaToken: token,
                            buyerFullName: data.get("buyerFullName"),
                            buyerEmail: data.get("buyerEmail"),
                            buyerDni: data.get("buyerDni"),
                            buyerPhone: data.get("buyerPhone"),
                            items: event.ticketTypes
                                .filter((t) => (quantities[t.id] ?? 0) > 0)
                                .map((t) => ({ ticketTypeId: t.id, quantity: quantities[t.id] })),
                            formResponseJson: JSON.stringify(answers),
                        });
                        if (result.success) {
                            setSubmitted(true);
                            router.push(`/checkout/${result.orderNumber}`);
                        } else {
                            setMessage(result.message);
                            setFieldErrors(result.fieldErrors);
                            setTraceId(
                                "traceId" in result && typeof result.traceId === "string"
                                    ? result.traceId
                                    : undefined
                            );
                            setReview(null);
                            const field = Object.keys(result.fieldErrors)[0];
                            if (field)
                                requestAnimationFrame(() => {
                                    const element = formRef.current?.elements.namedItem(field);
                                    if (element instanceof HTMLElement) element.focus();
                                });
                        }
                    } catch {
                        setMessage(
                            "La respuesta se interrumpió. Si ya creaste una reserva, comprueba su estado antes de repetir."
                        );
                    } finally {
                        inFlight.current = false;
                        setToken("");
                        setChallenge((n) => n + 1);
                    }
                });
            }}
        >
            <fieldset
                hidden={review !== null}
                disabled={pending || submitted}
                className="space-y-4"
            >
                <h2 className="text-lg font-semibold">Selecciona entradas</h2>
                {event.ticketTypes.map((t) => (
                    <label key={t.id} className="block rounded-lg border p-3 text-sm">
                        {t.name} ·{" "}
                        {t.priceCents === 0 ? "Gratis" : `S/ ${(t.priceCents / 100).toFixed(2)}`}
                        <Input
                            aria-label={`Cantidad ${t.name}`}
                            type="number"
                            min={0}
                            max={Math.min(
                                t.maxPerOrder ?? 10,
                                Math.max(0, (t.quantityTotal ?? 10) - (t.quantitySold ?? 0))
                            )}
                            step={1}
                            disabled={t.salesStatus !== "ON_SALE"}
                            value={quantities[t.id] ?? 0}
                            onChange={(e) =>
                                setQuantities((v) => ({ ...v, [t.id]: Number(e.target.value) }))
                            }
                        />
                        {t.salesStatus !== "ON_SALE" && (
                            <span>No disponible para reservar ahora.</span>
                        )}
                    </label>
                ))}
                <p className="font-medium">
                    {count} entrada(s) · Total estimado: S/ {(total / 100).toFixed(2)}
                </p>
                <p className="text-sm">
                    La API confirma el precio y el cupo al reservar. Máximo diez entradas acumuladas
                    por DNI y evento.
                </p>
                <label className="block text-sm">
                    Nombre completo
                    <Input
                        name="buyerFullName"
                        autoComplete="name"
                        required
                        maxLength={150}
                        aria-invalid={!!fieldErrors.buyerFullName}
                        aria-describedby={
                            fieldErrors.buyerFullName ? "buyerFullName-error" : undefined
                        }
                    />
                    {fieldErrors.buyerFullName && (
                        <span id="buyerFullName-error" className="text-red-700">
                            {fieldErrors.buyerFullName}
                        </span>
                    )}
                </label>
                <label className="block text-sm">
                    Correo para recibir tus entradas
                    <Input
                        name="buyerEmail"
                        type="email"
                        autoComplete="email"
                        required
                        maxLength={150}
                        aria-invalid={!!fieldErrors.buyerEmail}
                        aria-describedby={fieldErrors.buyerEmail ? "buyerEmail-error" : undefined}
                    />
                    {fieldErrors.buyerEmail && (
                        <span id="buyerEmail-error" className="text-red-700">
                            {fieldErrors.buyerEmail}
                        </span>
                    )}
                </label>
                <label className="block text-sm">
                    DNI
                    <Input
                        name="buyerDni"
                        inputMode="numeric"
                        pattern="[0-9]{8}"
                        required
                        minLength={8}
                        maxLength={8}
                        aria-invalid={!!fieldErrors.buyerDni}
                        aria-describedby={fieldErrors.buyerDni ? "buyerDni-error" : undefined}
                    />
                    {fieldErrors.buyerDni && (
                        <span id="buyerDni-error" className="text-red-700">
                            {fieldErrors.buyerDni}
                        </span>
                    )}
                </label>
                <label className="block text-sm">
                    Teléfono (opcional)
                    <Input
                        name="buyerPhone"
                        type="tel"
                        autoComplete="tel"
                        maxLength={20}
                        aria-invalid={!!fieldErrors.buyerPhone}
                    />
                    {fieldErrors.buyerPhone && (
                        <span className="text-red-700">{fieldErrors.buyerPhone}</span>
                    )}
                </label>
                {event.formNotice && <p className="text-sm">{event.formNotice}</p>}
                {questions.map((q) => (
                    <fieldset key={q.key} className="space-y-2 rounded-lg border p-3 text-sm">
                        <legend>
                            {q.label}
                            {q.required ? " *" : " (opcional)"}
                        </legend>
                        {q.type === "checkbox" ? (
                            <label>
                                <input name={q.key} type="checkbox" required={q.required} />{" "}
                                Confirmo
                            </label>
                        ) : q.type === "select" ? (
                            <select
                                aria-label={q.label}
                                name={q.key}
                                required={q.required}
                                className="w-full rounded border p-2"
                            >
                                <option value="">Selecciona</option>
                                {q.options?.map((o) => (
                                    <option key={o}>{o}</option>
                                ))}
                            </select>
                        ) : q.type === "multiselect" ? (
                            <select
                                aria-label={q.label}
                                name={q.key}
                                multiple
                                required={q.required}
                                className="w-full rounded border p-2"
                            >
                                {q.options?.map((o) => (
                                    <option key={o}>{o}</option>
                                ))}
                            </select>
                        ) : (
                            <Input
                                aria-label={q.label}
                                name={q.key}
                                type={q.type === "number" ? "number" : "text"}
                                step={q.type === "number" ? "0.000001" : undefined}
                                required={q.required}
                                maxLength={500}
                                min={q.minValue ?? undefined}
                                max={q.maxValue ?? undefined}
                            />
                        )}
                    </fieldset>
                ))}
            </fieldset>
            {review && (
                <section
                    aria-label="Revisión de la reserva"
                    className="space-y-4 rounded-xl border p-5"
                >
                    <h2 className="text-lg font-semibold">Revisa tu reserva</h2>
                    <p className="text-sm text-neutral-600">
                        Los cupos se reservarán al confirmar este paso.
                    </p>
                    <ul className="space-y-2 text-sm">
                        {event.ticketTypes
                            .filter((t) => (quantities[t.id] ?? 0) > 0)
                            .map((t) => (
                                <li key={t.id}>
                                    {quantities[t.id]} × {t.name} · S/{" "}
                                    {(((quantities[t.id] ?? 0) * t.priceCents) / 100).toFixed(2)}
                                </li>
                            ))}
                    </ul>
                    <p className="font-semibold">Total estimado: S/ {(total / 100).toFixed(2)}</p>
                    <dl className="space-y-2 text-sm">
                        <div>
                            <dt className="text-neutral-600">Nombre</dt>
                            <dd>{review.name}</dd>
                        </div>
                        <div>
                            <dt className="text-neutral-600">Correo de entrega</dt>
                            <dd className="break-all">{review.email}</dd>
                        </div>
                        <div>
                            <dt className="text-neutral-600">DNI</dt>
                            <dd>{review.dni}</dd>
                        </div>
                        {review.phone && (
                            <div>
                                <dt className="text-neutral-600">Teléfono</dt>
                                <dd>{review.phone}</dd>
                            </div>
                        )}
                    </dl>
                    <p className="text-sm">
                        {total === 0
                            ? "Recibirás un correo para confirmar tu inscripción gratuita."
                            : "Después de reservar continuarás al formulario seguro de Izipay."}
                    </p>
                    <Button
                        type="button"
                        variant="outline"
                        disabled={pending || submitted}
                        onClick={() => {
                            setReview(null);
                            setToken("");
                        }}
                    >
                        Corregir datos o entradas
                    </Button>
                    <TurnstileChallenge key={challenge} onToken={setToken} />
                </section>
            )}
            <Button
                type="submit"
                disabled={
                    pending || submitted || (review !== null && !token) || count < 1 || count > 10
                }
            >
                {pending
                    ? "Reservando…"
                    : !review
                      ? "Revisar reserva"
                      : total === 0
                        ? "Reservar inscripción gratuita"
                        : "Reservar y continuar al pago"}
            </Button>
            {message && (
                <p role="alert" className="rounded border border-red-200 p-3 text-sm">
                    {message}
                    {traceId && (
                        <span className="mt-2 block text-xs">Referencia de soporte: {traceId}</span>
                    )}
                </p>
            )}
            {Object.entries(fieldErrors)
                .filter(
                    ([field]) =>
                        !["buyerFullName", "buyerEmail", "buyerDni", "buyerPhone"].includes(field)
                )
                .map(([field, error]) => (
                    <p key={field} role="alert" className="text-sm text-red-700">
                        {error}
                    </p>
                ))}
        </form>
    );
}
