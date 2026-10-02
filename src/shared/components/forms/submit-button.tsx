import { LoaderCircle } from "lucide-react";

import { Button } from "@/shared/components/ui/button";

interface SubmitButtonProps {
    pending: boolean;
    children: string;
    pendingLabel?: string;
    disabled?: boolean;
    className?: string;
    appearance?: "auth";
}

export function SubmitButton({
    pending,
    children,
    pendingLabel = "Procesando...",
    disabled,
    className,
    appearance,
}: SubmitButtonProps) {
    return (
        <Button
            type="submit"
            size="lg"
            className={`w-full ${appearance === "auth" ? "h-[52px] rounded-lg bg-linear-[187deg] from-[#ff3e5d] to-[#ff798e] text-[15px] font-medium text-white hover:opacity-95" : ""} ${className ?? ""}`}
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
