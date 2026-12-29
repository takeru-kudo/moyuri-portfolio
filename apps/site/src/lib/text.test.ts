import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { nonBlank, splitLines, splitParagraphs } from "./text.ts";

describe("splitLines", () => {
  it("splits on any newline and drops blank lines", () => {
    assert.deepEqual(splitLines(" a \r\nb\r\n\n c\r"), ["a", "b", "c"]);
    assert.deepEqual(splitLines(""), []);
    assert.deepEqual(splitLines(null), []);
    assert.deepEqual(splitLines(undefined), []);
  });
});

describe("splitParagraphs", () => {
  it("splits at blank lines", () => {
    assert.deepEqual(splitParagraphs("a\nb\n\nc\n \n\nd"), [["a", "b"], ["c"], ["d"]]);
    assert.deepEqual(splitParagraphs("\n\n"), []);
    assert.deepEqual(splitParagraphs(null), []);
  });
});

describe("nonBlank", () => {
  it("returns trimmed text or null", () => {
    assert.equal(nonBlank("  x "), "x");
    assert.equal(nonBlank("   "), null);
    assert.equal(nonBlank(null), null);
  });
});
