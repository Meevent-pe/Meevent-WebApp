import type { ReactNode } from "react";
import { PublicationRequirementStatus } from "@/features/organizer/components/event-publication-guide";
import {
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/shared/components/ui/accordion";
import { cn } from "@/shared/lib/utils";
import accordionStyles from "./event-configuration-accordion.module.css";

export function ConfigurationSection({
    id,
    title,
    description,
    icon,
    complete,
    summary,
    keepMounted = true,
    children,
}: {
    id: string;
    title: string;
    description: string;
    icon: ReactNode;
    complete?: boolean | null;
    summary?: string;
    keepMounted?: boolean;
    children: ReactNode;
}) {
    return (
        <AccordionItem value={id} id={id} className="scroll-mt-20 border-neutral-200">
            <AccordionTrigger className="group/section focus-visible:ring-meevent-ink/40 data-[state=open]:text-meevent-ink cursor-pointer items-center gap-3 px-1 py-3 transition-colors hover:bg-neutral-100/70 hover:no-underline sm:px-2">
                <span
                    className="group-data-[state=open]/section:text-meevent-ink grid size-9 shrink-0 place-items-center rounded-lg bg-neutral-100 text-neutral-700 group-data-[state=open]/section:bg-rose-100/70"
                    aria-hidden="true"
                >
                    {icon}
                </span>
                <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold sm:text-base">{title}</span>
                    <span className="mt-0.5 block text-xs leading-5 text-neutral-600 sm:text-sm">
                        {description}
                    </span>
                </span>
                {complete !== undefined && <PublicationRequirementStatus complete={complete} />}
                {summary && (
                    <span className="max-w-27 shrink-0 rounded-full bg-neutral-100 px-2 py-1 text-right text-xs font-medium text-neutral-700 sm:max-w-none">
                        {summary}
                    </span>
                )}
            </AccordionTrigger>
            <AccordionContent
                forceMount={keepMounted || undefined}
                data-keep-mounted={keepMounted ? "true" : undefined}
                className="p-0"
            >
                <div className="min-h-0 overflow-hidden">
                    <div
                        className={cn(
                            "space-y-4 px-1 pt-4 pb-8 sm:px-2 sm:pt-5 sm:pb-10",
                            keepMounted && accordionStyles.body
                        )}
                    >
                        {children}
                    </div>
                </div>
            </AccordionContent>
        </AccordionItem>
    );
}
