"use client";
import Image from "next/image";
import { analyticsReadyEvent, trackFunnel } from "@/features/analytics/analytics-scripts";
import { Clock3, CreditCard, LockKeyhole } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import {
    initCheckout,
    refreshCheckout,
    resendOrderVerification,
    verifyCheckoutReturn,
} from "./actions";
import { checkoutMessage, showsPaymentStep, type CheckoutStatus } from "./schemas";
import {
    formatAuthEmailCooldown,
    useAuthEmailCooldown,
} from "@/features/auth/hooks/use-auth-email-cooldown";
import { Button, buttonVariants } from "@/shared/components/ui/button";
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogTitle,
} from "@/shared/components/ui/alert-dialog";
import { JourneyNotice } from "@/shared/components/ui/journey-notice";
import { Spinner } from "@/shared/components/ui/spinner";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { displayDate } from "@/features/admissions/lib/view";
import { CheckoutSummary, checkoutColumns, type CheckoutEventDetails } from "./checkout-summary";
import styles from "./payment-form.module.css";

function paymentError(error: KRError) {
    const detail = [error.errorCode, error.errorMessage, error.detailedErrorMessage]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
    if (/insufficient|fondos insuficientes|saldo insuficiente/.test(detail))
        return "Fondos insuficientes. Usa otra tarjeta o consulta con tu banco.";
    if (/declin|rechaz|refus/.test(detail))
        return "Tu tarjeta fue rechazada. Verifica los datos o intenta con otro medio de pago.";
    if (error.field || error.children?.length || /invalid|inválid|formulario/.test(detail))
        return "Revisa los campos señalados y vuelve a intentarlo.";
    return "No pudimos completar el pago. Estamos verificando el estado de tu compra.";
}

function IzipayForm({
    number,
    form,
    onVerified,
}: {
    number: string;
    form: { formToken: string; publicKey: string };
    onVerified: (order: CheckoutStatus) => void;
}) {
    const [message, setMessage] = useState("Cargando formulario seguro de Izipay…");
    const [loadError, setLoadError] = useState(false);
    const [loading, setLoading] = useState(true);
    const [providerError, setProviderError] = useState(false);
    const host = useRef<HTMLDivElement>(null);
    useEffect(() => {
        let cancelled = false;
        let library: KR | undefined;
        async function mount() {
            try {
                const { default: glue } = await import("@lyracom/embedded-form-glue");
                const { KR } = await glue.loadLibrary(
                    "https://static.micuentaweb.pe",
                    form.publicKey
                );
                if (cancelled) return;
                library = KR;
                await KR.setFormConfig({
                    formToken: form.formToken,
                    "kr-language": "es-ES",
                    "kr-label-pan": "Número de tarjeta",
                    "kr-label-expiry": "Vencimiento",
                    "kr-label-security-code": "Código de seguridad",
                    "kr-label-card-holder-name": "Nombre del titular",
                });
                if (cancelled) return;
                await KR.onSubmit((data) => {
                    if (cancelled) return false;
                    setProviderError(false);
                    setMessage("Verificando el resultado en Meevent…");
                    void verifyCheckoutReturn(number, {
                        "kr-answer": data.rawClientAnswer,
                        "kr-hash": data.hash,
                        "kr-hash-algorithm": "sha256_hmac",
                    })
                        .then((result) => {
                            if (cancelled) return;
                            if (result.success) {
                                onVerified(result.order);
                                setMessage("");
                            } else
                                setMessage(
                                    "Todavía no pudimos confirmar el pago. Consultaremos su estado automáticamente. Si se realizó el cargo, espera la confirmación antes de intentar pagar otra vez."
                                );
                        })
                        .catch(() => {
                            if (!cancelled)
                                setMessage(
                                    "La verificación se interrumpió. Estamos consultando el estado de tu compra."
                                );
                        });
                    return false;
                });
                await KR.onError((error) => {
                    if (!cancelled) {
                        setProviderError(true);
                        setMessage(paymentError(error));
                    }
                });
                if (cancelled || !host.current) return;
                const result = await KR.renderElements(host.current);
                if (cancelled) return;
                await KR.showForm(result.result.formId);
                if (!cancelled)
                    setMessage((previous) =>
                        previous === "Cargando formulario seguro de Izipay…" ? "" : previous
                    );
            } catch {
                if (!cancelled) {
                    setLoadError(true);
                    setMessage(
                        "No se pudo cargar Izipay. Recarga la página para reabrir la misma reserva."
                    );
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        }
        void mount();
        return () => {
            cancelled = true;
            void library?.removeForms().catch(() => {});
        };
    }, [form, number, onVerified]);
    return (
        <section aria-label="Formulario de Izipay" className="min-w-0 space-y-3">
            <link
                rel="stylesheet"
                href="https://static.micuentaweb.pe/static/js/krypton-client/V4.0/ext/classic.css"
                referrerPolicy="no-referrer"
                precedence="izipay"
            />
            {/* The provider owns all card inputs; Meevent never receives PAN/CVV. */}
            <div ref={host} className={styles.izipayHost} data-provider-error={providerError}>
                <div className="kr-embedded">
                    <div className="kr-pan" />
                    <div className="kr-expiry" />
                    <div className="kr-security-code" />
                    <div className="kr-card-holder-name" />
                    <button className="kr-payment-button" />
                    <div className="kr-form-error" />
                </div>
            </div>
            {message && (
                <div className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-1">
                    <JourneyNotice tone={loadError || providerError ? "error" : "info"}>
                        <p className="flex items-center gap-2">
                            {loading && <Spinner aria-hidden="true" />}
                            {message}
                        </p>
                    </JourneyNotice>
                </div>
            )}
            {loadError && (
                <Button variant="outline" onClick={() => window.location.reload()}>
                    Recargar esta reserva
                </Button>
            )}
        </section>
    );
}

export function Checkout({
    initial,
    event,
    resultView = false,
}: {
    initial: CheckoutStatus;
    event?: (CheckoutEventDetails & { slug: string }) | null;
    resultView?: boolean;
}) {
    const router = useRouter();
    const [order, setOrder] = useState(initial);
    const [form, setForm] = useState<{ formToken: string; publicKey: string }>();
    const [error, setError] = useState("");
    const [initError, setInitError] = useState("");
    const [verificationSent, setVerificationSent] = useState(false);
    const [expiryNoticeDismissed, setExpiryNoticeDismissed] = useState(false);
    const { isCoolingDown, secondsRemaining, startCooldown } = useAuthEmailCooldown();
    const [pending, start] = useTransition();
    const refreshVersion = useRef(0);
    const refreshing = useRef(false);
    const number = initial.orderNumber;
    useEffect(() => {
        if (order.status !== "PAID" || order.totalCents <= 0 || order.fulfillmentBlocked) return;
        const key = "meevent.analytics.purchase." + number;
        let reported = false;
        function report() {
            if (reported) return;
            try {
                if (sessionStorage.getItem(key)) return;
            } catch {
                // The event can still be reported once in this view.
            }
            if (trackFunnel("purchase_confirmed")) {
                reported = true;
                try {
                    sessionStorage.setItem(key, "1");
                } catch {
                    // Storage may be unavailable.
                }
            }
        }
        report();
        window.addEventListener(analyticsReadyEvent, report);
        return () => window.removeEventListener(analyticsReadyEvent, report);
    }, [number, order.fulfillmentBlocked, order.status, order.totalCents]);
    const paymentStep = showsPaymentStep(order);
    const terminal =
        !["PENDING", "PENDING_VERIFICATION"].includes(order.status) || order.fulfillmentBlocked;
    const shouldCheck =
        !terminal ||
        (order.status === "EXPIRED" &&
            order.awaitingPaymentConfirmation &&
            !order.fulfillmentBlocked);
    const update = useCallback(
        (value: CheckoutStatus) => {
            refreshVersion.current++;
            setOrder((previous) => ({ ...value, summary: value.summary ?? previous.summary }));
            if (!showsPaymentStep(value)) {
                setForm(undefined);
                if (
                    !resultView &&
                    (value.status !== "EXPIRED" || value.awaitingPaymentConfirmation)
                )
                    router.replace(`/pago/${value.orderNumber}/resultado`);
            }
        },
        [resultView, router]
    );
    const refresh = useCallback(async () => {
        if (refreshing.current) return;
        refreshing.current = true;
        const version = ++refreshVersion.current;
        try {
            const result = await refreshCheckout(number);
            if (version !== refreshVersion.current) return;
            if (result.success) {
                update(result.order);
                setError("");
            } else setError(result.message);
        } catch {
            if (version === refreshVersion.current)
                setError(
                    "No se pudo consultar el estado. Intenta nuevamente sin crear otra reserva."
                );
        } finally {
            refreshing.current = false;
        }
    }, [number, update]);
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        if (terminal) return;
        const timer = window.setInterval(() => setNow(Date.now()), 1000);
        return () => window.clearInterval(timer);
    }, [terminal]);
    const remaining = order.expiresAt
        ? Math.max(0, Math.ceil((Date.parse(order.expiresAt) - now) / 1000))
        : null;
    const expired = remaining === 0;
    const autoOpened = useRef(false);
    const openPayment = useCallback(async () => {
        setInitError("");
        try {
            const result = await initCheckout(number);
            if (result.success) {
                setForm(result.form);
                await refresh();
            } else setInitError(result.message);
        } catch {
            setInitError("No se pudo abrir Izipay. Reintenta con esta misma reserva.");
        }
    }, [number, refresh]);
    useEffect(() => {
        if (!paymentStep || resultView || expired || autoOpened.current) return;
        autoOpened.current = true;
        start(openPayment);
    }, [paymentStep, resultView, expired, openPayment]);
    useEffect(() => {
        if (!shouldCheck) return;
        const timer = window.setInterval(() => {
            if (document.hidden) return;
            void refresh();
        }, 4000);
        const visibility = () => {
            if (!document.hidden) void refresh();
        };
        document.addEventListener("visibilitychange", visibility);
        return () => {
            window.clearInterval(timer);
            document.removeEventListener("visibilitychange", visibility);
        };
    }, [expired, shouldCheck, refresh]);
    const blocked =
        order.status !== "REFUNDED" &&
        (order.fulfillmentBlocked || order.status === "PAID_OVERSOLD");
    const confirmed = order.status === "PAID" && !blocked;
    const waiting = order.awaitingPaymentConfirmation || order.status === "PENDING_VERIFICATION";
    const confirmedExpiry = order.status === "EXPIRED";
    const showExpiry =
        !blocked &&
        !order.awaitingPaymentConfirmation &&
        (confirmedExpiry || (expired && (paymentStep || order.status === "PENDING_VERIFICATION")));
    const eventHref = event ? `/eventos/${encodeURIComponent(event.slug)}#entradas` : "/";
    const stateTitle = blocked
        ? "Devolución por gestionar"
        : confirmed
          ? order.totalCents === 0
              ? "Inscripción confirmada"
              : "Compra confirmada"
          : order.status === "REFUNDED"
            ? "Compra reembolsada"
            : showExpiry
              ? "Se acabó el tiempo de reserva"
              : order.status === "PENDING_VERIFICATION"
                ? "Confirma desde tu correo"
                : order.awaitingPaymentConfirmation
                  ? "Pago en verificación"
                  : order.status === "EXPIRED"
                    ? "Reserva vencida"
                    : order.status === "FAILED"
                      ? "Pago incompleto"
                      : "Reserva pendiente de pago";
    return (
        <div className="space-y-4 sm:space-y-5">
            <AlertDialog
                open={showExpiry && !expiryNoticeDismissed}
                onOpenChange={(open) => {
                    if (!open) setExpiryNoticeDismissed(true);
                }}
            >
                <AlertDialogContent className="gap-5 rounded-xl border-[#ebdfe3] bg-white text-[#291820] sm:max-w-[29rem]">
                    <div className="flex items-start gap-3">
                        <span className="text-meevent-ink grid size-10 shrink-0 place-items-center rounded-lg bg-rose-50">
                            <Clock3 className="size-5" aria-hidden="true" />
                        </span>
                        <div className="space-y-1.5">
                            <AlertDialogTitle>Se acabó el tiempo de reserva</AlertDialogTitle>
                            <AlertDialogDescription className="leading-relaxed text-neutral-600">
                                {confirmedExpiry
                                    ? order.totalCents > 0
                                        ? "Puedes volver a elegir entradas según la disponibilidad. Si ya hiciste un pago, consulta primero el estado de esta orden."
                                        : "Puedes volver a elegir entradas según la disponibilidad del evento."
                                    : "El plazo terminó. Consulta el estado de tu orden antes de intentar otra reserva."}
                            </AlertDialogDescription>
                        </div>
                    </div>
                    {error && <JourneyNotice tone="error">{error}</JourneyNotice>}
                    <AlertDialogFooter>
                        <AlertDialogCancel className="h-11">Cerrar</AlertDialogCancel>
                        {confirmedExpiry && (
                            <Link
                                href={eventHref}
                                className={buttonVariants({
                                    className: "bg-meevent-ink hover:bg-meevent-ink/90 h-11",
                                })}
                            >
                                {event ? "Volver a elegir entradas" : "Explorar eventos"}
                            </Link>
                        )}
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            <h1 className="text-2xl font-bold tracking-tight text-[#291820] sm:text-3xl">
                {resultView ? "Resultado de tu compra" : "Completa tu pago"}
            </h1>
            <div className={checkoutColumns}>
                <CheckoutSummary
                    event={order.summary?.event ?? event}
                    items={order.summary?.items}
                    orderNumber={number}
                    totalCents={order.totalCents}
                    className="min-w-0 lg:sticky lg:top-5 lg:col-start-2 lg:row-start-1"
                />
                <section
                    aria-label={resultView ? "Estado de tu compra" : "Medio de pago"}
                    className="min-w-0 space-y-4 rounded-xl border border-[#ebdfe3] bg-white p-4 shadow-xs sm:space-y-5 sm:p-6 lg:col-start-1 lg:row-start-1"
                >
                    {paymentStep && (
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f1e6ea] pb-4">
                            <div className="flex items-center gap-3">
                                <span className="text-meevent-ink grid size-10 shrink-0 place-items-center rounded-lg bg-rose-50">
                                    <CreditCard className="size-5" aria-hidden="true" />
                                </span>
                                <div>
                                    <h2 className="text-lg font-semibold tracking-tight">
                                        Pago con tarjeta
                                    </h2>
                                    <p className="flex items-center gap-1.5 text-sm text-neutral-600">
                                        <LockKeyhole className="size-3.5" aria-hidden="true" />{" "}
                                        Procesado por Izipay
                                    </p>
                                </div>
                            </div>
                            <Image
                                src="/izipay-logo.png"
                                width={84}
                                height={28}
                                alt=""
                                className="h-7 w-auto object-contain"
                            />
                        </div>
                    )}
                    <JourneyNotice
                        title={stateTitle}
                        tone={
                            confirmed
                                ? "success"
                                : blocked || order.status === "FAILED"
                                  ? "error"
                                  : waiting || showExpiry
                                    ? "warning"
                                    : "info"
                        }
                    >
                        <p>
                            {showExpiry && !confirmedExpiry
                                ? "Consulta el estado de esta orden antes de volver a reservar."
                                : paymentStep
                                  ? "Tu reserva se confirma cuando se acredita el pago."
                                  : checkoutMessage(order)}
                        </p>
                    </JourneyNotice>
                    {order.expiresAt && !terminal && !order.awaitingPaymentConfirmation && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#f1e6ea] bg-[#fcf9fa] px-3 py-2.5 text-sm">
                            <p className="flex items-center gap-2 text-neutral-700">
                                <Clock3
                                    className="text-meevent-ink size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>
                                    Reserva hasta{" "}
                                    <time dateTime={order.expiresAt}>
                                        {displayDate(order.expiresAt)}
                                    </time>{" "}
                                    (Lima)
                                </span>
                            </p>
                            {remaining !== null && (
                                <span
                                    aria-label="Tiempo restante"
                                    aria-live="off"
                                    suppressHydrationWarning
                                    className="text-meevent-ink rounded bg-rose-100/65 px-2 py-0.5 font-semibold tabular-nums"
                                >
                                    {Math.floor(remaining / 60)}:
                                    {String(remaining % 60).padStart(2, "0")}
                                </span>
                            )}
                        </div>
                    )}
                    {form && paymentStep && (
                        <div hidden={expired}>
                            <IzipayForm number={number} form={form} onVerified={update} />
                        </div>
                    )}
                    <div className="flex flex-wrap items-center gap-2.5">
                        {paymentStep &&
                            !expired &&
                            !form &&
                            (pending || !initError ? (
                                <p
                                    className="flex items-center gap-2 text-sm text-neutral-600"
                                    role="status"
                                >
                                    <Spinner aria-hidden="true" /> Preparando formulario seguro…
                                </p>
                            ) : (
                                <Button
                                    className="bg-meevent-ink hover:bg-meevent-ink/90 h-11 w-full rounded-lg sm:w-auto"
                                    disabled={pending}
                                    onClick={() => start(openPayment)}
                                >
                                    {pending ? (
                                        <Spinner aria-hidden="true" />
                                    ) : (
                                        <LockKeyhole className="size-4" aria-hidden="true" />
                                    )}
                                    {pending ? "Preparando…" : "Reintentar carga del pago"}
                                </Button>
                            ))}
                        {showExpiry && confirmedExpiry && (
                            <Link
                                href={eventHref}
                                className={buttonVariants({
                                    className: "bg-meevent-ink hover:bg-meevent-ink/90 h-11",
                                })}
                            >
                                {event ? "Volver a elegir entradas" : "Explorar eventos"}
                            </Link>
                        )}
                        {confirmed ? (
                            <div className="space-y-2">
                                <Link
                                    className={buttonVariants({
                                        className: "bg-meevent-ink hover:bg-meevent-ink/90 h-11",
                                    })}
                                    href="/cuenta/entradas"
                                >
                                    Ver mis entradas
                                </Link>
                                <p className="text-sm text-neutral-600">
                                    Entra con el mismo correo verificado que usaste para reservar.
                                </p>
                            </div>
                        ) : shouldCheck ? (
                            <p
                                role="status"
                                className="flex items-center gap-2 text-xs text-neutral-600"
                            >
                                <span
                                    className="size-2 rounded-full bg-emerald-500 motion-safe:animate-pulse"
                                    aria-hidden="true"
                                />
                                El estado de la compra se actualiza automáticamente.
                            </p>
                        ) : null}
                    </div>
                    {order.status === "PENDING_VERIFICATION" && !expired && (
                        <div className="space-y-2">
                            <Button
                                variant="outline"
                                disabled={pending || isCoolingDown}
                                onClick={() =>
                                    start(async () => {
                                        setError("");
                                        setVerificationSent(false);
                                        const result = await resendOrderVerification(number).catch(
                                            () => ({
                                                success: false as const,
                                                message:
                                                    "No pudimos solicitar el correo. Inténtalo de nuevo.",
                                            })
                                        );
                                        if (result.success) {
                                            setVerificationSent(true);
                                            startCooldown();
                                        } else {
                                            setError(result.message);
                                            if (
                                                "retryAfterSeconds" in result &&
                                                typeof result.retryAfterSeconds === "number"
                                            )
                                                startCooldown(result.retryAfterSeconds);
                                        }
                                    })
                                }
                            >
                                {isCoolingDown
                                    ? `Reintenta en ${formatAuthEmailCooldown(secondsRemaining)}`
                                    : "Reenviar correo de confirmación"}
                            </Button>
                            {verificationSent && (
                                <p role="status" className="text-sm">
                                    Se solicitó el reenvío. Revisa tu correo.
                                </p>
                            )}
                        </div>
                    )}
                    {error && (!showExpiry || expiryNoticeDismissed) && (
                        <JourneyNotice tone="error">{error}</JourneyNotice>
                    )}
                    {paymentStep && initError && (
                        <JourneyNotice tone="error">{initError}</JourneyNotice>
                    )}
                </section>
            </div>
        </div>
    );
}
