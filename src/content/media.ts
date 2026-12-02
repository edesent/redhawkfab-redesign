import media from "./media.json";

/** A site image and the crop position used by its container. */
export type MediaImage = {
  src: string;
  alt: string;
  position: string;
};

/**
 * This file is intentionally data-only. The owner photo manager edits
 * media.json, then commits it with the existing GitHub/Vercel publish flow.
 */
export type MediaConfig = {
  hero: MediaImage;
  work: MediaImage[];
  about: MediaImage;
  industries: MediaImage[];
  areas: MediaImage;
  serviceAreas: MediaImage;
};

export const MEDIA = media as MediaConfig;
