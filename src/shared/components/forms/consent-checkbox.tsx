import type { ComponentProps, ReactNode } from "react";

export function ConsentCheckbox({
    id,
    label,
    error,
    ...props
}: Omit<ComponentProps<"input">, "type"> & { id: string; label: ReactNode; error?: string }) {
    return (
        <div>
            <label
                htmlFor={id}
                className="flex cursor-pointer items-start gap-3 text-sm leading-6 text-neutral-700"
            >
                <input
                    {...props}
                    id={id}
                    type="checkbox"
                    className="accent-meevent-primary focus-visible:outline-meevent-primary mt-1 size-4 shrink-0 rounded focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed"
                    aria-invalid={!!error}
                    aria-describedby={error ? `${id}-error` : undefined}
                />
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
