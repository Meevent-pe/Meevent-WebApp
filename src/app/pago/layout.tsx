import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AttendeeFooter } from "@/shared/components/attendee/attendee-footer";

export const metadata: Metadata = {
    robots: { index: false, follow: false },
    referrer: "no-referrer",
};

export default function CheckoutLayout({ children }: { children: ReactNode }) {
    return (
        <>
            {children}
            <AttendeeFooter />
        </>
    );
}
