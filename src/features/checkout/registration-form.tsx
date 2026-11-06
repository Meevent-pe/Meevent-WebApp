"use client";
import { useState, useTransition } from "react";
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
    const [pending, start] = useTransition();
    const [quantities, setQuantities] = useState<Record<number, number>>({});
    const total = event.ticketTypes.reduce(
        (sum, t) => sum + t.priceCents * (quantities[t.id] ?? 0),
        0
    );
    const count = Object.values(quantities).reduce((sum, n) => sum + n, 0);
    return (
        <form
            className="space-y-5"
            onSubmit={(e) => {
                e.preventDefault();
                const data = new FormData(e.currentTarget);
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
                        if (result.success) router.push(`/checkout/${result.orderNumber}`);
                        else setMessage(result.message);
                    } catch {
                        setMessage(
                            "La respuesta se interrumpió. Si ya creaste una reserva, comprueba su estado antes de repetir."
                        );
                    } finally {
                        setToken("");
                        setChallenge((n) => n + 1);
                    }
                });
            }}
        >
            <fieldset disabled={pending} className="space-y-4">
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
                    <Input name="buyerFullName" autoComplete="name" required maxLength={150} />
                </label>
                <label className="block text-sm">
                    Correo para recibir tus entradas
                    <Input
                        name="buyerEmail"
                        type="email"
                        autoComplete="email"
                        required
                        maxLength={150}
                    />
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
                    />
                </label>
                <label className="block text-sm">
                    Teléfono (opcional)
                    <Input name="buyerPhone" type="tel" autoComplete="tel" maxLength={20} />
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
                <TurnstileChallenge key={challenge} onToken={setToken} />
                <Button type="submit" disabled={pending || !token || count < 1 || count > 10}>
                    {pending
                        ? "Reservando…"
                        : total === 0
                          ? "Reservar inscripción gratuita"
                          : "Reservar y continuar al pago"}
                </Button>
            </fieldset>
            {message && (
                <p role="alert" className="rounded border border-red-200 p-3 text-sm">
                    {message}
                </p>
            )}
        </form>
    );
}
