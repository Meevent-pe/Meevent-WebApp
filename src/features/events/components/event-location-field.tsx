"use client";

import { MapPin } from "lucide-react";
import { useState } from "react";

import {
    EventLocationPicker,
    type EventLocationValue,
} from "@/features/events/components/event-location-picker";
import { EventLocationPreview } from "@/features/events/components/event-location-preview";
import { Button } from "@/shared/components/ui/button";
import {
    Sheet,
    SheetClose,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from "@/shared/components/ui/sheet";
import { PERU_DEPARTMENTS } from "@/shared/constants/peru-departments";
import { cn } from "@/shared/lib/utils";

export function EventLocationField({
    value,
    errors,
    disabled,
    onChange,
}: {
    value: EventLocationValue;
    errors: Partial<Record<keyof EventLocationValue, string>>;
    disabled: boolean;
    onChange(value: EventLocationValue): void;
}) {
    const [open, setOpen] = useState(false);
    const [draft, setDraft] = useState(value);
    const hasLocation = Boolean(
        value.venueName.trim() || value.address.trim() || value.locationConfirmed
    );
    const department = PERU_DEPARTMENTS.find(({ id }) => id === value.cityId)?.name;
    const showPreview =
        value.locationConfirmed &&
        Number.isFinite(value.latitude) &&
        Number.isFinite(value.longitude);
    const messages = [...new Set(Object.values(errors).filter(Boolean))];
    const draftErrors = (Object.keys(errors) as (keyof EventLocationValue)[]).reduce<typeof errors>(
        (visible, key) => {
            if (draft[key] === value[key]) visible[key] = errors[key];
            return visible;
        },
        {}
    );

    return (
        <Sheet
            open={open}
            onOpenChange={(next) => {
                if (next) setDraft(value);
                setOpen(next);
            }}
        >
            <div className="@container rounded-sm border border-neutral-200 bg-white p-4">
                <div
                    className={cn(
                        "grid items-center gap-3",
                        showPreview &&
                            "@xs:grid-cols-[minmax(0,1fr)_minmax(0,8.5rem)] @md:grid-cols-[minmax(0,1fr)_minmax(0,11rem)]"
                    )}
                >
                    <div className="space-y-3">
                        {hasLocation ? (
                            <div className="space-y-1 wrap-anywhere">
                                <p className="font-semibold text-neutral-900">
                                    {value.venueName.trim() || "Ubicación seleccionada"}
                                </p>
                                {value.address.trim() && (
                                    <p className="text-sm text-neutral-700">{value.address}</p>
                                )}
                                <p className="text-xs text-neutral-600">
                                    {[
                                        department,
                                        value.locationConfirmed
                                            ? "Punto confirmado"
                                            : "Punto sin confirmar",
                                    ]
                                        .filter(Boolean)
                                        .join(" · ")}
                                </p>
                            </div>
                        ) : (
                            <p className="text-sm text-neutral-600">Elige el lugar del evento.</p>
                        )}
                        <SheetTrigger asChild>
                            <Button variant="outline" className="rounded-sm" disabled={disabled}>
                                <MapPin className="size-4" aria-hidden="true" />
                                {hasLocation ? "Editar ubicación" : "Elegir ubicación"}
                            </Button>
                        </SheetTrigger>
                    </div>
                    {showPreview && (
                        <EventLocationPreview
                            key={`${value.latitude},${value.longitude}`}
                            latitude={value.latitude}
                            longitude={value.longitude}
                        />
                    )}
                </div>
                {messages.length > 0 && (
                    <ul role="alert" className="mt-3 space-y-1 text-xs text-red-700">
                        {messages.map((message) => (
                            <li key={message}>{message}</li>
                        ))}
                    </ul>
                )}
            </div>

            <SheetContent
                side="right"
                showCloseButton={false}
                onPointerDownOutside={(event) => event.preventDefault()}
                className="w-full gap-0 overflow-hidden sm:max-w-2xl"
            >
                <SheetHeader className="border-b border-neutral-200 px-4 py-4 sm:px-6">
                    <SheetTitle className="text-xl tracking-tight">Ubicación del evento</SheetTitle>
                    <SheetDescription>
                        Busca un recinto en el mapa o ingresa sus datos manualmente.
                    </SheetDescription>
                </SheetHeader>
                <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6 [&_input[data-slot=input]]:rounded-sm [&_label[for]]:block">
                    <EventLocationPicker
                        value={draft}
                        errors={draftErrors}
                        disabled={disabled}
                        onChange={setDraft}
                    />
                </div>
                <div className="flex flex-wrap justify-end gap-2 border-t border-neutral-200 bg-white px-4 py-3 sm:px-6">
                    <SheetClose asChild>
                        <Button variant="outline" className="rounded-sm">
                            Cancelar
                        </Button>
                    </SheetClose>
                    <Button
                        disabled={disabled}
                        className="bg-meevent-ink hover:bg-meevent-ink/90 rounded-sm"
                        onClick={() => {
                            onChange(draft);
                            setOpen(false);
                        }}
                    >
                        Aplicar ubicación
                    </Button>
                </div>
            </SheetContent>
        </Sheet>
    );
}
