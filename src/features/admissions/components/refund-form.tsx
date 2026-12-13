"use client";

import { CalendarClock, Ticket } from "lucide-react";
import { useId, useState } from "react";
import { requestRefund } from "../actions/admissions.actions";
import { ticketLabels, type RefundEligibility } from "../contracts";
import { displayDate } from "../lib/view";
import { Mutation } from "./mutation";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/shared/components/ui/select";

const selectionLimit = 100;

export function RefundForm({ order, changes, tickets }: { order: string } & RefundEligibility) {
    const changeLabelId = useId();
    const [changeId, setChangeId] = useState(String(changes[0]?.change_id ?? ""));
    const [selected, setSelected] = useState<number[]>([]);
    const selection = tickets.filter(({ id }) => selected.includes(id));
    const change = changes.find(({ change_id }) => String(change_id) === changeId) ?? changes[0];

    if (!change || !tickets.length) return null;

    return (
        <Mutation
            label="Solicitar devolución"
            intent="primary"
            success="Recibimos tu solicitud. Puedes seguir su estado en tu historial."
            confirm="Si confirmas, ya no podrás usar las entradas que elegiste devolver."
            submitDisabled={!selection.length}
            submitClassName="rounded-lg"
            submit={(data) =>
                requestRefund(order, Number(data.get("change")), data.getAll("ticket").map(Number))
            }
        >
            <input type="hidden" name="change" value={change.change_id} />
            {changes.length > 1 && (
                <div className="space-y-1.5">
                    <label id={changeLabelId} className="text-sm font-medium">
                        Cambio del evento
                    </label>
                    <Select value={String(change.change_id)} onValueChange={setChangeId}>
                        <SelectTrigger
                            aria-labelledby={changeLabelId}
                            className="min-h-10 rounded-md border border-neutral-300 bg-white"
                        >
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {changes.map((item, index) => (
                                <SelectItem key={item.change_id} value={String(item.change_id)}>
                                    {item.communicated_at
                                        ? "Aviso del " + displayDate(item.communicated_at)
                                        : "Cambio del evento " + (index + 1)}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            )}
            <div className="flex items-start gap-2.5 rounded-md bg-rose-50 px-3 py-2.5 text-sm text-[#602c40]">
                <CalendarClock
                    className="text-meevent-ink mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                />
                <div>
                    <p className="font-medium">
                        {change.refund_until ? (
                            <>
                                Puedes pedir tu devolución hasta el{" "}
                                <time dateTime={change.refund_until}>
                                    {displayDate(change.refund_until)}
                                </time>{" "}
                                (Lima)
                            </>
                        ) : (
                            "Ya puedes pedir tu devolución."
                        )}
                    </p>
                    {changes.length === 1 && change.communicated_at && (
                        <p className="mt-0.5 text-xs">
                            Aviso del {displayDate(change.communicated_at)}
                        </p>
                    )}
                </div>
            </div>
            <fieldset>
                <legend className="mb-2 text-sm font-semibold">
                    Elige las entradas que quieres devolver
                </legend>
                <div className="divide-y divide-neutral-200 rounded-lg border border-neutral-200">
                    {tickets.map((ticket, index) => {
                        const checked = selected.includes(ticket.id);
                        return (
                            <label
                                key={ticket.id}
                                className="flex min-w-0 items-center gap-3 px-3 py-2.5 text-sm has-checked:bg-rose-50/70"
                            >
                                <input
                                    type="checkbox"
                                    name="ticket"
                                    value={ticket.id}
                                    checked={checked}
                                    disabled={!checked && selection.length >= selectionLimit}
                                    onChange={(event) => {
                                        const nextChecked = event.currentTarget.checked;
                                        setSelected(
                                            nextChecked
                                                ? [...selection.map(({ id }) => id), ticket.id]
                                                : selected.filter((id) => id !== ticket.id)
                                        );
                                    }}
                                    className="accent-meevent-ink size-4 shrink-0"
                                />
                                <Ticket
                                    className="hidden size-4 shrink-0 text-neutral-500 sm:block"
                                    aria-hidden="true"
                                />
                                <span className="min-w-0 flex-1 wrap-anywhere">
                                    <span className="block font-medium">{ticket.name}</span>
                                    <span className="text-xs text-neutral-600">
                                        Entrada {index + 1}
                                    </span>
                                </span>
                                <span className="text-xs text-neutral-600">
                                    {ticketLabels[ticket.status]}
                                </span>
                            </label>
                        );
                    })}
                </div>
            </fieldset>
            <p role="status" className="text-xs text-neutral-600">
                {selection.length === 1
                    ? "1 entrada seleccionada"
                    : selection.length + " entradas seleccionadas"}
            </p>
        </Mutation>
    );
}
