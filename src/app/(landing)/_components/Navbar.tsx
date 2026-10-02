"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence, Transition } from "motion/react";
import { MeeventLogo } from "@/shared/components/ui/MeeventLogo";
import { EarlyAccessButton } from "./EarlyAccessButton";
import { AccountNavigation } from "@/features/auth/components/account-navigation";
import type { UserRole } from "@/features/auth/lib/session-claims";

const springTransition: Transition = {
    type: "spring",
    stiffness: 450,
    damping: 35,
    mass: 1,
};

export const Navbar = ({ role }: { role?: UserRole }) => {
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const handleScroll = () => {
            setIsVisible(window.scrollY > 600);
        };

        window.addEventListener("scroll", handleScroll);
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    return (
        <AnimatePresence>
            {isVisible && (
                <motion.nav
                    initial={{ y: -100, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -100, opacity: 0 }}
                    transition={springTransition}
                    className="fixed top-0 left-0 z-50 w-full border-b border-[#750013]/5 bg-white/80 px-4 py-4 shadow-sm backdrop-blur-md"
                >
                    <div className="mx-auto flex max-w-272 items-center justify-between xl:w-full">
                        <MeeventLogo className="text-meevent-primary w-24" />
                        <div className="flex items-center gap-3">
                            <AccountNavigation role={role} />
                            <a href="#early-access-form-footer" className="hidden sm:block">
                                <EarlyAccessButton className="scale-90" />
                            </a>
                        </div>
                    </div>
                </motion.nav>
            )}
        </AnimatePresence>
    );
};
