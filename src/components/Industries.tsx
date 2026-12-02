import Image from "next/image";
import { MEDIA } from "@/content/media";

export function Industries() {
  return (
    <section id="industries" aria-label="Fabrication photo gallery" className="bg-ink py-24 md:py-32">
      <div className="wrap">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {MEDIA.industries.map((photo, i) => (
            <figure key={photo.src} className={`reveal reveal-d${(i % 3) + 1} relative aspect-[4/3] overflow-hidden`}>
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                style={{ objectPosition: photo.position }}
                className="object-cover"
              />
              <span className="absolute inset-0 shadow-[inset_0_0_0_1px_rgba(233,235,238,0.1)]" aria-hidden="true" />
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
