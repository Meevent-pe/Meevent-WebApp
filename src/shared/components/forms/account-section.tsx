import type { ReactNode } from "react";

export function AccountSection({
    title,
    description,
    icon,
    children,
}: {
    title: string;
    description?: string;
    icon?: ReactNode;
    children: ReactNode;
}) {
    return (
        <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-7">
            <header className="mb-6 flex items-start gap-3">
                {icon && (
                    <span
                        className="bg-meevent-primary/10 text-meevent-primary flex size-10 shrink-0 items-center justify-center rounded-xl"
                        aria-hidden="true"
                    >
                        {icon}
                    </span>
                )}
                <div>
                    <h2 className="text-lg font-semibold text-neutral-950">{title}</h2>
                    {description && (
                        <p className="mt-1 text-sm leading-6 text-neutral-500">{description}</p>
                    )}
                </div>
            </header>
            {children}
        </section>
    );
}
