"use client";

import { RotateCcw, RotateCw, ScanLine } from "lucide-react";
import { Dialog } from "radix-ui";
import { useRef, useState, type RefObject } from "react";
import Cropper, { type Area } from "react-easy-crop";
import "react-easy-crop/react-easy-crop.css";

import {
    EVENT_IMAGE_FORMATS,
    type EventImageFormat,
} from "@/features/events/constants/event-banner.constants";
import { bannerOutputWidth, exportBannerCrop } from "@/features/events/lib/event-banner-crop";
import { Button } from "@/shared/components/ui/button";
import { Spinner } from "@/shared/components/ui/spinner";

export interface BannerAdjustment {
    rotation: number;
    area: Area;
}

interface EventBannerEditorProps {
    file: File;
    url: string;
    initial?: BannerAdjustment;
    format: EventImageFormat;
    returnFocus: RefObject<HTMLButtonElement | null>;
    onClose(): void;
    onApply(file: File, adjustment: BannerAdjustment): void;
}

const center = { x: 0, y: 0 };
export function EventBannerEditor({
    file,
    url,
    initial,
    format,
    returnFocus,
    onClose,
    onApply,
}: EventBannerEditorProps) {
    const imageRef = useRef<RefObject<HTMLImageElement | null> | null>(null);
    const [crop, setCrop] = useState(center);
    const [zoom, setZoom] = useState(1);
    const [rotation, setRotation] = useState(initial?.rotation ?? 0);
    const [selection, setSelection] = useState<{ percentages: Area; pixels: Area }>();
    const [pending, setPending] = useState(false);
    const [error, setError] = useState<string>();
    const { aspect, minWidth } = EVENT_IMAGE_FORMATS[format];
    const outputWidth = selection ? bannerOutputWidth(selection.pixels, format) : 0;

    const cropWarning =
        selection && selection.pixels.width < minWidth
            ? "La imagen se ampliará. Puede perder algo de nitidez."
            : undefined;

    function reset() {
        setCrop(center);
        setZoom(1);
        setRotation(0);
        setError(undefined);
    }

    function rotate(by: number) {
        setCrop(center);
        setZoom(1);
        setRotation((current) => (current + by + 360) % 360);
        setError(undefined);
    }

    async function apply() {
        const image = imageRef.current?.current;
        if (!selection || !image || pending || !outputWidth) return;
        setPending(true);
        setError(undefined);
        try {
            const cropped = await exportBannerCrop(
                image,
                selection.pixels,
                rotation,
                file.name,
                format
            );
            onApply(cropped, { rotation, area: selection.percentages });
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : "No se pudo aplicar el recorte.");
            setPending(false);
        }
    }

    return (
        <Dialog.Root
            open
            onOpenChange={(open) => {
                if (!open && !pending) onClose();
            }}
        >
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-50 bg-neutral-950/60" />
                <Dialog.Content
                    className="fixed top-1/2 left-1/2 z-50 grid max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] max-w-2xl -translate-1/2 grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden rounded-md bg-white shadow-xl outline-none sm:max-h-[calc(100dvh-2rem)] sm:w-[calc(100%-2rem)]"
                    onCloseAutoFocus={(event) => {
                        event.preventDefault();
                        returnFocus.current?.focus();
                    }}
                    onPointerDownOutside={(event) => event.preventDefault()}
                >
                    <header className="space-y-1 border-b border-neutral-200 px-4 py-3 sm:px-6 sm:py-4">
                        <Dialog.Title className="text-base font-semibold tracking-tight">
                            Recortar portada
                        </Dialog.Title>
                        <Dialog.Description className="text-xs text-neutral-600">
                            Arrastra la imagen o usa las flechas para ajustarla al marco.
                        </Dialog.Description>
                    </header>

                    <div className="min-h-0 space-y-3 overflow-y-auto p-4 sm:px-6">
                        <div
                            inert={pending}
                            className="relative h-[clamp(10rem,43dvh,22rem)] overflow-hidden rounded-sm bg-neutral-950"
                        >
                            <Cropper
                                image={url}
                                crop={crop}
                                zoom={zoom}
                                rotation={rotation}
                                aspect={aspect}
                                initialCroppedAreaPercentages={initial?.area}
                                maxZoom={3}
                                zoomWithScroll={false}
                                disableAutomaticStylesInjection
                                onCropChange={setCrop}
                                onZoomChange={setZoom}
                                onCropAreaChange={(percentages, pixels) =>
                                    setSelection({ percentages, pixels })
                                }
                                setImageRef={(ref) => {
                                    imageRef.current = ref;
                                }}
                                cropperProps={{
                                    role: "group",
                                    "aria-label": "Área de recorte de la imagen",
                                }}
                                mediaProps={{ alt: "" }}
                                classes={{
                                    cropAreaClassName:
                                        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-300",
                                }}
                            />
                        </div>
                        <fieldset
                            disabled={pending}
                            className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2"
                        >
                            <div className="flex flex-wrap items-center gap-1">
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="size-8 p-0"
                                    aria-label="Girar 90° a la izquierda"
                                    title="Girar a la izquierda"
                                    onClick={() => rotate(-90)}
                                >
                                    <RotateCcw className="size-4" aria-hidden="true" />
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="size-8 p-0"
                                    aria-label="Girar 90° a la derecha"
                                    title="Girar a la derecha"
                                    onClick={() => rotate(90)}
                                >
                                    <RotateCw className="size-4" aria-hidden="true" />
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 gap-1.5 px-2 text-xs"
                                    onClick={reset}
                                >
                                    <ScanLine className="size-3.5" aria-hidden="true" />
                                    Restablecer
                                </Button>
                            </div>
                            <label className="flex min-w-44 flex-1 items-center gap-2 text-xs font-medium">
                                Zoom
                                <input
                                    type="range"
                                    min={1}
                                    max={3}
                                    step={0.01}
                                    value={zoom}
                                    onChange={(event) => setZoom(event.currentTarget.valueAsNumber)}
                                    className="accent-meevent-ink min-h-8 min-w-0 flex-1"
                                />
                                <span
                                    aria-hidden="true"
                                    className="w-11 text-right text-xs text-neutral-600 tabular-nums"
                                >
                                    {Math.round(zoom * 100)}%
                                </span>
                            </label>
                        </fieldset>
                    </div>

                    <footer className="grid gap-2 border-t border-neutral-200 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:px-6">
                        {(error || cropWarning) && (
                            <p
                                role="status"
                                className={
                                    error ? "text-xs text-red-700" : "text-xs text-neutral-600"
                                }
                            >
                                {error ?? cropWarning}
                            </p>
                        )}
                        <div className="flex justify-end gap-2 sm:col-start-2">
                            <Dialog.Close asChild>
                                <Button variant="outline" disabled={pending}>
                                    Cancelar
                                </Button>
                            </Dialog.Close>
                            <Button
                                className="bg-meevent-ink hover:bg-meevent-ink/90"
                                disabled={pending || !outputWidth}
                                onClick={() => void apply()}
                            >
                                {pending && <Spinner aria-hidden="true" />}
                                {pending ? "Aplicando…" : "Aplicar recorte"}
                            </Button>
                        </div>
                    </footer>
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
