import { notFound, redirect } from "next/navigation";

export default async function OrganizerEventPreview({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const id = Number((await params).id);
    if (!Number.isSafeInteger(id) || id <= 0) notFound();
    redirect(`/organizador/eventos/${id}#vista-previa`);
}
