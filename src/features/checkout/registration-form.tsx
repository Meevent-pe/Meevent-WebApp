"use client";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import {
    ArrowRight,
    ClipboardList,
    LockKeyhole,
    Minus,
    Plus,
    Ticket,
    UserRound,
} from "lucide-react";
import { useRouter } from "next/navigation";
import type { z } from "zod";
import type { publicEventSchema } from "@/features/events/schemas/public-event.schemas";
import type { FormField } from "@/features/events/schemas/workflow.schemas";
import { Button, buttonVariants } from "@/shared/components/ui/button";
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogTitle,
} from "@/shared/components/ui/alert-dialog";
import { Input } from "@/shared/components/ui/input";
import { JourneyNotice } from "@/shared/components/ui/journey-notice";
import { Spinner } from "@/shared/components/ui/spinner";
import { CheckoutSummary, checkoutColumns } from "./checkout-summary";
import { registerForEvent } from "./actions";
import { TurnstileChallenge } from "./turnstile";
import { trackFunnel } from "@/features/analytics/analytics-scripts";

const questionNumber = new Intl.NumberFormat("es-PE", { maximumFractionDigits: 6 });
const headingClass =
    "flex items-center gap-2.5 text-lg font-semibold tracking-tight text-[#291820]";
const sectionIcon = "text-meevent-ink size-5 shrink-0";
const buyerField = "grid min-w-0 gap-1.5 text-sm font-medium";
const buyerInput =
    "h-11 rounded-lg border-[#e8dce1] focus-visible:border-meevent-ink focus-visible:ring-meevent-ink/15";

export function TicketQuantity({
    name,
    limit,
    unavailable,
    value,
    onChange,
}: {
    name: string;
    limit: number;
    unavailable: boolean;
    value: number;
    onChange: (value: number) => void;
}) {
    const update = (next: number) => onChange(Math.max(0, Math.min(limit, next)));
    return (
        <div className="flex shrink-0 items-center gap-1.5">
            <Button
                size="sm"
                variant="outline"
                className="size-10 p-0"
                disabled={unavailable || value === 0}
                aria-label={`Quitar una entrada ${name}`}
                onClick={() => update(value - 1)}
            >
                <Minus className="size-4" aria-hidden="true" />
            </Button>
            <Input
                aria-label={`Cantidad ${name}`}
                type="number"
                inputMode="numeric"
                className="h-10 w-12 [appearance:textfield] bg-white px-1 text-center tabular-nums [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                min={0}
                max={limit}
                step={1}
                disabled={unavailable}
                value={value}
                onChange={(event) => {
                    const number = event.target.valueAsNumber;
                    if (event.target.value === "") update(0);
                    else if (Number.isInteger(number)) update(number);
                }}
            />
            <Button
                size="sm"
                variant="outline"
                className="size-10 p-0"
                disabled={unavailable || value >= limit}
                aria-label={`Añadir una entrada ${name}`}
                onClick={() => update(value + 1)}
            >
                <Plus className="size-4" aria-hidden="true" />
            </Button>
        </div>
    );
}

export function RegistrationForm({
    event,
    questions,
    accountEmail,
    initialQuantities = {},
}: {
    event: z.infer<typeof publicEventSchema>;
    questions: FormField[];
    accountEmail?: string;
    initialQuantities?: Record<number, number>;
}) {
    const router = useRouter();
    const [token, setToken] = useState("");
    const [challenge, setChallenge] = useState(0);
    const [message, setMessage] = useState("");
    const [limitNotice, setLimitNotice] = useState({ open: false, reason: "" });
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    const [traceId, setTraceId] = useState<string>();
    const [review, setReview] = useState<{
        name: string;
        email: string;
        dni: string;
        phone: string;
    } | null>(null);
    const formRef = useRef<HTMLFormElement>(null);
    const reviewHeading = useRef<HTMLHeadingElement>(null);
    const ticketsHeading = useRef<HTMLHeadingElement>(null);
    useEffect(() => {
        if (review) reviewHeading.current?.focus();
    }, [review]);
    const inFlight = useRef(false);
    const [submitted, setSubmitted] = useState(false);
    const [ageDeclared, setAgeDeclared] = useState(false);
    const ageDeclaration = event.ageDeclaration;
    const [pending, start] = useTransition();
    const [quantities, setQuantities] = useState(initialQuantities);
    const total = event.ticketTypes.reduce(
        (sum, t) => sum + t.priceCents * (quantities[t.id] ?? 0),
        0
    );
    const count = Object.values(quantities).reduce((sum, n) => sum + n, 0);
    const selectedItems = event.ticketTypes.flatMap((ticket) => {
        const quantity = quantities[ticket.id] ?? 0;
        return quantity > 0
            ? [{ id: ticket.id, name: ticket.name, quantity, unitPriceCents: ticket.priceCents }]
            : [];
    });
    const needsAccount = !accountEmail && total > 0;
    const selectionQuery = new URLSearchParams({
        entradas: selectedItems.map(({ id, quantity }) => `${id}:${quantity}`).join(","),
    });
    const authQuery = new URLSearchParams({
        next: `/eventos/${event.slug}/inscripcion?${selectionQuery}`,
    });
    return (
        <form
            ref={formRef}
            className={checkoutColumns}
            onSubmit={(e) => {
                e.preventDefault();
                if (
                    needsAccount ||
                    inFlight.current ||
                    submitted ||
                    count < 1 ||
                    count > 10 ||
                    (review && (!token || (ageDeclaration && !ageDeclared)))
                )
                    return;
                const data = new FormData(e.currentTarget);
                if (!review) {
                    const missing = questions.find(
                        (q) => q.required && q.type === "multiselect" && !data.getAll(q.key).length
                    );
                    if (missing) {
                        setFieldErrors({ [missing.key]: "Elige al menos una opción." });
                        formRef.current
                            ?.querySelector<HTMLInputElement>(`[name="${missing.key}"]`)
                            ?.focus();
                        return;
                    }
                    setMessage("");
                    setFieldErrors({});
                    setTraceId(undefined);
                    setReview({
                        name: String(data.get("buyerFullName") ?? ""),
                        email: accountEmail ?? String(data.get("buyerEmail") ?? ""),
                        dni: String(data.get("buyerDni") ?? ""),
                        phone: String(data.get("buyerPhone") ?? ""),
                    });
                    trackFunnel("checkout_review");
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
                            ageDeclarationVersion: ageDeclared
                                ? ageDeclaration?.version
                                : undefined,
                            buyerFullName: data.get("buyerFullName"),
                            buyerEmail: accountEmail ? undefined : data.get("buyerEmail"),
                            buyerDni: data.get("buyerDni"),
                            buyerPhone: data.get("buyerPhone"),
                            items: event.ticketTypes
                                .filter((t) => (quantities[t.id] ?? 0) > 0)
                                .map((t) => ({
                                    ticketTypeId: t.id,
                                    quantity: quantities[t.id],
                                })),
                            formResponseJson: JSON.stringify(answers),
                        });
                        if (result.success) {
                            setSubmitted(true);
                            trackFunnel("reservation_created");
                            router.push(`/pago/${result.orderNumber}`);
                        } else if (
                            "code" in result &&
                            result.code === "BUYER_TICKET_LIMIT_EXCEEDED"
                        ) {
                            setReview(null);
                            setFieldErrors({});
                            setTraceId(undefined);
                            setLimitNotice({ open: true, reason: result.message });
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
            <AlertDialog
                open={limitNotice.open}
                onOpenChange={(open) => setLimitNotice((notice) => ({ ...notice, open }))}
            >
                <AlertDialogContent
                    className="gap-5 rounded-xl border-[#ebdfe3] bg-white text-[#291820] sm:max-w-[29rem]"
                    onCloseAutoFocus={(event) => {
                        event.preventDefault();
                        ticketsHeading.current?.focus();
                    }}
                >
                    <div className="flex items-start gap-3">
                        <span className="text-meevent-ink grid size-10 shrink-0 place-items-center rounded-lg bg-rose-50">
                            <Ticket className="size-5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0 space-y-1.5">
                            <AlertDialogTitle>Límite de entradas para este evento</AlertDialogTitle>
                            <AlertDialogDescription className="leading-relaxed wrap-anywhere text-neutral-600">
                                {limitNotice.reason}
                            </AlertDialogDescription>
                        </div>
                    </div>
                    <AlertDialogFooter>
                        <AlertDialogCancel className="h-11">Volver a la reserva</AlertDialogCancel>
                        <Link
                            href="/cuenta/entradas"
                            className={buttonVariants({
                                className: "bg-meevent-ink hover:bg-meevent-ink/90 h-11",
                            })}
                        >
                            Ir a Mis entradas <ArrowRight className="size-4" aria-hidden="true" />
                        </Link>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            <div className="min-w-0 lg:col-start-1 lg:row-start-1">
                <fieldset
                    hidden={review !== null}
                    disabled={pending || submitted}
                    className="space-y-4"
                >
                    <section className="space-y-4 rounded-xl border border-[#ebdfe3] bg-white p-4 shadow-xs sm:p-6">
                        <h2 className={headingClass} tabIndex={-1} ref={ticketsHeading}>
                            <Ticket className={sectionIcon} aria-hidden="true" /> Selecciona
                            entradas
                        </h2>
                        {event.ticketTypes.map((t) => (
                            <div
                                key={t.id}
                                className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-[#f1e6ea] pb-3 text-sm"
                            >
                                <span className="min-w-0">
                                    <span className="block font-semibold wrap-break-word">
                                        {t.name}
                                    </span>
                                    <span className="text-meevent-ink mt-1 block">
                                        {t.priceCents === 0
                                            ? "Gratis"
                                            : `S/ ${(t.priceCents / 100).toFixed(2)}`}
                                    </span>
                                </span>
                                <TicketQuantity
                                    name={t.name}
                                    limit={Math.min(
                                        t.maxPerOrder ?? 10,
                                        Math.max(
                                            0,
                                            (t.quantityTotal ?? 10) - (t.quantitySold ?? 0)
                                        ),
                                        10 - count + (quantities[t.id] ?? 0)
                                    )}
                                    unavailable={t.salesStatus !== "ON_SALE"}
                                    value={quantities[t.id] ?? 0}
                                    onChange={(quantity) =>
                                        setQuantities((previous) => ({
                                            ...previous,
                                            [t.id]: quantity,
                                        }))
                                    }
                                />
                                {t.salesStatus !== "ON_SALE" && (
                                    <span className="w-full text-neutral-600">
                                        No disponible para reservar ahora.
                                    </span>
                                )}
                            </div>
                        ))}
                        <p className="text-xs leading-relaxed text-neutral-600">
                            El precio y el cupo se confirman al reservar. Los máximos por tipo y el
                            tope de diez entradas por evento incluyen compras y reservas activas.
                        </p>
                    </section>
                    <section
                        className="space-y-4 rounded-xl border border-[#ebdfe3] bg-white p-4 shadow-xs sm:p-6"
                        aria-labelledby="datos-comprador"
                    >
                        <h2 id="datos-comprador" className={headingClass}>
                            <UserRound className={sectionIcon} aria-hidden="true" /> Datos del
                            comprador
                        </h2>
                        <div className="grid gap-4 min-[600px]:grid-cols-2">
                            <label className={buyerField}>
                                Nombre completo
                                <Input
                                    name="buyerFullName"
                                    className={buyerInput}
                                    autoComplete="name"
                                    required
                                    maxLength={150}
                                    aria-invalid={!!fieldErrors.buyerFullName}
                                    aria-describedby={
                                        fieldErrors.buyerFullName
                                            ? "buyerFullName-error"
                                            : undefined
                                    }
                                />
                                {fieldErrors.buyerFullName && (
                                    <span id="buyerFullName-error" className="text-red-700">
                                        {fieldErrors.buyerFullName}
                                    </span>
                                )}
                            </label>
                            {accountEmail ? (
                                <div className={buyerField}>
                                    Correo de tu cuenta
                                    <p className="font-normal break-all">{accountEmail}</p>
                                    <p className="font-normal text-neutral-600">
                                        Enviaremos las entradas a este correo.
                                    </p>
                                </div>
                            ) : (
                                !needsAccount && (
                                    <label className={buyerField}>
                                        Correo para recibir tus entradas
                                        <Input
                                            name="buyerEmail"
                                            className={buyerInput}
                                            type="email"
                                            autoComplete="email"
                                            required
                                            maxLength={150}
                                            aria-invalid={!!fieldErrors.buyerEmail}
                                            aria-describedby={
                                                fieldErrors.buyerEmail
                                                    ? "buyerEmail-error"
                                                    : undefined
                                            }
                                        />
                                        {fieldErrors.buyerEmail && (
                                            <span id="buyerEmail-error" className="text-red-700">
                                                {fieldErrors.buyerEmail}
                                            </span>
                                        )}
                                    </label>
                                )
                            )}
                            <label className={buyerField}>
                                DNI del comprador
                                <Input
                                    name="buyerDni"
                                    className={buyerInput}
                                    inputMode="numeric"
                                    pattern="[0-9]{8}"
                                    required
                                    minLength={8}
                                    maxLength={8}
                                    placeholder="8 dígitos"
                                    aria-invalid={!!fieldErrors.buyerDni}
                                    aria-describedby={
                                        fieldErrors.buyerDni ? "buyerDni-error" : undefined
                                    }
                                />
                                {fieldErrors.buyerDni && (
                                    <span id="buyerDni-error" className="text-red-700">
                                        {fieldErrors.buyerDni}
                                    </span>
                                )}
                            </label>
                            <label className={buyerField}>
                                Teléfono (opcional)
                                <Input
                                    name="buyerPhone"
                                    id="buyer-phone"
                                    className={buyerInput}
                                    type="tel"
                                    autoComplete="tel"
                                    maxLength={20}
                                    aria-invalid={!!fieldErrors.buyerPhone}
                                    aria-describedby={
                                        fieldErrors.buyerPhone ? "buyer-phone-error" : undefined
                                    }
                                />
                                {fieldErrors.buyerPhone && (
                                    <span id="buyer-phone-error" className="text-red-700">
                                        {fieldErrors.buyerPhone}
                                    </span>
                                )}
                            </label>
                        </div>
                    </section>
                    {(event.formNotice || questions.length > 0) && (
                        <section
                            className="space-y-4 rounded-xl border border-[#ebdfe3] bg-white p-4 shadow-xs sm:p-6"
                            aria-labelledby="preguntas-evento"
                        >
                            <h2 id="preguntas-evento" className={headingClass}>
                                <ClipboardList className={sectionIcon} aria-hidden="true" />{" "}
                                Preguntas del evento
                            </h2>
                            {event.formNotice && (
                                <p className="rounded-lg bg-[#fbf6f8] px-3 py-2.5 text-xs leading-relaxed text-neutral-700">
                                    {event.formNotice}
                                </p>
                            )}
                            {questions.map((q) => (
                                <fieldset
                                    key={q.key}
                                    className="space-y-2 border-b border-[#f1e6ea] pb-3 text-sm last:border-0 last:pb-0"
                                >
                                    <legend className="mb-2 font-medium wrap-anywhere">
                                        {q.label}
                                        {q.required ? " *" : " (opcional)"}
                                    </legend>
                                    {q.type === "checkbox" ? (
                                        <label>
                                            <input
                                                name={q.key}
                                                type="checkbox"
                                                required={q.required}
                                                className="accent-meevent-ink size-4 align-middle"
                                            />{" "}
                                            Confirmo
                                        </label>
                                    ) : q.type === "select" ? (
                                        <select
                                            aria-label={q.label}
                                            name={q.key}
                                            required={q.required}
                                            className="focus-visible:outline-meevent-ink h-11 w-full rounded-lg border border-[#e8dce1] bg-white px-3"
                                        >
                                            <option value="">Selecciona</option>
                                            {q.options?.map((o) => (
                                                <option key={o}>{o}</option>
                                            ))}
                                        </select>
                                    ) : q.type === "multiselect" ? (
                                        <div className="grid gap-1 sm:grid-cols-2">
                                            {q.options?.map((option) => (
                                                <label
                                                    key={option}
                                                    className="flex min-h-10 items-center gap-2 rounded-md border border-[#f1e6ea] px-2.5 py-1.5 has-checked:border-rose-200 has-checked:bg-rose-50"
                                                >
                                                    <input
                                                        type="checkbox"
                                                        name={q.key}
                                                        value={option}
                                                        className="accent-meevent-ink size-4 shrink-0"
                                                    />
                                                    <span className="min-w-0 wrap-break-word">
                                                        {option}
                                                    </span>
                                                </label>
                                            ))}
                                        </div>
                                    ) : (
                                        <Input
                                            aria-label={q.label}
                                            className={buyerInput}
                                            name={q.key}
                                            type={q.type === "number" ? "number" : "text"}
                                            step={q.type === "number" ? "0.000001" : undefined}
                                            required={q.required}
                                            maxLength={500}
                                            min={q.minValue ?? undefined}
                                            max={q.maxValue ?? undefined}
                                            aria-describedby={
                                                q.type === "number" &&
                                                (q.minValue != null || q.maxValue != null)
                                                    ? `question-${q.key}-range`
                                                    : undefined
                                            }
                                        />
                                    )}
                                    {q.type === "number" &&
                                        (q.minValue != null || q.maxValue != null) && (
                                            <p
                                                className="mt-2 text-xs text-neutral-600"
                                                id={`question-${q.key}-range`}
                                            >
                                                {q.minValue != null && q.maxValue != null
                                                    ? q.minValue === q.maxValue
                                                        ? `Valor requerido: ${questionNumber.format(q.minValue)}.`
                                                        : `Valor entre ${questionNumber.format(q.minValue)} y ${questionNumber.format(q.maxValue)}.`
                                                    : q.minValue != null
                                                      ? `Valor mínimo: ${questionNumber.format(q.minValue)}.`
                                                      : q.maxValue != null
                                                        ? `Valor máximo: ${questionNumber.format(q.maxValue)}.`
                                                        : null}
                                            </p>
                                        )}
                                </fieldset>
                            ))}
                        </section>
                    )}
                </fieldset>
                {review && (
                    <section
                        aria-label="Revisión de la reserva"
                        className="space-y-5 rounded-xl border border-[#ebdfe3] bg-white p-4 shadow-xs sm:p-6"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <h2 className={headingClass} tabIndex={-1} ref={reviewHeading}>
                                <ClipboardList className={sectionIcon} aria-hidden="true" /> Revisa
                                tu reserva
                            </h2>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={pending || submitted}
                                onClick={() => {
                                    setReview(null);
                                    setToken("");
                                    requestAnimationFrame(() => ticketsHeading.current?.focus());
                                }}
                            >
                                Corregir datos o entradas
                            </Button>
                        </div>
                        <p className="text-sm text-neutral-600">
                            Los cupos se reservarán al confirmar este paso.
                        </p>
                        <dl className="grid gap-x-4 gap-y-3 rounded-lg border border-[#f1e6ea] bg-[#fcf9fa] p-3.5 text-sm sm:grid-cols-2 sm:p-4">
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
                        <p className="flex items-start gap-2 text-sm text-neutral-700">
                            <LockKeyhole
                                className="text-meevent-ink mt-0.5 size-4 shrink-0"
                                aria-hidden="true"
                            />
                            {total === 0
                                ? "Recibirás un correo para confirmar tu inscripción gratuita."
                                : "Después de reservar continuarás al formulario seguro de Izipay."}
                        </p>
                        {ageDeclaration && (
                            <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm leading-relaxed">
                                <input
                                    type="checkbox"
                                    className="accent-meevent-ink mt-1 size-4 shrink-0"
                                    checked={ageDeclared}
                                    onChange={(event) => setAgeDeclared(event.target.checked)}
                                    required
                                />
                                <span>{ageDeclaration.text}</span>
                            </label>
                        )}
                        <TurnstileChallenge key={challenge} onToken={setToken} />
                    </section>
                )}
            </div>
            <CheckoutSummary
                event={{
                    title: event.title,
                    bannerUrl: event.bannerUrl,
                    startsAt: event.startDate,
                    location: event.location,
                }}
                items={selectedItems}
                totalCents={total}
                estimated
                className="min-w-0 lg:sticky lg:top-5 lg:col-start-2 lg:row-span-2 lg:row-start-1"
            />
            <div className="min-w-0 space-y-3 lg:col-start-1 lg:row-start-2">
                {needsAccount && (
                    <JourneyNotice
                        tone="warning"
                        title="Inicia sesión para comprar entradas de pago"
                    >
                        <div className="mt-2 flex flex-wrap gap-2">
                            <Link
                                className={buttonVariants()}
                                href={`/iniciar-sesion?${authQuery}`}
                            >
                                Iniciar sesión
                            </Link>
                            <Link
                                className={buttonVariants({ variant: "outline" })}
                                href={`/registro?${authQuery}`}
                            >
                                Crear cuenta
                            </Link>
                        </div>
                    </JourneyNotice>
                )}
                <Button
                    className="bg-meevent-ink hover:bg-meevent-ink/90 min-h-11 w-full rounded-lg px-5 sm:w-auto"
                    type="submit"
                    disabled={
                        needsAccount ||
                        pending ||
                        submitted ||
                        (review !== null && (!token || Boolean(ageDeclaration && !ageDeclared))) ||
                        count < 1 ||
                        count > 10
                    }
                >
                    {pending && <Spinner aria-hidden="true" />}
                    {pending
                        ? "Reservando…"
                        : !review
                          ? "Revisar reserva"
                          : total === 0
                            ? "Reservar inscripción gratuita"
                            : "Reservar y continuar al pago"}
                    {!pending && <ArrowRight className="size-4" aria-hidden="true" />}
                </Button>
                {message && (
                    <p role="alert" className="rounded border border-red-200 p-3 text-sm">
                        {message}
                        {traceId && (
                            <span className="mt-2 block text-xs">
                                Referencia de soporte: {traceId}
                            </span>
                        )}
                    </p>
                )}
                {Object.entries(fieldErrors)
                    .filter(
                        ([field]) =>
                            !["buyerFullName", "buyerEmail", "buyerDni", "buyerPhone"].includes(
                                field
                            )
                    )
                    .map(([field, error]) => (
                        <p key={field} role="alert" className="text-sm text-red-700">
                            {error}
                        </p>
                    ))}
            </div>
        </form>
    );
}
