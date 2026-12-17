"use client";

import { Check, Copy, Facebook, MessageCircle, Share2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/components/ui/popover";

export function EventShare({ slug, title }: { slug: string; title: string }) {
    const [message, setMessage] = useState("");
    const url = "https://www.meevent.com.pe/eventos/" + encodeURIComponent(slug);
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
        <Popover onOpenChange={() => setMessage("")}>
            <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className="text-meevent-ink border-rose-200">
                    <Share2 className="size-4" aria-hidden="true" /> Compartir
                </Button>
            </PopoverTrigger>
            <PopoverContent align="end" aria-label="Compartir evento" className="z-40 w-72">
                <ul className="space-y-1">
                    {links.map(({ name, Icon, href }) => (
                        <li key={name}>
                            <a
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-2 rounded px-2 py-2 text-sm hover:bg-rose-50"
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
            </PopoverContent>
        </Popover>
    );
}
