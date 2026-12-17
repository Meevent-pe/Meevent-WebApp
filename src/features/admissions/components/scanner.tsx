"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import type { IScannerControls } from "@zxing/browser";
import {
    ArrowLeft,
    Camera,
    CheckCircle2,
    CircleAlert,
    Keyboard,
    ScanLine,
    ShieldCheck,
    VideoOff,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/shared/components/ui/button";
import { MeeventLogo } from "@/shared/components/ui/MeeventLogo";
import { Input } from "@/shared/components/ui/input";
import { JourneyNotice } from "@/shared/components/ui/journey-notice";
import { Spinner } from "@/shared/components/ui/spinner";
import { scanTicket, scanTicketByQr } from "../actions/admissions.actions";
import type { Scan } from "../contracts";
import { displayDate } from "../lib/view";

const messages: Record<Scan["status"], string> = {
    VALID: "Ingreso registrado",
    INVALID: "El QR es inválido o corresponde a otro evento",
    ALREADY_USED: "Esta entrada ya registró ingreso",
    CANCELLED: "La entrada o el evento fue cancelado",
};

type CameraState = "idle" | "permission" | "starting" | "live";

function cameraError(error: unknown) {
    if (error instanceof DOMException) {
        if (error.name === "NotAllowedError" || error.name === "SecurityError")
            return "Permite el uso de la cámara en los ajustes del sitio y vuelve a intentar.";
        if (error.name === "NotFoundError")
            return "No encontramos una cámara. Puedes escribir el código de la entrada.";
        if (error.name === "NotReadableError")
            return "La cámara no está disponible. Cierra otras apps que la estén usando o escribe el código.";
    }
    return "No pudimos abrir la cámara. Vuelve a intentar o escribe el código.";
}

function useTicketScanner(
    validate: (value: string) => ReturnType<typeof scanTicket>,
    video: RefObject<HTMLVideoElement | null>
) {
    const controls = useRef<IScannerControls | null>(null);
    const stream = useRef<MediaStream | null>(null);
    const generation = useRef(0);
    const cameraRequested = useRef(false);
    const running = useRef(false);

    const [camera, setCamera] = useState<CameraState>("idle");
    const [preparing, setPreparing] = useState(false);
    const [pending, setPending] = useState(false);
    const [error, setError] = useState<string>();
    const [result, setResult] = useState<Scan>();

    useEffect(
        () => {
            const element = video.current;
            return () => {
                // Invalidate any camera request still in flight when the scanner unmounts.
                // eslint-disable-next-line react-hooks/exhaustive-deps
                generation.current++;
                controls.current?.stop();
                stream.current?.getTracks().forEach((track) => track.stop());
                if (element) element.srcObject = null;
            };
        },
        [video]
    );

    function stop() {
        generation.current++;
        controls.current?.stop();
        controls.current = null;
        stream.current?.getTracks().forEach((track) => track.stop());
        stream.current = null;
        const element = video.current;
        // srcObject is an imperative DOM property on the camera preview.
        // eslint-disable-next-line react-hooks/immutability
        if (element) element.srcObject = null;
        setCamera("idle");
    }

    async function scan(value: string) {
        const code = value.trim();
        if (running.current) return;
        if (!code || code.length > 256) {
            stop();
            setResult(undefined);
            setError(
                code ? "El código supera los 256 caracteres." : "Ingresa el código de la entrada."
            );
            return;
        }
        running.current = true;
        stop();
        const attempt = generation.current;
        setError(undefined);
        setResult(undefined);
        setPending(true);
        try {
            const response = await validate(code);
            if (generation.current !== attempt) return;
            if (response.error) setError(response.error);
            if (response.data) {
                setResult(response.data);
                return true;
            }
        } catch {
            if (generation.current === attempt) {
                setError("No pudimos verificar el ingreso. Intenta con la misma entrada.");
            }
        } finally {
            running.current = false;
            if (generation.current === attempt) setPending(false);
        }
    }

    async function start() {
        const preview = video.current;
        if (!preview || cameraRequested.current || camera !== "idle" || running.current) return;
        if (!navigator.mediaDevices?.getUserMedia) {
            setResult(undefined);
            setError("La cámara está disponible en un sitio seguro. Puedes escribir el código.");
            return;
        }

        const attempt = ++generation.current;
        cameraRequested.current = true;
        setPreparing(true);
        setError(undefined);
        setResult(undefined);
        setCamera("permission");
        try {
            const media = await navigator.mediaDevices.getUserMedia({
                audio: false,
                video: { facingMode: { ideal: "environment" } },
            });
            if (generation.current !== attempt) {
                media.getTracks().forEach((track) => track.stop());
                return;
            }
            stream.current = media;
            setCamera("starting");
            const { BrowserQRCodeReader } = await import("@zxing/browser");
            if (generation.current !== attempt) return;
            const reader = new BrowserQRCodeReader();
            const session = await reader.decodeFromStream(media, preview, (code, _, scanner) => {
                if (code && generation.current === attempt) {
                    scanner.stop();
                    void scan(code.getText());
                }
            });
            if (generation.current !== attempt) {
                session.stop();
                return;
            }
            controls.current = session;
            setCamera("live");
        } catch (error) {
            if (generation.current !== attempt) return;
            stop();
            setError(cameraError(error));
        } finally {
            cameraRequested.current = false;
            setPreparing(false);
        }
    }

    return { camera, preparing, pending, error, result, start, stop, scan };
}

function ManualCode({
    onScan,
    pending,
}: {
    onScan: (value: string) => Promise<boolean | undefined>;
    pending: boolean;
}) {
    return (
        <form
            noValidate
            className="grid items-end gap-2 sm:grid-cols-[minmax(0,1fr)_auto]"
            onSubmit={(event) => {
                event.preventDefault();
                const form = event.currentTarget;
                const code = new FormData(form).get("qrCode");
                if (typeof code === "string") {
                    void onScan(code).then((received) => {
                        if (received) form.reset();
                    });
                }
            }}
        >
            <label className="block min-w-0 space-y-1.5 text-sm font-medium">
                Código de la entrada
                <Input
                    name="qrCode"
                    required
                    maxLength={256}
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    disabled={pending}
                    placeholder="Escribe o pega el código"
                    className="h-11 text-base"
                />
            </label>
            <Button type="submit" className="min-h-11" disabled={pending}>
                {pending && <Spinner aria-hidden="true" />}
                {pending ? "Validando…" : "Validar código"}
            </Button>
        </form>
    );
}

function ScanDetails({ result, timezone }: { result: Scan; timezone: string }) {
    return (
        <>
            {result.eventTitle && <p className="font-semibold">{result.eventTitle}</p>}
            {result.attendee && (
                <p>
                    {result.attendee.fullName} · {result.attendee.ticketTypeName}
                </p>
            )}
            {result.usedAt && (
                <p>
                    {result.status === "ALREADY_USED" ? "Ingreso anterior" : "Hora de ingreso"} ·{" "}
                    {displayDate(result.usedAt, timezone)}
                </p>
            )}
        </>
    );
}

export function Scanner({ eventId, timezone }: { eventId: number; timezone: string }) {
    const video = useRef<HTMLVideoElement>(null);
    const scanner = useTicketScanner((code) => scanTicket(eventId, code), video);
    const { camera, pending, error, result } = scanner;
    return (
        <section className="space-y-4">
            <div className="space-y-3 rounded-lg border border-rose-100 bg-rose-50/70 p-4">
                <video
                    ref={video}
                    muted
                    playsInline
                    hidden={camera === "idle"}
                    className="aspect-square max-h-80 w-full rounded-md bg-neutral-950 object-cover"
                    aria-label="Vista de la cámara"
                />
                <Button
                    type="button"
                    disabled={pending || (camera === "idle" && scanner.preparing)}
                    variant={camera === "idle" ? "default" : "outline"}
                    onClick={camera === "idle" ? scanner.start : scanner.stop}
                >
                    <Camera className="size-4" aria-hidden="true" />
                    {camera === "idle" ? "Escanear con cámara" : "Cerrar cámara"}
                </Button>
            </div>
            <ManualCode onScan={scanner.scan} pending={pending} />
            <div aria-live="polite" aria-atomic="true">
                {pending && <p>Verificando ingreso…</p>}
                {error && <JourneyNotice tone="error">{error}</JourneyNotice>}
                {result && (
                    <JourneyNotice
                        title={messages[result.status]}
                        tone={
                            result.status === "VALID"
                                ? "success"
                                : result.status === "ALREADY_USED"
                                  ? "warning"
                                  : "error"
                        }
                    >
                        <ScanDetails result={result} timezone={timezone} />
                    </JourneyNotice>
                )}
            </div>
        </section>
    );
}

export function FullScreenScanner({ backHref }: { backHref: string }) {
    const video = useRef<HTMLVideoElement>(null);
    const scanner = useTicketScanner(scanTicketByQr, video);
    const { camera, pending, error, result } = scanner;
    const [manual, setManual] = useState(false);
    const showCamera = camera === "live";
    const feedback = error || result;
    const valid = result?.status === "VALID";
    const alreadyUsed = result?.status === "ALREADY_USED";

    return (
        <main
            id="contenido-principal"
            tabIndex={-1}
            className="flex min-h-dvh flex-col bg-[#fcfbfb] text-neutral-950"
        >
            <header className="border-b border-neutral-200 bg-white pt-[env(safe-area-inset-top)]">
                <div className="mx-auto grid h-16 max-w-4xl grid-cols-[1fr_auto_1fr] items-center px-4 sm:px-6">
                    <Link
                        href={backHref}
                        aria-label="Volver al resumen"
                        className="hover:text-meevent-ink focus-visible:outline-meevent-ink inline-flex size-11 items-center justify-center gap-2 justify-self-start rounded-md text-neutral-700 hover:bg-rose-50 focus-visible:outline-2 sm:w-auto sm:px-3"
                    >
                        <ArrowLeft className="size-4" aria-hidden="true" />
                        <span className="hidden text-sm font-medium sm:inline">Resumen</span>
                    </Link>
                    <MeeventLogo className="text-meevent-primary h-auto w-28" />
                </div>
            </header>

            <div className="mx-auto flex w-full max-w-4xl grow flex-col gap-3 px-4 pt-4 pb-4 sm:gap-4 sm:px-6 sm:pt-6">
                <h1 className="flex items-center gap-2.5 text-xl font-semibold tracking-tight sm:text-2xl">
                    <span className="text-meevent-ink grid size-9 shrink-0 place-items-center rounded-lg bg-rose-50">
                        <ScanLine className="size-[1.125rem]" aria-hidden="true" />
                    </span>
                    Escanear QR
                </h1>

                <section
                    aria-label="Escáner de entradas"
                    className={`relative isolate grid flex-1 place-items-center overflow-hidden rounded-lg border px-5 py-6 sm:rounded-xl ${showCamera ? "border-neutral-900 bg-neutral-950" : "border-rose-100 bg-[radial-gradient(ellipse_at_center,var(--color-rose-50),white_72%)]"} ${manual ? "min-h-36" : "min-h-64 sm:min-h-80"}`}
                >
                    <video
                        ref={video}
                        muted
                        playsInline
                        aria-label="Vista de la cámara"
                        aria-hidden={!showCamera}
                        className={`absolute inset-0 -z-10 size-full object-cover ${showCamera ? "" : "opacity-0"}`}
                    />
                    {showCamera && (
                        <div aria-hidden="true" className="flex flex-col items-center gap-4">
                            <div className="relative aspect-square w-[min(68vw,42dvh,21rem)] rounded-lg shadow-[0_0_0_100vmax_rgba(10,6,12,0.45)] ring-1 ring-white/35">
                                <span className="absolute -top-px -left-px size-7 rounded-tl-lg border-t-[3px] border-l-[3px] border-white" />
                                <span className="absolute -top-px -right-px size-7 rounded-tr-lg border-t-[3px] border-r-[3px] border-white" />
                                <span className="absolute -bottom-px -left-px size-7 rounded-bl-lg border-b-[3px] border-l-[3px] border-white" />
                                <span className="absolute -right-px -bottom-px size-7 rounded-br-lg border-r-[3px] border-b-[3px] border-white" />
                                <span className="absolute inset-x-3 top-1/2 block h-px bg-rose-400" />
                            </div>
                            <p className="z-10 rounded-md bg-black/75 px-3 py-1.5 text-sm font-medium text-white">
                                Centra el QR en el marco
                            </p>
                        </div>
                    )}
                    <div
                        aria-live="polite"
                        aria-atomic="true"
                        className={showCamera ? "sr-only" : "w-full max-w-sm text-center"}
                    >
                        {showCamera ? (
                            <p>Cámara lista. Centra el QR en el marco.</p>
                        ) : camera === "permission" ? (
                            <div className="space-y-3">
                                <ShieldCheck
                                    className="text-meevent-ink mx-auto size-9"
                                    aria-hidden="true"
                                />
                                <p className="text-lg font-semibold">
                                    Permite el acceso a la cámara
                                </p>
                                <p className="text-sm text-neutral-600">
                                    En el aviso de tu navegador, elige «Permitir». La cámara se
                                    abrirá al aceptar.
                                </p>
                            </div>
                        ) : camera === "starting" || pending ? (
                            <div className="space-y-3">
                                <Spinner
                                    aria-hidden="true"
                                    className="text-meevent-ink mx-auto size-7"
                                />
                                <p>{pending ? "Verificando ingreso…" : "Abriendo cámara…"}</p>
                            </div>
                        ) : feedback ? (
                            <div className="space-y-3">
                                {valid ? (
                                    <CheckCircle2
                                        className="mx-auto size-10 text-emerald-700"
                                        aria-hidden="true"
                                    />
                                ) : (
                                    <CircleAlert
                                        className={`mx-auto size-10 ${alreadyUsed ? "text-amber-700" : "text-meevent-ink"}`}
                                        aria-hidden="true"
                                    />
                                )}
                                <p className="text-lg font-semibold">
                                    {error ??
                                        (result?.status === "INVALID"
                                            ? "No pudimos validar este código para tu cuenta"
                                            : result && messages[result.status])}
                                </p>
                                {result && (
                                    <div className="space-y-1 text-sm text-neutral-600">
                                        <ScanDetails result={result} timezone="America/Lima" />
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="space-y-3">
                                <span className="text-meevent-ink mx-auto grid size-16 place-items-center rounded-xl border border-rose-200 bg-white shadow-sm sm:size-20">
                                    {manual ? (
                                        <Keyboard className="size-7" aria-hidden="true" />
                                    ) : (
                                        <ScanLine className="size-8" aria-hidden="true" />
                                    )}
                                </span>
                                <p className="text-base font-medium">
                                    {manual
                                        ? "Ingresa el código de la entrada"
                                        : "Escanea el QR de la entrada"}
                                </p>
                            </div>
                        )}
                    </div>
                </section>
            </div>

            <footer className="border-t border-neutral-200 bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
                <div className="mx-auto grid w-full max-w-[51rem]">
                    <div
                        id="codigo-manual"
                        inert={!manual}
                        className={`grid motion-safe:transition-[grid-template-rows] motion-safe:duration-250 motion-safe:ease-out ${manual ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
                    >
                        <div className="min-h-0 overflow-hidden">
                            <div
                                className={`mb-3 rounded-lg border border-neutral-200 bg-neutral-50 p-3 motion-safe:transition-[translate,opacity] motion-safe:duration-250 motion-safe:ease-out ${manual ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"}`}
                            >
                                <ManualCode
                                    key={String(manual)}
                                    onScan={scanner.scan}
                                    pending={pending}
                                />
                            </div>
                        </div>
                    </div>
                    <div className="flex flex-col-reverse gap-1 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
                        <Button
                            type="button"
                            variant="ghost"
                            aria-expanded={manual}
                            aria-controls="codigo-manual"
                            disabled={pending}
                            className="hover:text-meevent-ink min-h-11 text-neutral-700 hover:bg-rose-50"
                            onClick={() => {
                                if (!manual && camera !== "idle") scanner.stop();
                                setManual(!manual);
                            }}
                        >
                            <Keyboard className="size-4" aria-hidden="true" />
                            {manual ? "Ocultar ingreso manual" : "Ingresar código"}
                        </Button>
                        {camera === "idle" ? (
                            <Button
                                type="button"
                                className="bg-meevent-ink hover:bg-meevent-ink/90 min-h-11 text-white"
                                disabled={pending || scanner.preparing}
                                onClick={() => {
                                    setManual(false);
                                    void scanner.start();
                                }}
                            >
                                <Camera className="size-5" aria-hidden="true" />
                                {result ? "Escanear otra entrada" : "Abrir cámara"}
                            </Button>
                        ) : (
                            <Button
                                type="button"
                                variant="outline"
                                onClick={scanner.stop}
                                className="min-h-11"
                            >
                                <VideoOff className="size-4" aria-hidden="true" />
                                {showCamera ? "Pausar cámara" : "Cancelar apertura"}
                            </Button>
                        )}
                    </div>
                </div>
            </footer>
        </main>
    );
}
