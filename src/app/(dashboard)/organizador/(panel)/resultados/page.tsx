import { ChartNoAxesCombined, Landmark } from "lucide-react";
import Link from "next/link";
import {
    JourneyHeading,
    linkStyle,
    panel,
    privatePage,
} from "@/features/admissions/components/journey-ui";
import { loadJourney, requireJourneySession } from "@/features/admissions/server/access.server";
import { resultsApi } from "@/features/organizer/server/results-api.server";
import { Button, buttonVariants } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";

const path = "/organizador/resultados";
export const metadata = { ...privatePage, title: "Resultados mensuales | Meevent" };
const monthPattern = /^\d{4}-(?:0[1-9]|1[0-2])$/;
function monthIndex(month: string) {
    const [year, number] = month.split("-").map(Number);
    return year * 12 + number;
}

export default async function ResultsSummary({
    searchParams,
}: {
    searchParams: Promise<{ from?: string; to?: string }>;
}) {
    const { accessToken } = await requireJourneySession(path);
    const today = new Intl.DateTimeFormat("sv-SE", {
        timeZone: "America/Lima",
        year: "numeric",
        month: "2-digit",
    }).format(new Date());
    const query = await searchParams;
    const from = typeof query.from === "string" ? query.from : `${today.slice(0, 4)}-01`;
    const to = typeof query.to === "string" ? query.to : today;
    const length = monthIndex(to) - monthIndex(from);
    const valid = monthPattern.test(from) && monthPattern.test(to) && length >= 0 && length < 12;
    const report = valid
        ? await loadJourney(path, () => resultsApi.monthly(accessToken, from, to))
        : null;
    return (
        <div className="space-y-6">
            <JourneyHeading
                icon={<ChartNoAxesCombined className="size-5" aria-hidden="true" />}
                title="Resultados mensuales"
                action={
                    <Link
                        href="/organizador/resultados/datos-de-abono"
                        className={buttonVariants({ variant: "outline" })}
                    >
                        <Landmark aria-hidden="true" />
                        Datos de abono
                    </Link>
                }
            >
                <p>Compara eventos cuya ventana de ingreso ya cerró.</p>
            </JourneyHeading>
            <section className={panel}>
                <form className="flex flex-wrap items-end gap-3">
                    <label className="text-sm">
                        Desde
                        <Input type="month" name="from" defaultValue={from} required />
                    </label>
                    <label className="text-sm">
                        Hasta
                        <Input type="month" name="to" defaultValue={to} required />
                    </label>
                    <Button type="submit" variant="outline">
                        Consultar
                    </Button>
                </form>
                {!report && (
                    <p role="alert">
                        Selecciona un rango de hasta doce meses en orden cronológico.
                    </p>
                )}
                {report && (
                    <>
                        <a
                            className={linkStyle}
                            href={`/api/organizer/downloads/results?${new URLSearchParams({ from, to })}`}
                        >
                            Descargar resultados en CSV
                        </a>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead>
                                    <tr>
                                        <th className="p-2">Mes</th>
                                        <th className="p-2">Eventos</th>
                                        <th className="p-2">Asistencias</th>
                                        <th className="p-2">Promedio</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {report.months.map((month) => (
                                        <tr className="border-t" key={month.month}>
                                            <th className="p-2 font-medium">{month.month}</th>
                                            <td className="p-2">{month.completedEvents}</td>
                                            <td className="p-2">{month.totalAttendees}</td>
                                            <td className="p-2">
                                                {month.averageAttendance?.toLocaleString("es-PE", {
                                                    maximumFractionDigits: 2,
                                                }) ?? "—"}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        {report.events.length === 0 ? (
                            <p>No hay eventos con ingreso cerrado para el rango.</p>
                        ) : (
                            <ul className="divide-y">
                                {report.events.map((event) => (
                                    <li className="py-3" key={event.eventId}>
                                        <Link
                                            className={linkStyle}
                                            href={`/organizador/eventos/${event.eventId}/resultados`}
                                        >
                                            {event.title}
                                        </Link>
                                        <span className="ml-2 text-sm">
                                            {event.totalAttendees} asistentes
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </>
                )}
            </section>
        </div>
    );
}
