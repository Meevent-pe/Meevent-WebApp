import { FeaturesSection } from "@/app/(landing)/_components/FeaturesSection";
import { FooterSection } from "@/app/(landing)/_components/FooterSection";
import { HeroSection } from "@/app/(landing)/_components/HeroSection";
import { Navbar } from "@/app/(landing)/_components/Navbar";
import { db } from "@/app/(landing)/_lib/firebase-admin";
import { getSession } from "@/features/auth/session.server";

export const dynamic = "force-dynamic";

export default async function LandingPage() {
    const session = await getSession();
    const totalLeads = db
        ? ((await db.collection("stats").doc("leadsCounter").get()).data()?.total ?? 0)
        : 0;
    return (
        <main id="contenido-principal" tabIndex={-1}>
            <Navbar role={session?.role} />
            <HeroSection usersCount={totalLeads} role={session?.role} />
            <FeaturesSection />
            <FooterSection usersCount={totalLeads} />
        </main>
    );
}
