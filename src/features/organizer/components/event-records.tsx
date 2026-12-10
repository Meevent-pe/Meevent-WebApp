import type { ReactNode } from "react";
import { cn } from "@/shared/lib/utils";

export function EventRecordsTable({
    columns,
    label,
    children,
    className,
}: {
    columns: (string | { label: string; className: string })[];
    label: string;
    children: ReactNode;
    className?: string;
}) {
    return (
        <div className="overflow-hidden rounded-lg border border-neutral-200 bg-white">
            <table
                role="table"
                aria-label={label}
                className={cn("block w-full text-left text-sm @3xl:table", className)}
            >
                <thead
                    role="rowgroup"
                    className="sr-only bg-neutral-50 text-xs font-medium text-neutral-600 @3xl:not-sr-only"
                >
                    <tr role="row">
                        {columns.map((column) => {
                            const title = typeof column === "string" ? column : column.label;
                            return (
                                <th
                                    role="columnheader"
                                    scope="col"
                                    key={title}
                                    className={cn(
                                        "px-4 py-3 font-medium",
                                        typeof column === "string"
                                            ? "last:text-right"
                                            : column.className
                                    )}
                                >
                                    {title}
                                </th>
                            );
                        })}
                    </tr>
                </thead>
                <tbody
                    role="rowgroup"
                    className="block divide-y divide-neutral-200 @3xl:table-row-group @3xl:border-t"
                >
                    {children}
                </tbody>
            </table>
        </div>
    );
}

export const eventRecordRow =
    "grid grid-cols-2 items-start gap-x-4 gap-y-2 px-4 py-3 even:bg-neutral-50/40 @3xl:table-row";

export function EventRecordCell({
    label,
    children,
    primary,
    action,
    align,
}: {
    label?: string;
    children: ReactNode;
    primary?: boolean;
    action?: boolean;
    align?: "right" | "center";
}) {
    const Tag = primary ? "th" : "td";
    return (
        <Tag
            role={primary ? "rowheader" : "cell"}
            scope={primary ? "row" : undefined}
            className={cn(
                "block min-w-0 text-left font-normal wrap-anywhere @3xl:table-cell @3xl:px-4 @3xl:py-3 @3xl:align-middle",
                primary && "col-span-2",
                align === "right" && "@3xl:text-right",
                action && "col-span-2 justify-self-end empty:hidden @3xl:empty:table-cell",
                align === "center" ? "@3xl:text-center" : action && "@3xl:text-right"
            )}
        >
            {label && (
                <span
                    aria-hidden="true"
                    className="mb-0.5 block text-xs text-neutral-500 @3xl:hidden"
                >
                    {label}
                </span>
            )}
            {children}
        </Tag>
    );
}
