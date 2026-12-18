import { z } from "zod"

import { PAGE_KEYS, storedPageContentSchema } from "@/lib/page-content"
import { POLICY_KEYS, SITE_CONTENT_KEYS } from "@/lib/site-content"

const shortText = z.string().trim().max(200)
const mediumText = z.string().trim().max(1000)
const longText = z.string().trim().max(10000)

const policyBlockSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("paragraph"), text: longText }),
  z.object({ type: z.literal("list"), items: z.array(mediumText).max(50) }),
])

const policySectionSchema = z.object({
  id: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(/^[a-z0-9-]+$/, "Section ids use lowercase letters, numbers and dashes."),
  title: shortText.min(1, "Enter a section title."),
  navLabel: shortText,
  blocks: z.array(policyBlockSchema).max(100),
  subsections: z
    .array(z.object({ title: shortText.min(1), blocks: z.array(policyBlockSchema).max(50) }))
    .max(20),
})

export const policyContentSchema = z.object({
  title: shortText.min(1),
  updated: shortText.default(""),
  metaTitle: shortText,
  metaDescription: mediumText,
  intro: z.array(longText).max(10),
  sections: z.array(policySectionSchema).min(1, "Add at least one section.").max(40),
})

export const siteContentSchemas = {
  ...(Object.fromEntries(PAGE_KEYS.map((key) => [key, storedPageContentSchema])) as Record<
    (typeof PAGE_KEYS)[number],
    typeof storedPageContentSchema
  >),
  ...(Object.fromEntries(POLICY_KEYS.map((key) => [key, policyContentSchema])) as Record<
    (typeof POLICY_KEYS)[number],
    typeof policyContentSchema
  >),
}

export type SiteContentSchemas = typeof siteContentSchemas

export const siteContentKeySchema = z.enum(SITE_CONTENT_KEYS as [string, ...string[]])
