import { notFound, redirect } from "next/navigation";
import { numberId } from "@/features/admissions/lib/view";

export default async function ExternalSalesRedirect({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const eventId = numberId((await params).id);
    if (!eventId) notFound();
    redirect(`/organizador/eventos/${eventId}/pedidos?vista=puerta#ventas-rapidas`);
}
