import { Nav } from "@/components/Nav";
import { Hero } from "@/components/Hero";
import { Capabilities } from "@/components/Capabilities";
import { Work } from "@/components/Work";
import { Mission } from "@/components/Mission";
import { Industries } from "@/components/Industries";
import { Process } from "@/components/Process";
import { Areas } from "@/components/Areas";
import { Quote } from "@/components/Quote";
import { Footer } from "@/components/Footer";
import { Schema } from "@/components/Schema";

export default function Home() {
  return (
    <>
      <Nav />
      <aside role="status" aria-label="Maintenance notice" className="relative z-30 border-y-4 border-[#f5b301] bg-[#f5b301] px-4 py-3 text-center text-ink shadow-[0_0_0_4px_#15191c]">
        <p className="display text-2xl font-black tracking-[0.12em] sm:text-3xl">MAINTENANCE</p>
        <p className="mt-1 text-xs font-bold uppercase tracking-[0.16em] sm:text-sm">Site updates are in progress</p>
      </aside>
      <main id="main">
        <Hero />
        <Capabilities />
        <Work />
        <Mission />
        <Industries />
        <Process />
        <Areas />
        <Quote />
      </main>
      <Footer />
      <Schema />
    </>
  );
}
