import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Maintenance test — RedHawk Fab",
  robots: { index: false, follow: false },
};

/** A branch-only visual proof that a website update can be reviewed safely. */
export default function MaintenanceTestPage() {
  return (
    <main className="min-h-screen bg-ink px-5 py-16 text-chrome sm:px-8">
      <section className="mx-auto max-w-3xl border border-steel-700 bg-steel-900 p-8 shadow-2xl sm:p-14">
        <p className="label text-red">RedHawk Fab — test page</p>
        <div className="mt-6 border-y-4 border-[#f5b301] bg-[#f5b301] px-5 py-8 text-center text-ink shadow-[0_0_0_5px_#15191c]">
          <p className="display text-4xl font-black tracking-[0.08em] sm:text-6xl">MAINTENANCE</p>
          <p className="mt-2 text-sm font-bold uppercase tracking-[0.2em]">Test update only</p>
        </div>
        <p className="mt-8 text-lg leading-relaxed text-steel-300">
          This page proves that updates can be prepared on a safe review branch before anything is changed on the public website.
        </p>
        <p className="mt-4 text-sm text-steel-400">This test page is not linked from the live site and is marked for search engines not to index.</p>
      </section>
    </main>
  );
}
