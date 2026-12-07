"use client";

import { Maximize2, Monitor, Smartphone, Tablet, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";
import styles from "./event-preview-devices.module.css";

const devices = {
    desktop: { label: "Computadora", width: 1440, icon: Monitor },
    tablet: { label: "Tablet", width: 768, icon: Tablet },
    mobile: { label: "Móvil", width: 390, icon: Smartphone },
};
type PreviewDevice = keyof typeof devices;

function usePreviewWidth() {
    const [available, setAvailable] = useState(0);
    const stage = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const element = stage.current;
        if (!element) return;
        const observer = new ResizeObserver(([entry]) => {
            if (entry?.contentRect.width) setAvailable(entry.contentRect.width);
        });
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    return { available, stage };
}

function PreviewFrame({
    id,
    device,
    expanded = false,
}: {
    id: number;
    device: PreviewDevice;
    expanded?: boolean;
}) {
    const { width, label } = devices[device];
    const { available, stage } = usePreviewWidth();
    const scale = Math.min(1, Math.max(1, available) / width);

    return (
        <div
            className={cn(
                "mx-auto w-full min-w-0",
                expanded
                    ? "flex h-full min-h-0 flex-col overflow-hidden rounded-lg border-2 border-neutral-800 bg-white"
                    : styles.device
            )}
            data-device={device}
            style={expanded ? { maxWidth: width + 4 } : undefined}
        >
            <div
                ref={stage}
                className={cn(
                    "relative overflow-hidden bg-white",
                    expanded ? "min-h-0 flex-1" : styles.screen
                )}
            >
                {available > 0 && (
                    <iframe
                        title={`Previsualización en ${label.toLowerCase()}`}
                        src={`/previsualizacion/eventos/${id}`}
                        sandbox="allow-same-origin"
                        loading={expanded ? "eager" : "lazy"}
                        tabIndex={expanded ? undefined : -1}
                        aria-hidden={expanded ? undefined : true}
                        className={cn(
                            "absolute inset-0 origin-top-left border-0",
                            !expanded && "pointer-events-none"
                        )}
                        style={{
                            width,
                            height: `${100 / scale}%`,
                            transform: `scale(${scale})`,
                        }}
                    />
                )}
            </div>
        </div>
    );
}

function ExpandedPreview({ id, device }: { id: number; device: PreviewDevice }) {
    return (
        <Dialog.Portal>
            <Dialog.Overlay className="motion-safe:data-[state=open]:animate-in motion-safe:data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/50" />
            <Dialog.Content
                aria-describedby={undefined}
                className="bg-background motion-safe:data-[state=open]:animate-in motion-safe:data-[state=open]:fade-in-0 fixed inset-0 z-50 flex min-h-0 flex-col overflow-hidden shadow-xl sm:inset-4 sm:rounded-xl"
            >
                <div className="flex shrink-0 items-center justify-between gap-3 border-b px-3 py-2 sm:px-4">
                    <Dialog.Title className="min-w-0 text-sm font-semibold sm:text-base">
                        Previsualización · {devices[device].label}
                    </Dialog.Title>
                    <Dialog.Close asChild>
                        <Button size="sm" variant="outline">
                            <X className="size-4" aria-hidden="true" /> Cerrar
                        </Button>
                    </Dialog.Close>
                </div>
                <div className="min-h-0 flex-1 bg-neutral-100 p-2 sm:p-4">
                    <PreviewFrame id={id} device={device} expanded />
                </div>
            </Dialog.Content>
        </Dialog.Portal>
    );
}

export function EventPreviewDevices({ id }: { id: number }) {
    return (
        <section aria-label="Previsualización del evento" className="@container">
            <div className="grid gap-3 @xl:grid-cols-2 @4xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)_minmax(0,0.85fr)] @4xl:gap-4">
                {(Object.keys(devices) as PreviewDevice[]).map((device) => {
                    const { label, icon: Icon } = devices[device];
                    return (
                        <section
                            key={device}
                            aria-label={label}
                            className={cn(
                                "flex min-w-0 flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white",
                                device === "desktop" && "@xl:col-span-2 @4xl:col-span-1"
                            )}
                        >
                            <Dialog.Root>
                                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 border-b border-neutral-200 px-3 py-2.5 @4xl:px-4">
                                    <h2 className="flex items-center gap-2 text-sm font-semibold text-neutral-950">
                                        <Icon
                                            className="text-meevent-ink size-4 shrink-0"
                                            aria-hidden="true"
                                        />
                                        {label}
                                    </h2>
                                    <Dialog.Trigger asChild>
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            className="h-8 gap-1.5 px-2 text-xs text-neutral-700"
                                            aria-label={`Ver completo en ${label.toLowerCase()}`}
                                        >
                                            <Maximize2 className="size-3.5" aria-hidden="true" />{" "}
                                            Ver completo
                                        </Button>
                                    </Dialog.Trigger>
                                </div>
                                <div className={styles.display} data-device={device}>
                                    <PreviewFrame id={id} device={device} />
                                </div>
                                <ExpandedPreview id={id} device={device} />
                            </Dialog.Root>
                        </section>
                    );
                })}
            </div>
        </section>
    );
}
