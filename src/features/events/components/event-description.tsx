"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/shared/lib/utils";

export function EventDescription({ description }: { description: string }) {
    const [open, setOpen] = useState(false);
    const id = useId();
    const text = useRef<HTMLParagraphElement>(null);
    const [height, setHeight] = useState(0);
    const expandable =
        height > 0 ? height > 84 : description.length > 320 || description.split("\n").length > 4;
    useEffect(() => {
        const element = text.current;
        if (!element) return;
        const observer = new ResizeObserver(() => setHeight(element.scrollHeight));
        observer.observe(element);
        return () => observer.disconnect();
    }, []);
    return (
        <div className="max-w-[68ch] min-w-0">
            <div
                id={id}
                style={
                    expandable
                        ? { maxHeight: open ? (height || 3200) + "px" : "5.25rem" }
                        : undefined
                }
                className={cn(
                    "relative overflow-hidden leading-7 wrap-anywhere whitespace-pre-wrap text-neutral-700 motion-safe:transition-[max-height] motion-safe:duration-300"
                )}
            >
                <p ref={text}>{description}</p>
                {expandable && !open && (
                    <span
                        aria-hidden="true"
                        className="from-background pointer-events-none absolute inset-x-0 bottom-0 h-5 bg-linear-to-t to-transparent"
                    />
                )}
            </div>
            {expandable && (
                <button
                    type="button"
                    aria-controls={id}
                    aria-expanded={open}
                    onClick={() => setOpen(!open)}
                    className="text-meevent-ink flex min-h-10 items-center gap-1 text-sm font-semibold"
                >
                    {open ? "Leer menos" : "Leer más"}
                    <ChevronDown
                        className={cn(
                            "size-4 motion-safe:transition-transform",
                            open && "rotate-180"
                        )}
                        aria-hidden="true"
                    />
                </button>
            )}
        </div>
    );
}
