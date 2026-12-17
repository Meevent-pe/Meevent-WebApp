"use client";

import { Crop, ImagePlus, Info, Trash2, UploadCloud } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { EventBannerEditor, type BannerAdjustment } from "./event-banner-editor";
import {
    EVENT_IMAGE_FORMATS,
    type EventImageFormat,
} from "@/features/events/constants/event-banner.constants";
import { validateEventBannerSource } from "@/features/events/lib/event-banner-validation";
import { Button } from "@/shared/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/components/ui/popover";
import { Spinner } from "@/shared/components/ui/spinner";
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/shared/components/ui/tooltip";
import { trustedCloudinaryImage } from "@/shared/lib/cloudinary-image";
import { cn } from "@/shared/lib/utils";

interface EventBannerFieldProps {
    heading: ReactNode;
    format?: EventImageFormat;
    onRemoveSaved?(): void;
    file: File | null;
    currentUrl?: string | null;
    error?: string;
    disabled?: boolean;
    onChange(file: File | null): void;
    onError(message: string | null): void;
}

interface EditorSource {
    file: File;
    url: string;
    initial?: BannerAdjustment;
    fromEdit: boolean;
}

interface AppliedCrop {
    file: File;
    source: File;
    adjustment: BannerAdjustment;
}

export function EventBannerField({
    heading,
    format = "banner",
    onRemoveSaved,
    file,
    currentUrl,
    error,
    disabled,
    onChange,
    onError,
}: EventBannerFieldProps) {
    const square = format === "square";
    const { aspect, minSize } = EVENT_IMAGE_FORMATS[format];
    const inputId = square ? "eventSquareImage" : "eventBanner";
    const imageLabel = square ? "Imagen cuadrada" : "Portada panorámica";
    const inputRef = useRef<HTMLInputElement>(null);
    const selectTrigger = useRef<HTMLButtonElement>(null);
    const editTrigger = useRef<HTMLButtonElement>(null);
    const [editor, setEditor] = useState<EditorSource>();
    const [applied, setApplied] = useState<AppliedCrop>();
    const [checking, setChecking] = useState(false);
    const [loadingSavedImage, setLoadingSavedImage] = useState(false);
    const [helpOpen, setHelpOpen] = useState(false);
    const [helpHovered, setHelpHovered] = useState(false);
    const [dragging, setDragging] = useState(false);
    const [selectionError, setSelectionError] = useState<string>();
    const currentCrop = applied?.file === file ? applied : undefined;
    const hasPreview = Boolean(file || currentUrl);
    const message = selectionError ?? error;
    const unavailable = disabled || checking || loadingSavedImage || Boolean(editor);
    const savedImageUrl = trustedCloudinaryImage(currentUrl ?? null);
    const removalHint = "Para cambiar una portada guardada, reemplázala con otra imagen.";
    const requirements = `JPEG, PNG o WebP, hasta 5 MB. El recorte ${square ? "1:1" : "2:1"} debe medir al menos ${minSize}.`;

    useEffect(() => {
        const url = editor?.url;
        return () => {
            if (url) URL.revokeObjectURL(url);
        };
    }, [editor]);

    const localPreviewRef = useCallback(
        (image: HTMLImageElement | null) => {
            if (!image || !file) return;
            const url = URL.createObjectURL(file);
            image.src = url;
            return () => URL.revokeObjectURL(url);
        },
        [file]
    );

    function openEditor(source: File, fromEdit: boolean, initial?: BannerAdjustment) {
        setSelectionError(undefined);
        setEditor({ file: source, url: URL.createObjectURL(source), fromEdit, initial });
    }

    async function selectFile(candidate: File | undefined) {
        if (!candidate || unavailable) return;

        setSelectionError(undefined);
        setChecking(true);
        try {
            await validateEventBannerSource(candidate, format);
            openEditor(candidate, false);
        } catch (reason) {
            setSelectionError(
                reason instanceof Error ? reason.message : "El banner seleccionado no es válido."
            );
        } finally {
            setChecking(false);
        }
    }

    async function editImage() {
        if (unavailable) return;
        if (file) {
            openEditor(currentCrop?.source ?? file, true, currentCrop?.adjustment);
            return;
        }
        if (!savedImageUrl) return;

        setSelectionError(undefined);
        setLoadingSavedImage(true);
        try {
            const response = await fetch(savedImageUrl, { credentials: "omit", redirect: "error" });
            if (!response.ok) throw new Error();
            const image = await response.blob();
            const source = new File([image], "portada", { type: image.type });
            await validateEventBannerSource(source, format);
            openEditor(source, true);
        } catch {
            setSelectionError(
                "No se pudo abrir la portada en el editor. Intenta cambiar la imagen."
            );
        } finally {
            setLoadingSavedImage(false);
        }
    }

    function clearFile() {
        setApplied(undefined);
        setSelectionError(undefined);
        if (file) onChange(null);
        else onRemoveSaved?.();
        onError(null);
        requestAnimationFrame(() => selectTrigger.current?.focus());
    }

    return (
        <section
            className={cn(
                "grid w-full min-w-0 gap-2 @xl:row-span-2 @xl:grid-rows-subgrid",
                square ? "max-w-56 @xl:max-w-none" : "max-w-md @xl:max-w-none"
            )}
        >
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-1">
                {heading}
                <TooltipProvider>
                    <Popover
                        open={helpOpen}
                        onOpenChange={(open) => {
                            setHelpOpen(open);
                            if (open) setHelpHovered(false);
                        }}
                    >
                        <Tooltip open={helpHovered && !helpOpen} onOpenChange={setHelpHovered}>
                            <TooltipTrigger asChild>
                                <PopoverTrigger asChild>
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        className="size-8 rounded-sm p-0 text-neutral-500"
                                        aria-label={`Requisitos de ${imageLabel.toLowerCase()}`}
                                    >
                                        <Info className="size-4" aria-hidden="true" />
                                    </Button>
                                </PopoverTrigger>
                            </TooltipTrigger>
                            <TooltipContent className="max-w-64">{requirements}</TooltipContent>
                        </Tooltip>
                        <PopoverContent
                            align="end"
                            className="max-w-[calc(100vw-2rem)] gap-2 rounded-sm text-sm"
                        >
                            <p className="font-semibold">Requisitos de la portada</p>
                            <p className="text-neutral-600">{requirements}</p>
                            {currentUrl && !onRemoveSaved && (
                                <p className="text-neutral-600">{removalHint}</p>
                            )}
                        </PopoverContent>
                    </Popover>
                </TooltipProvider>
            </div>
            <input
                ref={inputRef}
                id={inputId}
                type="file"
                accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                className="sr-only"
                aria-label={imageLabel}
                tabIndex={-1}
                aria-describedby={message ? `${inputId}-error` : undefined}
                disabled={unavailable}
                onChange={(event) => {
                    const candidate = event.currentTarget.files?.[0];
                    event.currentTarget.value = "";
                    void selectFile(candidate);
                }}
            />

            <div className="space-y-2 self-start">
                <div
                    className={cn(
                        "overflow-hidden rounded-md border border-neutral-200 bg-neutral-50",
                        !hasPreview && "border-dashed border-neutral-300",
                        message && "outline outline-red-400",
                        dragging && "border-meevent-ink bg-rose-50"
                    )}
                    onDragOver={(event) => {
                        if (!event.dataTransfer.types.includes("Files")) return;
                        event.preventDefault();
                        if (!unavailable) setDragging(true);
                    }}
                    onDragLeave={(event) => {
                        if (
                            !(event.relatedTarget instanceof Node) ||
                            !event.currentTarget.contains(event.relatedTarget)
                        ) {
                            setDragging(false);
                        }
                    }}
                    onDrop={(event) => {
                        event.preventDefault();
                        setDragging(false);
                        void selectFile(event.dataTransfer.files[0]);
                    }}
                >
                    <div
                        className="relative w-full overflow-hidden"
                        style={{ aspectRatio: aspect }}
                    >
                        {hasPreview ? (
                            file ? (
                                // Local File previews use a blob URL attached to this image node.
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                    ref={localPreviewRef}
                                    alt={imageLabel}
                                    className="absolute inset-0 size-full object-cover"
                                />
                            ) : currentUrl ? (
                                <Image
                                    src={currentUrl}
                                    alt={imageLabel}
                                    fill
                                    unoptimized
                                    className="object-cover"
                                />
                            ) : null
                        ) : (
                            <button
                                ref={selectTrigger}
                                type="button"
                                className="focus-visible:outline-meevent-ink absolute inset-0 flex flex-col items-center justify-center gap-1.5 px-2 py-2 text-center text-sm text-neutral-600 transition-colors hover:bg-rose-50/70 focus-visible:outline-2 focus-visible:-outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                                aria-describedby={message ? `${inputId}-error` : undefined}
                                aria-haspopup="dialog"
                                aria-busy={checking}
                                onClick={() => inputRef.current?.click()}
                                disabled={unavailable}
                            >
                                <span className="text-meevent-ink grid size-8 place-items-center rounded-sm bg-rose-100">
                                    {checking ? (
                                        <Spinner aria-hidden="true" />
                                    ) : (
                                        <UploadCloud className="size-5" aria-hidden="true" />
                                    )}
                                </span>
                                <span className="text-xs font-semibold text-neutral-900 sm:text-sm">
                                    {checking
                                        ? "Preparando imagen…"
                                        : square
                                          ? "Seleccionar imagen cuadrada"
                                          : "Seleccionar banner"}
                                </span>
                                {!square && (
                                    <span className="hidden text-xs sm:block">
                                        También puedes arrastrar la imagen aquí.
                                    </span>
                                )}
                            </button>
                        )}
                    </div>
                    {hasPreview && (
                        <div
                            className="flex flex-wrap items-center gap-1 border-t border-neutral-200 bg-white px-1.5 py-1"
                            role="group"
                            aria-label={`Acciones de ${imageLabel.toLowerCase()}`}
                        >
                            <Button
                                ref={editTrigger}
                                size="sm"
                                variant="ghost"
                                className="h-8 gap-1.5 rounded-sm px-2 text-xs text-neutral-700"
                                aria-busy={loadingSavedImage}
                                disabled={unavailable || (!file && !savedImageUrl)}
                                onClick={() => void editImage()}
                            >
                                {loadingSavedImage ? (
                                    <Spinner aria-hidden="true" />
                                ) : (
                                    <Crop className="size-3.5" aria-hidden="true" />
                                )}
                                Editar
                            </Button>
                            <Button
                                ref={selectTrigger}
                                size="sm"
                                variant="ghost"
                                className="h-8 gap-1.5 rounded-sm px-2 text-xs text-neutral-700"
                                disabled={unavailable}
                                onClick={() => inputRef.current?.click()}
                            >
                                <ImagePlus className="size-3.5" aria-hidden="true" /> Cambiar
                            </Button>
                            <span
                                className="ml-auto"
                                title={!file && !onRemoveSaved ? removalHint : undefined}
                            >
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-8 gap-1.5 rounded-sm px-2 text-xs text-neutral-600 hover:bg-red-50 hover:text-red-800"
                                    aria-label={
                                        file
                                            ? "Quitar imagen sin guardar"
                                            : "Quitar portada guardada"
                                    }
                                    disabled={unavailable || (!file && !onRemoveSaved)}
                                    onClick={clearFile}
                                >
                                    <Trash2 className="size-3.5" aria-hidden="true" /> Quitar
                                </Button>
                            </span>
                        </div>
                    )}
                </div>
                {message && (
                    <p id={`${inputId}-error`} className="text-xs text-red-700" role="alert">
                        {message}
                    </p>
                )}
            </div>

            {editor && (
                <EventBannerEditor
                    format={format}
                    file={editor.file}
                    url={editor.url}
                    initial={editor.initial}
                    returnFocus={editor.fromEdit ? editTrigger : selectTrigger}
                    onClose={() => setEditor(undefined)}
                    onApply={(cropped, adjustment) => {
                        setApplied({
                            file: cropped,
                            source: editor.file,
                            adjustment,
                        });
                        setEditor(undefined);
                        onChange(cropped);
                        onError(null);
                    }}
                />
            )}
        </section>
    );
}
