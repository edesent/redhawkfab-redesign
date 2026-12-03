export type IndustryGallery = {
  slug: string;
  name: string;
  images: string[];
};

const images = (category: string, count: number) =>
  Array.from({ length: count }, (_, index) => "/industry-gallery/" + category + "-" + String(index + 1).padStart(2, "0") + ".jpg");

export const INDUSTRY_GALLERIES: IndustryGallery[] = [
  { slug: "automotive", name: "Automotive", images: images("automotive", 10) },
  { slug: "energy", name: "Energy", images: images("energy", 5).filter((image) => !image.endsWith("/energy-04.jpg")) },
  { slug: "industrial", name: "Industrial", images: [...images("industrial", 13).filter((image) => !image.endsWith("/industrial-11.jpg")), "/industries/industrial-v2.jpg"] },
  { slug: "maritime", name: "Maritime", images: images("agriculture", 3) },
  { slug: "agriculture", name: "AERO / DEFENSE", images: ["/industry-gallery/49000947-3974-46A9-A165-9E74B5F96393.png"] },
  { slug: "research-tech", name: "R&D / Tech", images: images("research-tech", 3) },
];

export const INDUSTRY_GALLERY_BY_SLUG = Object.fromEntries(
  INDUSTRY_GALLERIES.map((gallery) => [gallery.slug, gallery]),
) as Record<string, IndustryGallery>;
