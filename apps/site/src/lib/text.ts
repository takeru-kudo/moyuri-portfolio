// Text helpers for CMS textarea fields.

/** Splits a newline-separated field into trimmed, non-empty lines. */
export function splitLines(value: string | null | undefined): string[] {
  if (!value) return [];
  return value
    .split(/\r\n|\r|\n/)
    .map((line) => line.trim())
    .filter((line) => line !== "");
}

/** Splits a field into paragraphs at blank lines; each paragraph is a list of lines. */
export function splitParagraphs(value: string | null | undefined): string[][] {
  if (!value) return [];
  return value
    .split(/(?:\r\n|\r|\n)\s*(?:\r\n|\r|\n)/)
    .map((paragraph) => splitLines(paragraph))
    .filter((lines) => lines.length > 0);
}

/** Returns the trimmed value, or null when it is missing or blank. */
export function nonBlank(value: string | null | undefined): string | null {
  const trimmed = value?.trim() ?? "";
  return trimmed === "" ? null : trimmed;
}
