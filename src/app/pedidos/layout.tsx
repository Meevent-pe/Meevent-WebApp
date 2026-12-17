import type { ReactNode } from "react";
import { AttendeeFooter } from "@/shared/components/attendee/attendee-footer";

export default function OrdersLayout({ children }: { children: ReactNode }) {
    return (
        <>
            {children}
            <AttendeeFooter />
        </>
    );
}
