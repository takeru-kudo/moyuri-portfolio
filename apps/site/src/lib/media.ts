// Resolves CMS media URLs that point at committed fixture files.

export const FIXTURE_MEDIA_PREFIX = "https://images.microcms-assets.io/assets/fixture/";

const FIXTURE_FILE_RE = /^[a-z0-9][a-z0-9-]*\.(?:webp|png|jpe?g)$/;

/** Returns the fixture file name of a fixture media URL, or null for any other URL. */
export function fixtureFileName(url: string): string | null {
  if (!url.startsWith(FIXTURE_MEDIA_PREFIX)) return null;
  const name = url.slice(FIXTURE_MEDIA_PREFIX.length);
  return FIXTURE_FILE_RE.test(name) ? name : null;
}

/** Returns the base name of a module path such as "../../fixtures/media/a.webp". */
export function baseName(modulePath: string): string {
  return modulePath.slice(modulePath.lastIndexOf("/") + 1);
}
