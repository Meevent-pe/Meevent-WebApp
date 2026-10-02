"use client";

import {
    CircleCheckIcon,
    InfoIcon,
    Loader2Icon,
    OctagonXIcon,
    TriangleAlertIcon,
    XIcon,
} from "lucide-react";
import { useTheme } from "next-themes";
import { Toaster as Sonner, type ToasterProps } from "sonner";

import { cn } from "@/shared/lib/utils";

const Toaster = ({ toastOptions, ...props }: ToasterProps) => {
    const { theme = "system" } = useTheme();

    return (
        <Sonner
            theme={theme as ToasterProps["theme"]}
            className="toaster group"
            icons={{
                success: <CircleCheckIcon className="size-4" />,
                info: <InfoIcon className="size-4" />,
                warning: <TriangleAlertIcon className="size-4" />,
                error: <OctagonXIcon className="size-4" />,
                loading: <Loader2Icon className="size-4 animate-spin" />,
                close: <XIcon className="size-3.5" />,
            }}
            style={
                {
                    "--normal-bg": "#fff7f8",
                    "--normal-text": "#272727",
                    "--normal-border": "#ffd5dc",
                    "--border-radius": "1rem",
                } as React.CSSProperties
            }
            {...props}
            toastOptions={{
                ...toastOptions,
                classNames: {
                    ...toastOptions?.classNames,
                    toast: cn(
                        "!min-h-[72px] !rounded-2xl !border !px-4 !py-3 !pr-11 !shadow-[0_16px_40px_rgba(80,32,43,0.14)]",
                        toastOptions?.classNames?.toast
                    ),
                    title: cn(
                        "!text-sm !leading-5 !font-semibold !text-[#272727]",
                        toastOptions?.classNames?.title
                    ),
                    description: cn(
                        "!text-xs !leading-4 !text-[#6f5d61]",
                        toastOptions?.classNames?.description
                    ),
                    icon: cn("!text-[#f2405c]", toastOptions?.classNames?.icon),
                    success: cn(
                        "!border-[#ffd5dc] !bg-[#fff7f8] !text-[#f2405c]",
                        toastOptions?.classNames?.success
                    ),
                    error: cn(
                        "!border-[#ffc5cf] !bg-[#fff3f5] !text-[#e62f4c]",
                        toastOptions?.classNames?.error
                    ),
                    info: cn(
                        "!border-[#ffd5dc] !bg-[#fff7f8] !text-[#f2405c]",
                        toastOptions?.classNames?.info
                    ),
                    warning: cn(
                        "!border-[#ffe1aa] !bg-[#fff9ed] !text-[#c67a13]",
                        toastOptions?.classNames?.warning
                    ),
                    loading: cn(
                        "!border-[#ffd5dc] !bg-[#fff7f8] !text-[#f2405c]",
                        toastOptions?.classNames?.loading
                    ),
                    closeButton: cn(
                        "!top-3 !right-3 !left-auto !size-6 !translate-x-0 !translate-y-0 !border-0 !bg-transparent !text-[#a35a66] !shadow-none hover:!bg-[#ffe7eb] hover:!text-[#f2405c]",
                        toastOptions?.classNames?.closeButton
                    ),
                },
            }}
        />
    );
};

export { Toaster };
