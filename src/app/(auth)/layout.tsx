import type { Metadata } from "next";
import type { ReactNode } from "react";

import { Toaster } from "@/shared/components/ui/sonner";
import { AttendeeFooter } from "@/shared/components/attendee/attendee-footer";

export const metadata: Metadata = {
    title: {
        default: "Acceso | Meevent",
        template: "%s | Meevent",
    },
    description: "Crea tu cuenta o inicia sesión en Meevent.",
    robots: {
        index: false,
        follow: false,
    },
};

export default function AuthLayout({ children }: Readonly<{ children: ReactNode }>) {
    return (
        <div className="max-lg:[&>[data-auth-entry]+[data-attendee-footer]]:hidden">
            {children}
            <AttendeeFooter />
            <Toaster position="top-center" />
        </div>
    );
}
