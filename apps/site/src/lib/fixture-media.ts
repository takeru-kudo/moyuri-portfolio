// Maps fixture media URLs to the committed files under fixtures/media (Vite glob import).

import type { ImageMetadata } from "astro";
import { getImage } from "astro:assets";
import type { Media } from "@portfolio/content-schema";
import { isFixtureContent } from "./load.ts";
import { baseName, fixtureFileName } from "./media.ts";

declare const __FIXTURE_MEDIA__: boolean;

const loaders: Record<string, () => Promise<ImageMetadata>> = __FIXTURE_MEDIA__
  ? import.meta.glob<ImageMetadata>("../../fixtures/media/*.{webp,png,jpg,jpeg}", { import: "default" })
  : {};

const byName = new Map(Object.entries(loaders).map(([key, load]) => [baseName(key), load]));

/** Returns the committed image for a fixture URL in a fixture build, otherwise null. */
export async function fixtureImage(url: string): Promise<ImageMetadata | null> {
  if (!isFixtureContent()) return null;
  const name = fixtureFileName(url);
  const load = name === null ? undefined : byName.get(name);
  return load ? await load() : null;
}

/** Returns a URL for the media at up to the given width: an optimized local file for fixtures, else the CMS URL. */
export async function mediaUrl(media: Media, width: number): Promise<string> {
  const local = await fixtureImage(media.url);
  if (local === null) return media.url;
  const image = await getImage({ src: local, width: Math.min(width, local.width), format: "webp" });
  return image.src;
}
