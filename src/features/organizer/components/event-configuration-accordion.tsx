"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import { Accordion } from "@/shared/components/ui/accordion";
import styles from "./event-configuration-accordion.module.css";

export function EventConfigurationAccordion({ children }: { children: ReactNode }) {
    const root = useRef<HTMLDivElement>(null);
    const [value, setValue] = useState("");

    useEffect(() => {
        function openSection(hash: string) {
            const target = document.getElementById(hash.slice(1));
            if (target?.dataset.slot === "accordion-item" && root.current?.contains(target)) {
                setValue(target.id);
            }
        }
        const openLinkedSection = () => openSection(window.location.hash);
        function handleAnchor(event: MouseEvent) {
            if (
                !(event.target instanceof Element) ||
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey
            )
                return;
            const anchor = event.target.closest('a[href^="#"]');
            if (!(anchor instanceof HTMLAnchorElement)) return;
            openSection(anchor.hash);
        }

        const frame = requestAnimationFrame(openLinkedSection);
        window.addEventListener("hashchange", openLinkedSection);
        document.addEventListener("click", handleAnchor);
        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener("hashchange", openLinkedSection);
            document.removeEventListener("click", handleAnchor);
        };
    }, []);

    return (
        <Accordion
            ref={root}
            role="region"
            aria-label="Configuración del evento"
            type="single"
            collapsible
            value={value}
            onValueChange={setValue}
            className={styles.root}
        >
            {children}
        </Accordion>
    );
}
