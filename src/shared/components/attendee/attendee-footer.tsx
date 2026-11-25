import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUp, Facebook, Instagram, Mail, Music2 } from "lucide-react";
import { legalLinks } from "@/features/legal/links";
import { MeeventLogo, MeeventMonogram } from "@/shared/components/ui/MeeventLogo";

const socials = [
    { name: "Instagram", href: "https://www.instagram.com/meevent.com.pe/", Icon: Instagram },
    { name: "Facebook", href: "https://www.facebook.com/", Icon: Facebook },
    { name: "TikTok", href: "https://www.tiktok.com/", Icon: Music2 },
];

const footerLink =
    "block w-fit rounded-sm py-1 text-[#dfced8] underline-offset-4 hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose-300";
const contactLink =
    "grid size-9 shrink-0 sm:size-10 place-items-center rounded-lg border border-white/20 text-white transition-colors hover:border-rose-300 hover:bg-white/10 hover:text-rose-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-300";

export function AttendeeFooter() {
    const year = new Intl.DateTimeFormat("es-PE", {
        year: "numeric",
        timeZone: "America/Lima",
    }).format(new Date());

    return (
        <footer
            data-attendee-footer
            className="border-t border-[#412a3b] bg-[#211720] pb-[var(--attendee-footer-offset,0px)] text-[#fff7fb]"
        >
            <div className="mx-auto max-w-[86rem] px-4 sm:px-6 lg:px-8">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b border-white/15 py-3.5 sm:py-7">
                    <Link
                        href="/"
                        aria-label="Meevent, inicio"
                        className="flex w-fit items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose-300"
                    >
                        <MeeventMonogram className="size-7 sm:size-9" />
                        <MeeventLogo className="w-23 sm:w-27" showUnderline={false} />
                    </Link>
                    <a
                        href="#top"
                        className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-white/20 px-3 text-xs font-medium text-[#f4d4e0] transition-colors hover:border-rose-300 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose-300 sm:min-h-10 sm:text-sm"
                    >
                        <ArrowUp className="size-4" aria-hidden="true" />
                        Volver arriba
                    </a>
                </div>
                <div className="grid grid-cols-2 items-start gap-x-4 gap-y-4 py-4 sm:grid-cols-3 sm:gap-x-8 sm:gap-y-8 sm:py-11 lg:gap-x-12 lg:py-13">
                    <nav aria-label="Explorar Meevent" className="space-y-0.5 text-sm sm:space-y-3">
                        <p className="mb-1 text-base font-semibold sm:mb-4">Meevent</p>
                        <Link href="/" className={footerLink}>
                            Descubrir eventos
                        </Link>
                        <Link href="/sobre" className={footerLink}>
                            Sobre Meevent
                        </Link>
                        <Link href="/cuenta/entradas" className={footerLink}>
                            Mis entradas
                        </Link>
                    </nav>
                    <nav
                        aria-label="Documentos legales"
                        className="space-y-0.5 text-sm sm:space-y-3"
                    >
                        <p className="mb-1 text-base font-semibold sm:mb-4">Legal</p>
                        {Object.values(legalLinks).map(({ href, label }) => (
                            <Link key={href} href={href} className={footerLink}>
                                {label}
                            </Link>
                        ))}
                    </nav>
                    <div className="col-span-2 border-t border-white/15 pt-3.5 sm:col-span-1 sm:border-0 sm:pt-0">
                        <p className="text-base font-semibold">Redes y contacto</p>
                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 sm:mt-4 sm:block">
                            <div className="flex flex-wrap gap-1.5 sm:gap-2">
                                {socials.map(({ name, href, Icon }) => (
                                    <a
                                        key={name}
                                        href={href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        aria-label={name}
                                        className={contactLink}
                                    >
                                        <Icon className="size-4" aria-hidden="true" />
                                    </a>
                                ))}
                                <a
                                    href="mailto:team@meevent.com.pe"
                                    aria-label="Enviar correo a Meevent"
                                    className={contactLink}
                                >
                                    <Mail className="size-4" aria-hidden="true" />
                                </a>
                            </div>
                            <Link
                                href="/ayuda"
                                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-[#f8d7e3] px-2.5 text-xs font-semibold text-[#54182c] transition-colors hover:bg-[#ffe9f1] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose-300 sm:mt-5 sm:min-h-10 sm:gap-2 sm:px-3.5 sm:text-sm"
                            >
                                Centro de ayuda
                                <ArrowRight className="size-4" aria-hidden="true" />
                            </Link>
                        </div>
                    </div>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-white/15 py-3.5 sm:flex-wrap sm:gap-x-6 sm:gap-y-4 sm:py-6">
                    <Link
                        href="/libro-de-reclamaciones"
                        className="inline-flex shrink-0 rounded-md bg-white p-1 transition-colors hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-rose-300 sm:rounded-lg sm:p-2"
                    >
                        <Image
                            src="/ui/libro-de-reclamaciones.png"
                            alt="Libro de Reclamaciones"
                            width={645}
                            height={450}
                            sizes="(min-width: 640px) 104px, 80px"
                            className="h-auto w-20 sm:w-26"
                        />
                    </Link>
                    <p className="min-w-0 text-xs leading-snug text-[#dfced8] sm:text-sm sm:leading-relaxed">
                        © {year} Meevent. Todos los derechos reservados.
                    </p>
                </div>
            </div>
        </footer>
    );
}
