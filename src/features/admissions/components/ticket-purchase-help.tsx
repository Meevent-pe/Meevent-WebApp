import Link from "next/link";
import { ChevronDown, LifeBuoy } from "lucide-react";

import { linkStyle } from "./journey-ui";
import { ticketRefundHref } from "../lib/refunds";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/components/ui/popover";
import { buttonVariants } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

export function TicketPurchaseHelp({ orders }: { orders: string[] }) {
    const className = buttonVariants({
        variant: "outline",
        size: "sm",
        className:
            "text-meevent-ink border-rose-200 bg-white hover:bg-rose-50 hover:text-meevent-ink",
    });
    const label = (
        <>
            <LifeBuoy className="size-4 shrink-0" aria-hidden="true" />
            Ayuda y devoluciones
        </>
    );

    if (orders.length === 1) {
        return (
            <Link className={className} href={ticketRefundHref(orders[0])}>
                {label}
            </Link>
        );
    }

    return (
        <Popover>
            <PopoverTrigger className={className}>
                {label}
                <ChevronDown className="size-3.5" aria-hidden="true" />
            </PopoverTrigger>
            <PopoverContent align="end" className="w-64 space-y-1 p-2">
                <p className="px-2 pt-1 text-xs font-medium text-neutral-600">
                    Elige el pedido que quieres consultar
                </p>
                <ul className="max-h-56 overflow-auto">
                    {orders.map((order) => (
                        <li key={order}>
                            <Link
                                className={cn(
                                    linkStyle,
                                    "block rounded-md px-2 py-2.5 text-sm wrap-anywhere hover:bg-rose-50"
                                )}
                                href={ticketRefundHref(order)}
                            >
                                Pedido {order}
                            </Link>
                        </li>
                    ))}
                </ul>
            </PopoverContent>
        </Popover>
    );
}
