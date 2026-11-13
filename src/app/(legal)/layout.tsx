import type { ReactNode } from "react";
import { AttendeeFooter } from "@/shared/components/attendee/attendee-footer";

export default function LegalLayout({ children }: { children: ReactNode }) {
    return (
        <>
            {children}
            <AttendeeFooter />
        </>
    );
}
