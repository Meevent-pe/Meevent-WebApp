import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { MeeventLogo } from "@/shared/components/ui/MeeventLogo";
import {
    inspectOrderVerification,
    confirmOrderVerification,
} from "@/features/checkout/order-verification.server";
import { OrderVerificationView } from "@/features/checkout/order-verification-view";
import {
    verificationCookieName,
    verificationTokenSchema,
} from "@/features/checkout/order-verification";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
    title: "Confirma tu inscripción | Meevent",
    robots: { index: false, follow: false },
    referrer: "no-referrer",
};

export default async function OrderVerificationPage({
    searchParams,
}: {
    searchParams: Promise<{ request?: string | string[] }>;
}) {
    const query = await searchParams;
    const requestId = verificationTokenSchema.safeParse(query.request);
    const cookieName = requestId.success ? verificationCookieName(requestId.data) : null;
    const readToken = async () =>
        cookieName ? (await cookies()).get(cookieName)?.value : undefined;
    const initial = await inspectOrderVerification(await readToken());

    async function confirm() {
        "use server";
        return confirmOrderVerification(
            cookieName ? (await cookies()).get(cookieName)?.value : undefined
        );
    }

    return (
        <main id="contenido-principal" tabIndex={-1} className="min-h-screen bg-neutral-50">
            <header className="border-b border-neutral-200 bg-white">
                <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4 sm:px-8">
                    <Link
                        className="text-meevent-primary block w-28"
                        href="/"
                        aria-label="Meevent, explorar eventos"
                    >
                        <MeeventLogo />
                    </Link>
                    <Link
                        className="text-meevent-ink text-sm font-semibold hover:underline"
                        href="/"
                    >
                        Explorar eventos
                    </Link>
                </div>
            </header>
            <div className="mx-auto max-w-2xl px-4 py-8 sm:px-8 sm:py-16">
                <OrderVerificationView
                    key={
                        "orderNumber" in initial
                            ? `${initial.status}:${initial.orderNumber}`
                            : initial.status
                    }
                    initial={initial}
                    confirm={confirm}
                />
            </div>
        </main>
    );
}
