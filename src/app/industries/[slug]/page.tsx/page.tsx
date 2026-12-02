import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Footer } from "@/components/Footer";
import { Nav } from "@/components/Nav";
import { INDUSTRY_GALLERIES, INDUSTRY_GALLERY_BY_SLUG } from "@/data/industry-galleries";
import { SITE } from "@/data/site";

type Params = { slug: string };

export function generateStaticParams(): Params[] {
  return INDUSTRY_GALLERIES.map((gallery) => ({ slug: gallery.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const gallery = INDUSTRY_GALLERY_BY_SLUG[slug];
  if (!gallery) return {};
  return {
    title: gallery.name + " Work | " + SITE.name,
    description: gallery.name + " fabrication work from " + SITE.name + ".",
  };
}

export default async function IndustryGalleryPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const gallery = INDUSTRY_GALLERY_BY_SLUG[slug];
  if (!gallery) notFound();

  return (
    <>
      <Nav />
      <main id="main">
        <section className="bg-ink pt-40 pb-16 md:pt-48 md:pb-20">
          <div className="wrap">
            <p className="eyebrow">
              <Link href="/#industries" className="hover:text-white">Industries</Link>
            </p>
            <h1 className="display display-xl mt-6">
              <span className="chrome">{gallery.name}</span> work
            </h1>
          </div>
        </section>

        <section className="bg-ink pb-24 md:pb-32">
          <div className="wrap">
            {gallery.images.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {gallery.images.map((src, index) => (
                  <a key={src} href={src} target="_blank" rel="noreferrer" className="group relative aspect-[4/3] overflow-hidden">
                    <Image src={src} alt={gallery.name + " fabrication work " + (index + 1)} fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
                    <span className="absolute inset-0 shadow-[inset_0_0_0_1px_rgba(233,235,238,0.1)] transition-shadow duration-300 group-hover:shadow-[inset_0_0_0_2px_var(--color-red)]" aria-hidden="true" />
                  </a>
                ))}
              </div>
            ) : null}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
