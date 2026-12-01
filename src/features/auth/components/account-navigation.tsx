import Link from "next/link";
import { UserRound } from "lucide-react";
import type { UserRole } from "@/features/auth/lib/session-claims";
import { cn } from "@/shared/lib/utils";

export function AccountNavigation({ role, light = false }: { role?: UserRole; light?: boolean }) {
    return (
        <Link
            href={role ? "/cuenta/ajustes" : "/iniciar-sesion"}
            className={cn(
                "inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-4",
                light
                    ? "border-white/40 text-white hover:bg-white/10 focus-visible:outline-white"
                    : "focus-visible:outline-meevent-primary border-neutral-200 text-neutral-800 hover:bg-neutral-100"
            )}
        >
            <UserRound className="size-4" aria-hidden="true" />
            {role ? "Mi cuenta" : "Ingresar"}
        </Link>
    );
}
