import type { ReactNode } from "react";
import { AuthStateLayout } from "@/features/auth/components/auth-state-layout";

// Account screens reuse the existing authentication surface.
export function AuthCard({
    title,
    description,
    children,
}: {
    title: string;
    description: string;
    children: ReactNode;
    wide?: boolean;
}) {
    return (
        <AuthStateLayout title={title}>
            <p className="text-center text-sm leading-6">{description}</p>
            <div className="meevent-account-ui w-full text-left">{children}</div>
        </AuthStateLayout>
    );
}
