"use client";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { initCheckout, refreshCheckout, verifyCheckoutReturn } from "./actions";
import { checkoutMessage, type CheckoutStatus } from "./schemas";
import { Button } from "@/shared/components/ui/button";
import { useRouter } from "next/navigation";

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
                await KR.setFormConfig({ formToken: form.formToken, "kr-language": "es-ES" });
                if (cancelled) return;
                await KR.onSubmit((data) => {
                    if (cancelled) return false;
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
                                    "No se pudo verificar el retorno. Consulta el estado; la notificación de Izipay también puede confirmar el pago. No vuelvas a pagar si ya se realizó el cargo."
                                );
                        })
                        .catch(() => {
                            if (!cancelled)
                                setMessage(
                                    "La verificación se interrumpió. Consulta el estado antes de volver a pagar."
                                );
                        });
                    return false;
                });
                await KR.onError(() => {
                    if (!cancelled)
                        setMessage(
                            "Izipay no pudo completar el intento. Revisa el formulario o consulta el estado de la compra."
                        );
                });
                if (cancelled || !host.current) return;
                const result = await KR.renderElements(host.current);
                if (cancelled) return;
                await KR.showForm(result.result.formId);
                if (!cancelled) setMessage("");
            } catch {
                if (!cancelled)
                    setMessage(
                        "No se pudo cargar Izipay. Recarga la página para reabrir la misma reserva."
                    );
            }
        }
        void mount();
        return () => {
            cancelled = true;
            void library?.removeForms().catch(() => {});
        };
    }, [form, number, onVerified]);
    return (
        <section className="space-y-3">
            {/* The provider owns all card inputs; Meevent never receives PAN/CVV. */}
            <div ref={host}>
                <div className="kr-embedded">
                    <div className="kr-pan" />
                    <div className="kr-expiry" />
                    <div className="kr-security-code" />
                    <button className="kr-payment-button" />
                    <div className="kr-form-error" />
                </div>
            </div>
            {message && (
                <p role="status" className="text-sm">
                    {message}
                </p>
            )}
        </section>
    );
}

export function Checkout({
    initial,
    resultView = false,
}: {
    initial: CheckoutStatus;
    resultView?: boolean;
}) {
    const router = useRouter();
    const [order, setOrder] = useState(initial);
    const [form, setForm] = useState<{ formToken: string; publicKey: string }>();
    const [error, setError] = useState("");
    const [pending, start] = useTransition();
    const number = initial.orderNumber;
    const terminal =
        !["PENDING", "PENDING_VERIFICATION"].includes(order.status) || order.fulfillmentBlocked;
    const update = useCallback(
        (value: CheckoutStatus) => {
            setOrder(value);
            if (value.status !== "PENDING" || value.fulfillmentBlocked) setForm(undefined);
            if (!resultView && (value.status !== "PENDING" || value.fulfillmentBlocked))
                router.replace(`/checkout/${value.orderNumber}/result`);
        },
        [resultView, router]
    );
    const refresh = useCallback(async () => {
        try {
            const result = await refreshCheckout(number);
            if (result.success) {
                update(result.order);
                setError("");
            } else setError(result.message);
        } catch {
            setError("No se pudo consultar el estado. Intenta nuevamente sin crear otra reserva.");
        }
    }, [number, update]);
    useEffect(() => {
        if (terminal) return;
        let attempts = 0;
        const timer = window.setInterval(() => {
            if (++attempts > 15) {
                window.clearInterval(timer);
                return;
            }
            if (!document.hidden) void refresh();
        }, 4000);
        return () => window.clearInterval(timer);
    }, [terminal, refresh]);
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
    return (
        <div className="space-y-5">
            <h1 className="text-2xl font-semibold">
                {resultView ? "Resultado de tu compra" : "Completa tu pago"}
            </h1>
            <p className="font-mono text-sm">{number}</p>
            <p className="font-medium">
                Total de la reserva: S/ {(order.totalCents / 100).toFixed(2)}
            </p>
            <p role="status" className="rounded-lg border p-4">
                {checkoutMessage(order)}
            </p>
            {order.expiresAt && !terminal && (
                <p className="text-sm">
                    Reserva hasta{" "}
                    {new Date(order.expiresAt).toLocaleString("es-PE", {
                        timeZone: "America/Lima",
                    })}{" "}
                    (Lima).
                </p>
            )}
            {remaining !== null && !terminal && (
                <p className="text-sm" aria-live="off">
                    Tiempo restante: {Math.floor(remaining / 60)}:
                    {String(remaining % 60).padStart(2, "0")}
                </p>
            )}
            {order.status === "PENDING" && !order.fulfillmentBlocked && !expired && !form && (
                <Button
                    disabled={pending}
                    onClick={() =>
                        start(async () => {
                            setError("");
                            try {
                                const result = await initCheckout(number);
                                if (result.success) {
                                    setForm(result.form);
                                    await refresh();
                                } else setError(result.message);
                            } catch {
                                setError(
                                    "No se pudo abrir Izipay. Reintenta con esta misma reserva."
                                );
                            }
                        })
                    }
                >
                    {pending ? "Preparando…" : "Abrir pago seguro con Izipay"}
                </Button>
            )}
            {expired && order.status === "PENDING" && (
                <p className="text-sm">
                    La reserva llegó a su vencimiento. Actualiza el estado; no realices otro pago
                    mientras el resultado esté pendiente.
                </p>
            )}
            {form && !terminal && !expired && (
                <IzipayForm number={number} form={form} onVerified={update} />
            )}
            <Button variant="outline" disabled={pending} onClick={() => start(refresh)}>
                Consultar estado
            </Button>
            {error && (
                <p role="alert" className="text-sm text-red-700">
                    {error}
                </p>
            )}
        </div>
    );
}
