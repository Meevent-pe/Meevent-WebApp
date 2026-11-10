import { Check } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/shared/lib/utils";

export function ConsentCheckbox({
    id,
    label,
    error,
    animated = false,
    ...props
}: Omit<ComponentProps<"input">, "type"> & {
    id: string;
    label: ReactNode;
    error?: string;
    animated?: boolean;
}) {
    return (
        <div>
            <label
                htmlFor={id}
                className={cn(
                    "flex cursor-pointer items-start gap-3 text-sm leading-6 text-neutral-700",
                    animated && "max-sm:gap-2.5 max-sm:text-[13px] max-sm:leading-5"
                )}
            >
                <span className={cn("relative mt-1 size-4 shrink-0", animated && "mt-0.5 size-5")}>
                    <input
                        {...props}
                        id={id}
                        type="checkbox"
                        className={cn(
                            "peer focus-visible:outline-meevent-primary block size-full focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed",
                            animated
                                ? "checked:border-meevent-ink checked:bg-meevent-ink cursor-pointer appearance-none rounded border border-[#997e8a] bg-white motion-safe:transition-colors motion-safe:duration-200 forced-colors:appearance-auto"
                                : "accent-meevent-primary rounded"
                        )}
                        aria-invalid={!!error}
                        aria-describedby={error ? id + "-error" : undefined}
                    />
                    {animated && (
                        <Check
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 m-auto size-3.5 scale-75 stroke-3 text-white opacity-0 peer-checked:scale-100 peer-checked:opacity-100 motion-safe:transition-[opacity,scale] motion-safe:duration-200 forced-colors:hidden"
                        />
                    )}
                </span>
                <span>{label}</span>
            </label>
            {error && (
                <p id={`${id}-error`} className="mt-1 pl-7 text-xs text-red-600">
                    {error}
                </p>
            )}
        </div>
    );
}
