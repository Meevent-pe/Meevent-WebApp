"use client";
import { createDraftAction } from "@/features/events/actions/workflow.actions";
import { MutationForm, Field } from "@/features/events/components/workflow-controls";
import { Input } from "@/shared/components/ui/input";
export function QuickDraftForm() {
    return (
        <section className="space-y-3 rounded-xl border bg-white p-5">
            <h2 className="font-semibold">Empezar solo con un título</h2>
            <p className="text-sm text-neutral-600">
                No necesitas identidad aprobada, fechas, banner ni entradas para guardar un
                borrador.
            </p>
            <MutationForm
                submit="Crear borrador"
                action={(data) => createDraftAction({ title: String(data.get("title")) })}
            >
                <Field label="Título">
                    <Input name="title" required minLength={3} maxLength={180} />
                </Field>
            </MutationForm>
        </section>
    );
}
