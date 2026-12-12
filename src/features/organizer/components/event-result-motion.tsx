"use client";

import { motion, useInView, useReducedMotion } from "motion/react";
import { useId, useRef, type ReactNode } from "react";
import { cn } from "@/shared/lib/utils";

const ease = [0.22, 1, 0.36, 1] as const;
const viewport = { once: true, amount: 0.35 } as const;

export function ResultAmount({ children }: { children: ReactNode }) {
    const reduced = useReducedMotion();

    return (
        <motion.span
            className="inline-block max-w-full"
            initial={reduced ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduced ? 0 : 0.36, ease }}
        >
            {children}
        </motion.span>
    );
}

export function ResultBarFill({
    children,
    className,
    width = 100,
}: {
    children?: ReactNode;
    className?: string;
    width?: number;
}) {
    const reduced = useReducedMotion();
    const track = useRef<HTMLDivElement>(null);
    const inView = useInView(track, viewport);

    return (
        <div ref={track} className="h-full" style={{ width: `${width}%` }}>
            <motion.div
                className={cn("h-full origin-left", className)}
                initial={reduced ? false : { scaleX: 0 }}
                animate={{ scaleX: reduced || inView ? 1 : 0 }}
                transition={{ duration: reduced ? 0 : 0.65, ease }}
            >
                {children}
            </motion.div>
        </div>
    );
}

export function ResultDonut({
    segments,
    value,
    label,
}: {
    segments: { share: number; color: string }[];
    value: string;
    label: string;
}) {
    const mask = useId();
    const reduced = useReducedMotion();
    const chart = useRef<HTMLDivElement>(null);
    const inView = useInView(chart, viewport);
    const circle = { cx: 50, cy: 50, r: 44 };

    return (
        <div ref={chart} className="relative grid size-24 shrink-0 place-items-center sm:size-28">
            <svg
                aria-hidden="true"
                viewBox="0 0 100 100"
                className="absolute inset-0 size-full"
                fill="none"
            >
                <defs>
                    <mask id={mask} x="0" y="0" width="100" height="100" maskUnits="userSpaceOnUse">
                        <motion.circle
                            {...circle}
                            stroke="white"
                            strokeWidth="12"
                            transform="rotate(-90 50 50)"
                            initial={reduced ? false : { pathLength: 0 }}
                            animate={{ pathLength: reduced || inView ? 1 : 0 }}
                            transition={{ duration: reduced ? 0 : 0.85, ease }}
                        />
                    </mask>
                </defs>
                <circle {...circle} stroke="var(--color-neutral-200)" strokeWidth="10" />
                <g mask={`url(#${mask})`} transform="rotate(-90 50 50)">
                    {segments.map(({ share, color }, index) => {
                        if (share <= 0) return null;
                        const offset = segments
                            .slice(0, index)
                            .reduce((sum, segment) => sum + segment.share, 0);
                        return (
                            <circle
                                key={color}
                                {...circle}
                                pathLength={100}
                                stroke={color}
                                strokeWidth="10"
                                strokeDasharray={`${share} ${100 - share}`}
                                strokeDashoffset={-offset}
                            />
                        );
                    })}
                </g>
            </svg>
            <div className="relative text-center">
                <span className="block text-xl font-semibold tabular-nums">{value}</span>
                <span className="block text-xs text-neutral-600">{label}</span>
            </div>
        </div>
    );
}
