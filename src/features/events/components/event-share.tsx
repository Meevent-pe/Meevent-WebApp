"use client";

import { Check, Copy, Facebook, MessageCircle, Share2 } from "lucide-react";
import Image from "next/image";
import { Dialog } from "radix-ui";
import { useState } from "react";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { siteUrl } from "@/shared/lib/site-url";

export function EventShare({
    slug,
    title,
    image,
    date,
}: {
    slug: string;
    title: string;
    image?: string | null;
    date?: string | null;
}) {
    const [message, setMessage] = useState("");
    const url = siteUrl("/eventos/" + encodeURIComponent(slug));
    const links = [
        {
            name: "WhatsApp",
            Icon: MessageCircle,
            href: "https://wa.me/?" + new URLSearchParams({ text: title + " " + url }),
        },
        {
            name: "Facebook",
            Icon: Facebook,
            href: "https://www.facebook.com/sharer/sharer.php?" + new URLSearchParams({ u: url }),
        },
        {
            name: "X",
            Icon: null,
            href: "https://x.com/intent/tweet?" + new URLSearchParams({ text: title, url }),
        },
    ];
    return (
        <Dialog.Root onOpenChange={() => setMessage("")}>
            <Dialog.Trigger asChild>
                <Button
                    aria-label="Compartir evento"
                    variant="outline"
                    size="sm"
                    className="text-meevent-ink shrink-0 border-rose-200 max-sm:size-10 max-sm:p-0"
                >
                    <Share2 className="size-4" aria-hidden="true" />{" "}
                    <span className="hidden sm:inline">Compartir</span>
                </Button>
            </Dialog.Trigger>
            <Dialog.Portal>
                <Dialog.Overlay className="data-[state=open]:animate-in data-[state=closed]:animate-out fade-in fade-out fixed inset-0 z-50 bg-black/45" />
                <Dialog.Content className="motion-safe:data-[state=open]:animate-in motion-safe:data-[state=closed]:animate-out fade-in fade-out zoom-in-95 zoom-out-95 fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-lg border bg-white p-5 shadow-xl">
                    <div className="mb-4 flex items-center justify-between gap-2">
                        <Dialog.Title className="text-lg font-semibold">
                            Compartir evento
                        </Dialog.Title>
                        <Dialog.Close className="text-sm text-neutral-600 hover:underline">
                            Cerrar
                        </Dialog.Close>
                    </div>
                    <Dialog.Description className="sr-only">
                        Comparte la ficha del evento por redes o copia su enlace.
                    </Dialog.Description>
                    <div className="overflow-hidden rounded-lg border bg-neutral-50">
                        {image && (
                            <div className="relative aspect-[2/1]">
                                <Image
                                    src={image}
                                    alt=""
                                    fill
                                    sizes="400px"
                                    className="object-cover"
                                />
                            </div>
                        )}
                        <div className="space-y-1 p-3">
                            <p className="font-semibold">{title}</p>
                            {date && <p className="text-xs text-neutral-600">{date}</p>}
                            <p className="text-xs text-neutral-500">meevent.com.pe</p>
                        </div>
                    </div>
                    <ul className="mt-4 grid grid-cols-3 gap-2">
                        {links.map(({ name, Icon, href }) => (
                            <li key={name}>
                                <a
                                    href={href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex flex-col items-center justify-center gap-2 rounded-md border px-2 py-3 text-xs font-medium hover:bg-rose-50"
                                >
                                    {Icon ? (
                                        <Icon className="size-4" aria-hidden="true" />
                                    ) : (
                                        <span aria-hidden="true" className="w-4 text-center">
                                            𝕏
                                        </span>
                                    )}
                                    {name}
                                </a>
                            </li>
                        ))}
                    </ul>
                    <div className="mt-2 flex gap-1.5 border-t border-neutral-100 pt-2">
                        <Input
                            readOnly
                            value={url}
                            aria-label="Enlace del evento"
                            onFocus={(event) => event.currentTarget.select()}
                            className="h-9 min-w-0 text-xs"
                        />
                        <Button
                            variant="outline"
                            size="sm"
                            className="px-2"
                            aria-label="Copiar enlace"
                            onClick={async () => {
                                try {
                                    await navigator.clipboard.writeText(url);
                                    setMessage("Enlace copiado");
                                } catch {
                                    setMessage("Puedes seleccionar y copiar el enlace.");
                                }
                            }}
                        >
                            {message === "Enlace copiado" ? (
                                <Check className="size-4" />
                            ) : (
                                <Copy className="size-4" />
                            )}
                        </Button>
                    </div>
                    {message && (
                        <p role="status" className="mt-2 text-xs text-neutral-600">
                            {message}
                        </p>
                    )}
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
