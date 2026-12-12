import { ChartNoAxesCombined } from "lucide-react";
import { loadJourney, requireJourneySession } from "@/features/admissions/server/access.server";
import { privatePage } from "@/features/admissions/components/journey-ui";
import { pageNumber } from "@/features/admissions/lib/view";
import { OrganizerPeriodSales } from "@/features/organizer/components/organizer-period-sales";
import { resultsApi } from "@/features/organizer/server/results-api.server";
import { organizerApi } from "@/features/organizer/server/organizer-api.server";
import { PayoutAccountSheet } from "@/features/organizer/components/payout-account-sheet";
import { ResultsPeriodPicker } from "@/features/organizer/components/results-period-picker";
import { FormAlert } from "@/shared/components/forms/form-alert";

const path = "/organizador/resultados";
export const metadata = { ...privatePage, title: "Resultados generales | Meevent" };
const monthPattern = /^(?:19[0-9]{2}|[2-9][0-9]{3})-(?:0[1-9]|1[0-2])$/;

function monthIndex(month: string) {
    const [year, number] = month.split("-").map(Number);
    return year * 12 + number;
}

export default async function ResultsSummary({
    searchParams,
}: {
    searchParams: Promise<{ from?: string; to?: string; page?: string; cuenta?: string }>;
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
    const [report, payoutAccount] = await Promise.all([
        valid
            ? loadJourney(path, () =>
                  resultsApi.periodSales(accessToken, from, to, pageNumber(query.page))
              )
            : null,
        organizerApi.payoutAccount(accessToken).catch(() => null),
    ]);
    return (
        <div className="space-y-6">
            <header className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                    <span className="text-meevent-ink grid size-10 shrink-0 place-items-center rounded-lg bg-rose-100/75 sm:size-11">
                        <ChartNoAxesCombined className="size-5" aria-hidden="true" />
                    </span>
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight sm:text-4xl">
                            Resultados generales
                        </h1>
                        <p className="mt-1 text-sm text-neutral-600">
                            Recaudación, entradas y cupos de tus eventos, según su fecha de inicio.
                        </p>
                    </div>
                </div>
                <PayoutAccountSheet
                    initiallyOpen={query.cuenta === "1"}
                    summary={
                        payoutAccount && {
                            configured: payoutAccount.configured,
                            lastFour: payoutAccount.lastFour,
                        }
                    }
                />
            </header>
            <section className="space-y-5">
                <ResultsPeriodPicker
                    from={monthPattern.test(from) ? from : `${today.slice(0, 4)}-01`}
                    to={monthPattern.test(to) ? to : today}
                />
                {report && Array.isArray(report.months) ? (
                    <OrganizerPeriodSales report={report} filters={{ from, to }} />
                ) : (
                    <FormAlert
                        type="error"
                        message={
                            valid
                                ? "Los resultados de ventas no están disponibles en este momento."
                                : "Selecciona un rango de hasta doce meses en orden cronológico."
                        }
                    />
                )}
            </section>
        </div>
    );
}
