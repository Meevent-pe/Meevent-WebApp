"use client";

import { getImageProps } from "next/image";
import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import type { RegisterFormValues } from "@/features/auth/schemas/auth.schemas";
import { cn } from "@/shared/lib/utils";

export function AuthEventStories({
    heroSrc,
    heroAlt,
    audience = "ATTENDEE",
}: {
    heroSrc: string;
    heroAlt: string;
    audience?: RegisterFormValues["accountType"];
}) {
    const organizer = audience === "ORGANIZER";
    const stories = [
        {
            src: heroSrc,
            alt: heroAlt,
            caption: organizer
                ? "Publica tus eventos en Meevent"
                : "Tus entradas, en un solo lugar",
        },
        {
            src: "/auth/story-encuentros.webp",
            alt: "Auditorio iluminado para una conferencia de tecnología",
            caption: organizer ? "Configura precios y cupos" : "Explora charlas y encuentros",
            position: "object-[50%_53%]",
        },
        {
            src: "/auth/story-conciertos.webp",
            alt: "Público frente a un escenario iluminado bajo una lluvia de confeti",
            caption: organizer
                ? "Gestiona entradas y consulta tus ventas"
                : "Descubre conciertos y festivales",
            position: "object-[50%_45%]",
        },
    ];
    const [active, setActive] = useState(0);
    const [paused, setPaused] = useState(false);
    const frame = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (paused) return;
        const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
        const timer = window.setInterval(() => {
            const bounds = frame.current?.getBoundingClientRect();
            if (
                document.hidden ||
                reducedMotion.matches ||
                !bounds ||
                bounds.bottom <= 0 ||
                bounds.top >= window.innerHeight ||
                frame.current?.querySelector(":focus-visible")
            ) {
                return;
            }
            setActive((index) => (index + 1) % stories.length);
        }, 6000);
        return () => window.clearInterval(timer);
    }, [paused, stories.length]);

    return (
        <div
            ref={frame}
            aria-label="Experiencias en Meevent"
            className="relative isolate col-start-1 row-span-2 row-start-1 hidden overflow-hidden bg-[#291820] text-white lg:block"
        >
            {stories.map((story, index) => {
                const { props: image } = getImageProps({
                    src: story.src, alt: story.alt, fill: true, sizes: "58vw",
                    loading: index === 0 ? "eager" : "lazy",
                    fetchPriority: index === 0 ? "high" : "low",
                    className: cn("object-cover", story.position),
                });
                const { srcSet, sizes, ...fallback } = image;
                return (
                <div
                    key={story.src}
                    aria-hidden={active !== index}
                    data-active={active === index}
                    className="pointer-events-none absolute inset-0 opacity-0 data-[active=true]:opacity-100 motion-safe:transition-opacity motion-safe:duration-700"
                >
                    <picture>
                        <source media="(min-width: 1024px)" srcSet={srcSet} sizes={sizes} />
                        <img {...fallback} src="data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=" alt={story.alt} />
                    </picture>
                    <div className="absolute inset-0 bg-linear-to-t from-[#1f121b]/90 via-[#1f121b]/10 to-transparent" />
                    <p className="absolute inset-x-0 bottom-19 max-w-4xl px-10 text-4xl leading-tight font-semibold tracking-tight xl:text-5xl">
                        {story.caption}
                    </p>
                </div>
                );
            })}
            <div className="absolute inset-x-0 bottom-8 flex items-center px-9">
                {stories.map((story, index) => (
                    <button
                        type="button"
                        key={story.src}
                        aria-label={"Ver imagen " + (index + 1) + " · " + story.caption}
                        aria-current={active === index ? "true" : undefined}
                        onClick={() => {
                            setActive(index);
                            setPaused(true);
                        }}
                        className="group grid size-11 place-items-center rounded focus-visible:outline-2 focus-visible:outline-white"
                    >
                        <span
                            aria-hidden="true"
                            className="h-1 w-1.5 rounded-full bg-white/70 group-aria-[current=true]:w-4 group-aria-[current=true]:bg-white motion-safe:transition-[width]"
                        />
                    </button>
                ))}
                <button
                    type="button"
                    onClick={() => setPaused(!paused)}
                    aria-label={paused ? "Reanudar imágenes" : "Pausar imágenes"}
                    className="ml-auto grid size-11 place-items-center rounded-full bg-black/40 focus-visible:outline-2 focus-visible:outline-white motion-reduce:hidden"
                >
                    {paused ? (
                        <Play className="size-3.5" aria-hidden="true" />
                    ) : (
                        <Pause className="size-3.5" aria-hidden="true" />
                    )}
                </button>
            </div>
        </div>
    );
}
