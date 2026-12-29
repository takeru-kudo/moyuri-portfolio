import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  VIDEO_ORIGIN,
  categoriesFileSchema,
  profileFileSchema,
  projectBlockSchema,
  projectSchema,
  projectsFileSchema,
  siteFileSchema,
} from "./index.ts";

const TS = "2026-01-01T00:00:00.000Z";
const published = { createdAt: TS, updatedAt: TS, publishedAt: TS, revisedAt: TS };

const category = { id: "cat1", ...published, name: "Illustration", slug: "illustration" };

function project(overrides: Record<string, unknown> = {}) {
  return {
    id: "p1",
    ...published,
    title: "Work",
    slug: "work-1",
    cover: { url: "https://images.microcms-assets.io/assets/x/y/a.png", width: 1200, height: 630 },
    summary: "Summary",
    body: "<p>Body</p>",
    category,
    order: 1,
    featured: true,
    ...overrides,
  };
}

describe("projectsFileSchema", () => {
  it("parses a full list", () => {
    const parsed = projectsFileSchema.parse({ contents: [project()], totalCount: 1 });
    assert.equal(parsed.contents[0]?.category?.slug, "illustration");
    assert.equal(parsed.contents[0]?.featured, true);
  });

  it("accepts empty optional fields in the forms microCMS returns", () => {
    const minimal = {
      id: "p2",
      createdAt: TS,
      updatedAt: TS,
      title: "Draft",
      slug: "draft",
      cover: { url: "https://images.microcms-assets.io/a.svg" },
    };
    const parsed = projectSchema.parse(minimal);
    assert.equal(parsed.featured, false);
    assert.equal(parsed.publishedAt, undefined);
    const nulls = projectSchema.parse({ ...minimal, summary: null, body: null, category: null, order: null });
    assert.equal(nulls.category, null);
    assert.equal(projectSchema.parse({ ...minimal, summary: "", body: "" }).summary, "");
  });

  it("strips unknown fields", () => {
    const parsed = projectSchema.parse(project({ extra: 1 }));
    assert.ok(!("extra" in parsed));
  });

  it("rejects invalid items", () => {
    const bad: Array<Record<string, unknown>> = [
      { slug: "Bad_Slug" },
      { slug: "a--b" },
      { slug: "" },
      { title: "" },
      { title: "x".repeat(101) },
      { summary: "x".repeat(301) },
      { order: -1 },
      { order: 10000 },
      { order: 1.5 },
      { cover: undefined },
      { cover: { url: "http://insecure.example/a.png" } },
      { cover: { url: "javascript:alert(1)" } },
      { category: { id: "c", ...published, name: "", slug: "c" } },
      { id: "" },
      { createdAt: "yesterday" },
      { featured: "yes" },
    ];
    for (const overrides of bad) {
      const result = projectSchema.safeParse(project(overrides));
      assert.equal(result.success, false, JSON.stringify(overrides));
    }
  });

  it("rejects totalCount mismatch and duplicate ids or slugs", () => {
    assert.equal(projectsFileSchema.safeParse({ contents: [project()], totalCount: 2 }).success, false);
    const dupId = projectsFileSchema.safeParse({
      contents: [project(), project({ slug: "other" })],
      totalCount: 2,
    });
    assert.equal(dupId.success, false);
    const dupSlug = projectsFileSchema.safeParse({
      contents: [project(), project({ id: "p9" })],
      totalCount: 2,
    });
    assert.equal(dupSlug.success, false);
    assert.deepEqual(dupSlug.error?.issues.map((i) => i.path), [["contents", 1, "slug"]]);
  });

  it("does not include input values in error messages", () => {
    const secret = "SECRET_DRAFT_TITLE";
    const result = projectsFileSchema.safeParse({
      contents: [project({ slug: secret, title: secret.repeat(10) })],
      totalCount: 1,
    });
    assert.equal(result.success, false);
    assert.ok(!JSON.stringify(result.error?.issues).includes(secret));
  });
});

describe("categoriesFileSchema", () => {
  it("parses and validates", () => {
    assert.equal(categoriesFileSchema.parse({ contents: [category], totalCount: 1 }).totalCount, 1);
    assert.equal(categoriesFileSchema.parse({ contents: [], totalCount: 0 }).contents.length, 0);
    assert.equal(
      categoriesFileSchema.safeParse({ contents: [{ ...category, name: "x".repeat(51) }], totalCount: 1 })
        .success,
      false,
    );
    assert.equal(categoriesFileSchema.safeParse({ items: [], totalCount: 0 }).success, false);
  });
});

describe("object APIs", () => {
  it("parses profile and site", () => {
    assert.equal(profileFileSchema.parse({ ...published, name: "Moyuri", bio: "Hello" }).name, "Moyuri");
    assert.equal(profileFileSchema.parse({ ...published }).bio, undefined);
    assert.equal(siteFileSchema.parse({ ...published, tagline: "" }).tagline, "");
  });

  it("enforces length limits", () => {
    assert.equal(profileFileSchema.safeParse({ ...published, bio: "x".repeat(2001) }).success, false);
    assert.equal(profileFileSchema.safeParse({ ...published, name: "x".repeat(51) }).success, false);
    assert.equal(siteFileSchema.safeParse({ ...published, tagline: "x".repeat(101) }).success, false);
    assert.equal(siteFileSchema.safeParse({ tagline: "x" }).success, false);
  });
});

const IMAGE = { url: "https://images.microcms-assets.io/assets/x/y/a.png", width: 600, height: 800 };
const VIDEO = `${VIDEO_ORIGIN}/videos/a.mp4`;

describe("project detail fields", () => {
  it("parses year, lead, disciplines and deliverables", () => {
    const parsed = projectSchema.parse(
      project({ year: 2025, lead: "Lead", intro: "Intro\nMore", disciplines: "A\nB", deliverables: "C" }),
    );
    assert.equal(parsed.year, 2025);
    assert.equal(parsed.intro, "Intro\nMore");
    assert.equal(parsed.lead, "Lead");
    assert.equal(parsed.disciplines, "A\nB");
    assert.equal(parsed.deliverables, "C");
    const nulls = projectSchema.parse(
      project({ year: null, lead: null, intro: null, disciplines: null, deliverables: null, blocks: null }),
    );
    assert.equal(nulls.year, null);
    assert.equal(nulls.blocks, null);
    assert.equal(projectSchema.parse(project()).blocks, undefined);
  });

  it("rejects invalid detail fields", () => {
    const bad: Array<Record<string, unknown>> = [
      { year: 1899 },
      { year: 2101 },
      { year: 2025.5 },
      { year: "2025" },
      { lead: "x".repeat(201) },
      { intro: "x".repeat(2001) },
      { disciplines: "x".repeat(1001) },
      { deliverables: "x".repeat(1001) },
      { blocks: "text" },
      { blocks: [{ fieldId: "unknown" }] },
      { blocks: Array.from({ length: 201 }, () => ({ fieldId: "numbered", title: "t" })) },
    ];
    for (const overrides of bad) {
      assert.equal(projectSchema.safeParse(project(overrides)).success, false, JSON.stringify(overrides).slice(0, 80));
    }
  });
});

describe("projectBlockSchema", () => {
  it("parses every block type", () => {
    const blocks = [
      { fieldId: "heading", label: "Challenge", headline: "Headline" },
      { fieldId: "heading", label: "Process" },
      { fieldId: "subheading", headline: "Headline only" },
      { fieldId: "figureText", media: IMAGE, caption: "Caption", body: "<p>Body</p>", side: ["right"] },
      { fieldId: "figureText", media: IMAGE, body: "<p>Body</p>" },
      { fieldId: "text", body: "<p>Body</p>" },
      { fieldId: "figures", items: [{ image: IMAGE, caption: "Caption" }], aspect: "portrait", captionPosition: "above" },
      { fieldId: "video", src: VIDEO, poster: IMAGE, caption: "Clip" },
      { fieldId: "video", src: VIDEO },
      { fieldId: "numbered", title: "Step" },
    ];
    const parsed = projectSchema.parse(project({ blocks })).blocks ?? [];
    assert.deepEqual(
      parsed.map((block) => block.fieldId),
      ["heading", "heading", "subheading", "figureText", "figureText", "text", "figures", "video", "video", "numbered"],
    );
    const [right, left] = parsed.filter((block) => block.fieldId === "figureText");
    assert.equal(right?.side, "right");
    assert.equal(left?.side, "left");
  });

  it("accepts microCMS select arrays and defaults empty selects", () => {
    const base = { fieldId: "figures", items: [{ image: IMAGE }] };
    const single = projectBlockSchema.parse({ ...base, aspect: ["wide"], captionPosition: ["above"] });
    assert.ok(single.fieldId === "figures");
    assert.equal(single.aspect, "wide");
    assert.equal(single.captionPosition, "above");
    for (const empty of [{}, { aspect: [], captionPosition: [] }, { aspect: null, captionPosition: null }]) {
      const parsed = projectBlockSchema.parse({ ...base, ...empty });
      assert.ok(parsed.fieldId === "figures");
      assert.equal(parsed.aspect, "landscape");
      assert.equal(parsed.captionPosition, "below");
    }
  });

  it("rejects invalid blocks", () => {
    const items = [{ image: IMAGE }];
    const bad: Array<Record<string, unknown>> = [
      { fieldId: "heading", label: "" },
      { fieldId: "heading" },
      { fieldId: "heading", label: " ", headline: null },
      { fieldId: "heading", label: "x".repeat(51) },
      { fieldId: "heading", label: "L", headline: "x".repeat(201) },
      { fieldId: "heading", headline: "Headline without label" },
      { fieldId: "heading", label: null, headline: "Headline" },
      { fieldId: "subheading" },
      { fieldId: "subheading", headline: "" },
      { fieldId: "subheading", headline: "  " },
      { fieldId: "subheading", headline: null },
      { fieldId: "subheading", headline: "x".repeat(201) },
      { fieldId: "subheading", label: "Label only" },
      { fieldId: "text" },
      { fieldId: "text", body: 1 },
      { fieldId: "figures", items: [] },
      { fieldId: "figures", items: [...items, ...items, ...items, ...items] },
      { fieldId: "figures", items: [{ image: { url: "http://insecure.example/a.png" } }] },
      { fieldId: "figures", items: [{ image: IMAGE, caption: "x".repeat(201) }] },
      { fieldId: "figures", items, aspect: "square" },
      { fieldId: "figures", items, aspect: ["portrait", "wide"] },
      { fieldId: "figures", items, captionPosition: "left" },
      { fieldId: "video", src: "https://example.com/a.mp4" },
      { fieldId: "video", src: "http://media.moyuri-kudo.com/a.mp4" },
      { fieldId: "video", src: "https://user:pass@media.moyuri-kudo.com/a.mp4" },
      { fieldId: "video", src: "https://media.moyuri-kudo.com.evil.example/a.mp4" },
      { fieldId: "video", src: "javascript:alert(1)" },
      { fieldId: "video", src: "not a url" },
      { fieldId: "video", src: "" },
      { fieldId: "video" },
      { fieldId: "video", src: VIDEO, poster: { url: "http://insecure.example/a.png" } },
      { fieldId: "figureText", body: "<p>b</p>" },
      { fieldId: "figureText", media: IMAGE },
      { fieldId: "figureText", media: { url: "http://insecure.example/a.png" }, body: "b" },
      { fieldId: "figureText", media: IMAGE, body: "b", side: "center" },
      { fieldId: "figureText", media: IMAGE, body: "b", caption: "x".repeat(201) },
      { fieldId: "numbered", title: "" },
      { fieldId: "numbered", title: "x".repeat(201) },
      { label: "no field id" },
    ];
    for (const block of bad) {
      assert.equal(projectBlockSchema.safeParse(block).success, false, JSON.stringify(block).slice(0, 80));
    }
  });
});

describe("profile and site detail fields", () => {
  const timeline = [
    { period: "2021 - 2022", body: "Body", note: "Note" },
    { period: "2023.4", body: "" },
    { period: "2024" },
    { period: "2025", body: null },
  ];

  it("parses the about page fields", () => {
    const parsed = profileFileSchema.parse({
      ...published,
      nameJa: "名前",
      homeIntro: "Intro",
      statement: "Statement",
      intro: "Intro",
      portrait: IMAGE,
      timeline,
      gallery: [IMAGE, IMAGE],
    });
    assert.equal(parsed.nameJa, "名前");
    assert.equal(parsed.timeline?.length, 4);
    assert.equal(parsed.timeline?.[2]?.body, undefined);
    assert.equal(parsed.timeline?.[1]?.note, undefined);
    assert.equal(parsed.gallery?.length, 2);
    const nulls = profileFileSchema.parse({ ...published, portrait: null, timeline: null, gallery: null });
    assert.equal(nulls.portrait, null);
  });

  it("rejects invalid about page fields", () => {
    const bad: Array<Record<string, unknown>> = [
      { nameJa: "x".repeat(51) },
      { homeIntro: "x".repeat(1001) },
      { statement: "x".repeat(201) },
      { intro: "x".repeat(2001) },
      { portrait: { url: "http://insecure.example/a.png" } },
      { timeline: [{ period: "", body: "b" }] },
      { timeline: [{ body: "b" }] },
      { timeline: [{ period: "p", body: "x".repeat(1001) }] },
      { timeline: [{ period: "p", body: "b", note: "x".repeat(501) }] },
      { timeline: Array.from({ length: 51 }, () => ({ period: "p", body: "b" })) },
      { gallery: [{ url: "javascript:alert(1)" }] },
      { gallery: Array.from({ length: 21 }, () => IMAGE) },
    ];
    for (const overrides of bad) {
      assert.equal(profileFileSchema.safeParse({ ...published, ...overrides }).success, false, JSON.stringify(overrides).slice(0, 80));
    }
  });

  it("parses the site fields and treats empty links as missing", () => {
    const parsed = siteFileSchema.parse({
      ...published,
      heroLines: "a\nb",
      email: "hello@example.com",
      linkedinUrl: "https://www.linkedin.com/in/example",
    });
    assert.equal(parsed.heroLines, "a\nb");
    assert.equal(parsed.email, "hello@example.com");
    const empty = siteFileSchema.parse({ ...published, email: "", linkedinUrl: "" });
    assert.equal(empty.email, null);
    assert.equal(empty.linkedinUrl, null);
    assert.equal(siteFileSchema.parse({ ...published }).email, undefined);
  });

  it("rejects invalid site fields", () => {
    const bad: Array<Record<string, unknown>> = [
      { heroLines: "x".repeat(501) },
      { email: "not an email" },
      { email: "javascript:alert(1)" },
      { linkedinUrl: "http://www.linkedin.com/in/example" },
      { linkedinUrl: "javascript:alert(1)" },
    ];
    for (const overrides of bad) {
      assert.equal(siteFileSchema.safeParse({ ...published, ...overrides }).success, false, JSON.stringify(overrides));
    }
  });
});
