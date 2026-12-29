// Loads the site content once per build from CONTENT_DIR / CONTENT_MODE.

import { loadContent, resolveSource, type ContentSource, type SiteContent } from "./content.ts";

declare const __CONTENT_FIXTURE_DIR__: string;

let cachedSource: ContentSource | undefined;
let cached: Promise<SiteContent> | undefined;

function getSource(): ContentSource {
  cachedSource ??= resolveSource(process.env, __CONTENT_FIXTURE_DIR__);
  return cachedSource;
}

/** Returns true when the build renders the committed fixtures. */
export function isFixtureContent(): boolean {
  return getSource().fixture;
}

/** Returns the validated content; logs counts only. */
export function getSiteContent(): Promise<SiteContent> {
  cached ??= (async () => {
    const source = getSource();
    const { content, dropped } = await loadContent(source.dir, source.mode);
    const origin = source.fixture ? "fixture" : "CONTENT_DIR";
    console.log(`content: ${source.mode} mode (${origin}), ${content.projects.length} project(s)`);
    if (source.mode === "draft") console.log(`content: ${dropped} invalid item(s) dropped`);
    return content;
  })();
  return cached;
}
