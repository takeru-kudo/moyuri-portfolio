import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { MEDIA_ORIGIN } from "@portfolio/security-headers";
import { VIDEO_ORIGIN } from "@portfolio/content-schema";
import { FIXTURE_MEDIA_PREFIX, baseName, fixtureFileName } from "./media.ts";

describe("fixtureFileName", () => {
  it("returns the file name of fixture URLs only", () => {
    assert.equal(fixtureFileName(`${FIXTURE_MEDIA_PREFIX}cover-1.webp`), "cover-1.webp");
    assert.equal(fixtureFileName("https://images.microcms-assets.io/assets/abc/def/cover-1.webp"), null);
    assert.equal(fixtureFileName(`${FIXTURE_MEDIA_PREFIX}../secret.webp`), null);
    assert.equal(fixtureFileName(`${FIXTURE_MEDIA_PREFIX}sub/a.webp`), null);
    assert.equal(fixtureFileName(`${FIXTURE_MEDIA_PREFIX}a.webp?x=1`), null);
    assert.equal(fixtureFileName(`${FIXTURE_MEDIA_PREFIX}a.svg`), null);
  });
});

describe("baseName", () => {
  it("returns the last path segment", () => {
    assert.equal(baseName("../../fixtures/media/a.webp"), "a.webp");
    assert.equal(baseName("a.webp"), "a.webp");
  });
});

describe("VIDEO_ORIGIN", () => {
  it("matches the CSP media origin", () => {
    assert.equal(VIDEO_ORIGIN, MEDIA_ORIGIN);
  });
});
