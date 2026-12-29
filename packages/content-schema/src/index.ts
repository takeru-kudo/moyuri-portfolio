// Zod schemas for the microCMS JSON files written by tools/fetch-content.

import { z } from "zod";

export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const dateTime = z.iso.datetime({ offset: true });

/** System fields of a content object. publishedAt/revisedAt are absent on never-published drafts. */
const systemFields = {
  createdAt: dateTime,
  updatedAt: dateTime,
  publishedAt: dateTime.optional(),
  revisedAt: dateTime.optional(),
};

const contentId = z.string().min(1);

const slug = z.string().min(1).max(64).regex(SLUG_PATTERN);

const optionalText = (max: number) => z.string().max(max).nullish();

export const mediaSchema = z.object({
  url: z.url({ protocol: /^https$/ }),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  alt: z.string().nullish(),
});

/** Origin that video block sources must use. */
export const VIDEO_ORIGIN = "https://media.moyuri-kudo.com";

const httpsUrl = z.url({ protocol: /^https$/ });

/** Maps "" to null so that an empty optional field validates as missing. */
function emptyAsNull<T extends z.ZodType>(schema: T) {
  return z.preprocess((value) => (value === "" ? null : value), schema.nullish());
}

/** microCMS select field: a value or a 0-1 element array; missing or empty gives the fallback. */
function selectField<const T extends readonly [string, ...string[]]>(values: T, fallback: T[number]) {
  return z.preprocess(
    (value) => {
      if (value === null) return undefined;
      if (!Array.isArray(value)) return value;
      if (value.length === 0) return undefined;
      return value.length === 1 ? value[0] : value;
    },
    z.enum(values).default(fallback as z.infer<z.ZodEnum<{ [K in T[number]]: K }>>),
  );
}

const videoUrl = httpsUrl.refine((value) => {
  const url = URL.parse(value);
  if (url === null) return false;
  return url.origin === VIDEO_ORIGIN && url.username === "" && url.password === "";
}, "video must be served from the media origin");

export const categorySchema = z.object({
  id: contentId,
  ...systemFields,
  name: z.string().min(1).max(50),
  slug,
});

export const FIGURE_ASPECTS = ["portrait", "landscape", "wide"] as const;
export const CAPTION_POSITIONS = ["above", "below"] as const;
export const FIGURE_SIDES = ["left", "right"] as const;

const headingBlock = z.object({
  fieldId: z.literal("heading"),
  label: z.string().trim().min(1).max(50),
  headline: optionalText(200),
});

const subheadingBlock = z.object({
  fieldId: z.literal("subheading"),
  headline: z.string().trim().min(1).max(200),
});

const textBlock = z.object({
  fieldId: z.literal("text"),
  body: z.string(),
});

const figuresBlock = z.object({
  fieldId: z.literal("figures"),
  items: z
    .array(z.object({ image: mediaSchema, caption: optionalText(200) }))
    .min(1)
    .max(3),
  aspect: selectField(FIGURE_ASPECTS, "landscape"),
  captionPosition: selectField(CAPTION_POSITIONS, "below"),
});

const figureTextBlock = z.object({
  fieldId: z.literal("figureText"),
  media: mediaSchema,
  caption: optionalText(200),
  body: z.string(),
  side: selectField(FIGURE_SIDES, "left"),
});

const videoBlock = z.object({
  fieldId: z.literal("video"),
  src: videoUrl,
  poster: mediaSchema.nullish(),
  caption: optionalText(200),
});

const numberedBlock = z.object({
  fieldId: z.literal("numbered"),
  title: z.string().min(1).max(200),
});

/** One entry of a project's repeated custom field, discriminated by fieldId. */
export const projectBlockSchema = z.discriminatedUnion("fieldId", [
  headingBlock,
  subheadingBlock,
  textBlock,
  figuresBlock,
  figureTextBlock,
  videoBlock,
  numberedBlock,
]);

export const projectSchema = z.object({
  id: contentId,
  ...systemFields,
  title: z.string().min(1).max(100),
  slug,
  cover: mediaSchema,
  summary: optionalText(300),
  lead: optionalText(200),
  intro: optionalText(2000),
  body: z.string().nullish(),
  blocks: z.array(projectBlockSchema).max(200).nullish(),
  category: categorySchema.nullish(),
  year: z.number().int().min(1900).max(2100).nullish(),
  disciplines: optionalText(1000),
  deliverables: optionalText(1000),
  order: z.number().int().min(0).max(9999).nullish(),
  featured: z.boolean().default(false),
});

export const timelineEntrySchema = z.object({
  period: z.string().min(1).max(50),
  body: optionalText(1000),
  note: optionalText(500),
});

export const profileSchema = z.object({
  ...systemFields,
  name: optionalText(50),
  nameJa: optionalText(50),
  homeIntro: optionalText(1000),
  statement: optionalText(200),
  intro: optionalText(2000),
  bio: optionalText(2000),
  portrait: mediaSchema.nullish(),
  timeline: z.array(timelineEntrySchema).max(50).nullish(),
  gallery: z.array(mediaSchema).max(20).nullish(),
});

export const siteSchema = z.object({
  ...systemFields,
  tagline: optionalText(100),
  heroLines: optionalText(500),
  email: emptyAsNull(z.email().max(254)),
  linkedinUrl: emptyAsNull(httpsUrl),
});

/** List file wrapper: totalCount equals contents.length; ids and slugs are unique. */
function listSchema<T extends z.ZodType<{ id: string; slug: string }>>(item: T) {
  return z
    .object({
      contents: z.array(item),
      totalCount: z.number().int().nonnegative(),
    })
    .superRefine((list, ctx) => {
      if (list.totalCount !== list.contents.length) {
        ctx.addIssue({
          code: "custom",
          path: ["totalCount"],
          message: "totalCount does not match the number of contents",
        });
      }
      const ids = new Set<string>();
      const slugs = new Set<string>();
      list.contents.forEach((entry, index) => {
        if (ids.has(entry.id)) {
          ctx.addIssue({ code: "custom", path: ["contents", index, "id"], message: "duplicate id" });
        }
        if (slugs.has(entry.slug)) {
          ctx.addIssue({ code: "custom", path: ["contents", index, "slug"], message: "duplicate slug" });
        }
        ids.add(entry.id);
        slugs.add(entry.slug);
      });
    });
}

export const categoriesFileSchema = listSchema(categorySchema);
export const projectsFileSchema = listSchema(projectSchema);
export const profileFileSchema = profileSchema;
export const siteFileSchema = siteSchema;

export type Media = z.output<typeof mediaSchema>;
export type Category = z.output<typeof categorySchema>;
export type Project = z.output<typeof projectSchema>;
export type Profile = z.output<typeof profileSchema>;
export type Site = z.output<typeof siteSchema>;
export type CategoriesFile = z.output<typeof categoriesFileSchema>;
export type ProjectsFile = z.output<typeof projectsFileSchema>;
export type ProjectBlock = z.output<typeof projectBlockSchema>;
export type TimelineEntry = z.output<typeof timelineEntrySchema>;
