import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/features/auth/session.server";
import { workflowApi } from "@/features/events/server/workflow-api.server";
import { FormAlert } from "@/shared/components/forms/form-alert";
import { BackendApiError } from "@/shared/services/backend-client.server";
export const metadata = {
    title: "Respuestas del evento | Meevent",
    robots: { index: false, follow: false },
};
export default async function ResponsesPage({
    params,
    searchParams,
}: {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ page?: string }>;
}) {
    const id = Number((await params).id);
    if (!Number.isSafeInteger(id) || id <= 0) notFound();
    const rawPage = Number((await searchParams).page ?? 0);
    const page = Number.isSafeInteger(rawPage) && rawPage >= 0 ? rawPage : 0;
    const session = await getSession();
    if (!session) redirect(`/iniciar-sesion?next=/organizador/eventos/${id}/respuestas`);
    let result;
    try {
        result = await workflowApi.answers(session.accessToken, id, page);
    } catch (error) {
        if (error instanceof BackendApiError && error.status === 401)
            redirect("/iniciar-sesion?next=/organizador/eventos");
        return (
            <div className="space-y-4">
                <Link href={`/organizador/eventos/${id}`} className="underline">
                    Volver al evento
                </Link>
                <FormAlert
                    type="error"
                    message="No se pudieron consultar las respuestas o no tienes acceso."
                />
            </div>
        );
    }
    return (
        <div className="space-y-5">
            <Link href={`/organizador/eventos/${id}`} className="text-sm underline">
                ← Volver al evento
            </Link>
            <h1 className="text-2xl font-semibold">Respuestas confirmadas</h1>
            <p className="text-sm text-neutral-600">
                Respuestas por compra y versión original del formulario, sin datos de
                identidad/contacto del comprador. Las canceladas o devueltas conservan su estado.
            </p>
            {!result.content.length && <p>No hay respuestas en esta página.</p>}
            {result.content.map((row) => (
                <article
                    key={`${row.orderNumber}-${row.schemaId}`}
                    className="space-y-3 rounded-xl border bg-white p-5"
                >
                    <h2 className="font-medium">
                        {row.orderNumber} · {row.orderStatus} · Formulario v{row.schemaVersion}
                    </h2>
                    <dl className="space-y-2">
                        {row.questions.map((question) => (
                            <div key={question.key}>
                                <dt className="text-sm font-medium">{question.label}</dt>
                                <dd className="text-sm whitespace-pre-wrap">
                                    {row.answers[question.key] == null
                                        ? "Sin respuesta"
                                        : JSON.stringify(row.answers[question.key])}
                                </dd>
                            </div>
                        ))}
                    </dl>
                </article>
            ))}
            <nav className="flex gap-4 text-sm" aria-label="Páginas de respuestas">
                {page > 0 && (
                    <Link className="underline" href={`?page=${page - 1}`}>
                        Anterior
                    </Link>
                )}
                <span>
                    {page + 1} / {Math.max(1, result.totalPages)}
                </span>
                {page + 1 < result.totalPages && (
                    <Link className="underline" href={`?page=${page + 1}`}>
                        Siguiente
                    </Link>
                )}
            </nav>
        </div>
    );
}
