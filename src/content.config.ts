import { glob } from "astro/loaders";
import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { FOLDER_CATEGORY_TOKEN, withFolderCategories } from "./toolkit/posts/folderCategories";
import { generateNormalizedPostId } from "./toolkit/posts/postId";

const posts = defineCollection({
  loader: withFolderCategories(
    glob({
      pattern: "**/*.{md,mdx}",
      base: "src/posts",
      // 折叠「目录/同名文件」产生的双层 id，避免 /posts/X/X/ 重复 URL
      generateId: generateNormalizedPostId,
    }),
  ),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      reprintAuthor: z.string().trim().min(1).optional(),
      topic: z.string().optional(),
      kind: z.string().optional(),
      series: z.string().optional(),
      part: z.number().optional(),
      atlas: z.boolean().optional(),
      summaryFromDescription: z.boolean().optional(),
      doi: z.string().optional(),
      description: z.string().optional(),
      date: z.date().refine((date) => !Number.isNaN(date.getTime()), {
        message: "Invalid date format",
      }),
      updated: z.date().optional(),
      tags: z.array(z.string()).nullable().optional(),
      // 旧链接仅供回溯，不计入当前学科与关键词统计。
      legacyTags: z.array(z.string()).optional(),
      legacyCategories: z.array(z.string()).optional(),
      categories: z.preprocess(
        (categories) =>
          categories === FOLDER_CATEGORY_TOKEN ? [FOLDER_CATEGORY_TOKEN] : categories,
        z.array(z.string()).nullable().optional(),
      ),
      draft: z.boolean().optional(),
      cover: image().optional(),
      sticky: z.boolean().optional(),
      license: z
        .enum([
          "CC-BY-4.0",
          "CC-BY-SA-4.0",
          "CC-BY-ND-4.0",
          "CC-BY-NC-4.0",
          "CC-BY-NC-SA-4.0",
          "CC-BY-NC-ND-4.0",
          "NOREPRINT",
        ])
        .optional(),
      // 加密相关字段
      encrypted: z.boolean().default(false),
      password: z.string().optional(), // 构建时用于加密，不会输出到前端
    }),
});

// 动态/说说集合
const moments = defineCollection({
  loader: glob({
    pattern: "**/*.{md,mdx}",
    base: "src/moments",
  }),
  schema: ({ image }) =>
    z.object({
      date: z.date().refine((date) => !Number.isNaN(date.getTime()), {
        message: "Invalid date format",
      }),
      images: z.array(z.union([z.string(), image()])).optional(),
    }),
});

export const collections = {
  posts,
  moments,
};
