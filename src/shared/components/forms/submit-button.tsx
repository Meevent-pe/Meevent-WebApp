import { LoaderCircle } from "lucide-react";

import { Button } from "@/shared/components/ui/button";

interface SubmitButtonProps {
    pending: boolean;
    children: string;
    pendingLabel?: string;
    disabled?: boolean;
    className?: string;
}

export function SubmitButton({
    pending,
    children,
    pendingLabel = "Procesando...",
    disabled,
    className,
}: SubmitButtonProps) {
    return (
        <Button
            type="submit"
            size="lg"
            className={`h-12 w-full rounded-full bg-neutral-950 font-semibold hover:bg-neutral-800 ${className ?? ""}`}
            disabled={pending || disabled}
        >
            {pending ? (
                <>
                    <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                    {pendingLabel}
                </>
            ) : (
                children
            )}
        </Button>
    );
}
