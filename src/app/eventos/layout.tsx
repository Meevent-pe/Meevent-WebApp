import type { ReactNode } from "react";
import { AttendeeFooter } from "@/shared/components/attendee/attendee-footer";
import { Toaster } from "@/shared/components/ui/sonner";

export default function EventLayout({ children }: { children: ReactNode }) {
    return (
        <div className="has-[[data-event-cart]]:[--attendee-footer-offset:calc(6rem+env(safe-area-inset-bottom))]">
            {children}
            <AttendeeFooter />
            <Toaster position="top-center" />
        </div>
    );
}
