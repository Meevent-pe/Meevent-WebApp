"use client";

import { useRef } from "react";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/shared/components/ui/alert-dialog";

export function ActionConfirmation({
    label,
    description,
    destructive = false,
    open,
    onCancel,
    onConfirm,
}: {
    label: string;
    description: string;
    destructive?: boolean;
    open: boolean;
    onCancel: () => void;
    onConfirm: () => void;
}) {
    const previousFocus = useRef<HTMLElement | null>(null);

    return (
        <AlertDialog
            open={open}
            onOpenChange={(next) => {
                if (!next) onCancel();
            }}
        >
            <AlertDialogContent
                onOpenAutoFocus={() => {
                    previousFocus.current =
                        document.activeElement instanceof HTMLElement
                            ? document.activeElement
                            : null;
                }}
                onCloseAutoFocus={(event) => {
                    if (!previousFocus.current?.isConnected) return;
                    event.preventDefault();
                    previousFocus.current.focus();
                }}
            >
                <AlertDialogHeader>
                    <AlertDialogTitle>{label}</AlertDialogTitle>
                    <AlertDialogDescription>{description}</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Volver</AlertDialogCancel>
                    <AlertDialogAction
                        className={destructive ? "bg-red-700 hover:bg-red-800" : undefined}
                        onClick={onConfirm}
                    >
                        {destructive ? label : "Confirmar"}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
