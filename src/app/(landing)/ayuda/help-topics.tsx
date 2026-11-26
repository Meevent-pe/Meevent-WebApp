"use client";

import Link from "next/link";
import { Search } from "lucide-react";
import { useState } from "react";

import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/shared/components/ui/accordion";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { cn } from "@/shared/lib/utils";

const topics = [
    {
        id: "entradas",
        audience: "Asistentes",
        question: "¿Dónde encuentro mis entradas?",
        answer: "Busca la confirmación en el correo que usaste al reservar. También puedes consultar Mis entradas con una cuenta cuyo correo verificado coincida con el de la reserva.",
        href: "/cuenta/entradas",
        action: "Ir a Mis entradas",
    },
    {
        id: "qr",
        audience: "Asistentes",
        question: "¿Cómo muestro mi entrada para ingresar?",
        answer: "Abre tu entrada y muestra el código QR al personal de ingreso. Consulta en la ficha del evento cualquier requisito adicional del organizador.",
        href: "/cuenta/entradas",
        action: "Abrir Mis entradas",
    },
    {
        id: "pedido",
        audience: "Asistentes",
        question: "¿Cómo verifico una reserva si no me llegó el correo?",
        answer: "Revisa las carpetas de spam y promociones. Si encuentras un mensaje de confirmación pendiente, abre el enlace que recibiste en ese correo. Si el mensaje no aparece o escribiste otro correo, contacta a Meevent con la referencia del pedido si la tienes.",
        href: "#ayuda-contacto",
        action: "Ver canales de contacto",
    },
    {
        id: "devoluciones",
        audience: "Asistentes",
        question: "¿Dónde veo el estado de una devolución?",
        answer: "En Mis entradas, elige Ayuda y devoluciones junto al evento. Si tienes más de un pedido, selecciona el que quieres consultar. Allí verás el historial y las opciones disponibles para ese pedido.",
        href: "/cuenta/entradas",
        action: "Consultar mis pedidos",
    },
    {
        id: "publicar",
        audience: "Organizadores",
        question: "¿Cómo publico un evento?",
        answer: "Completa tu perfil de organizador. Desde el panel puedes crear un borrador, configurar el evento y enviarlo a revisión cuando esté listo.",
    },
    {
        id: "editar",
        audience: "Organizadores",
        question: "¿Cómo corrijo un evento que ya publiqué?",
        answer: "Abre Configuración en el evento y entra a Datos del evento → Editar información. Desde ahí puedes preparar y enviar una propuesta de cambio para revisión.",
    },
    {
        id: "validar",
        audience: "Organizadores",
        question: "¿Cómo valido entradas en la puerta?",
        answer: "Abre la pestaña Ingreso de tu evento. Ahí puedes escanear el código QR de una entrada o consultar la lista de puerta.",
    },
    {
        id: "abono",
        audience: "Organizadores",
        question: "¿Dónde consulto los abonos de un evento?",
        answer: "Abre Resultados dentro del evento para ver el desglose del abono. Desde Resultados generales puedes consultar o registrar la cuenta bancaria de abono.",
    },
];
const audiences = ["Todos", "Asistentes", "Organizadores"] as const;

function normalize(value: string) {
    return value
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, "")
        .toLowerCase();
}

export function HelpTopics() {
    const [query, setQuery] = useState("");
    const [audience, setAudience] = useState<(typeof audiences)[number]>("Todos");
    const terms = normalize(query).trim().split(/\s+/);
    const matches = topics.filter(
        ({ audience: target, question, answer }) =>
            (audience === "Todos" || audience === target) &&
            terms.every((term) => normalize(question + " " + answer).includes(term))
    );

    return (
        <section aria-labelledby="temas-ayuda" className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <h2 id="temas-ayuda" className="font-sans text-2xl font-bold tracking-tight">
                    Preguntas frecuentes
                </h2>
                <label className="relative block w-full sm:max-w-xs">
                    <span className="sr-only">Buscar en el Centro de ayuda</span>
                    <Search
                        className="text-meevent-ink pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                        aria-hidden="true"
                    />
                    <Input
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Busca un tema, por ejemplo QR"
                        className="h-11 border-[#ebdfe3] bg-white pl-9 shadow-none"
                    />
                </label>
            </div>
            <div
                role="group"
                aria-label="Temas por tipo de usuario"
                className="flex flex-wrap gap-2"
            >
                {audiences.map((item) => (
                    <Button
                        key={item}
                        type="button"
                        size="sm"
                        variant="outline"
                        aria-pressed={audience === item}
                        onClick={() => setAudience(item)}
                        className={cn(
                            audience === item && "text-meevent-ink border-rose-300 bg-rose-50"
                        )}
                    >
                        {item}
                    </Button>
                ))}
            </div>
            {matches.length > 0 ? (
                <Accordion
                    type="single"
                    collapsible
                    className="rounded-lg border border-[#ebdfe3] bg-white px-4 sm:px-5"
                >
                    {matches.map(({ id, question, answer, href, action }) => (
                        <AccordionItem key={id} value={id} className="border-[#eee4e8]">
                            <AccordionTrigger className="text-sm font-semibold sm:text-base">
                                {question}
                            </AccordionTrigger>
                            <AccordionContent className="max-w-3xl leading-relaxed text-[#624954]">
                                <p>{answer}</p>
                                {href && (
                                    <Link
                                        href={href}
                                        className="text-meevent-ink mt-2 inline-flex font-semibold hover:underline"
                                    >
                                        {action}
                                    </Link>
                                )}
                            </AccordionContent>
                        </AccordionItem>
                    ))}
                </Accordion>
            ) : (
                <p
                    role="status"
                    className="rounded-lg border border-[#ebdfe3] bg-white p-4 text-sm"
                >
                    No encontramos preguntas con esa búsqueda. Prueba con otras palabras o
                    selecciona «Todos».
                </p>
            )}
        </section>
    );
}
