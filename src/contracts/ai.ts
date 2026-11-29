import { z } from 'zod'
import { SOURCE_METADATA } from '../constants/sources.js'

export const sectionTitles = [
  'Morning routine', 'Commute', 'Outdoor activity', 'Indoor environment',
  'School and children', 'Elderly precautions', 'Evening routine', 'Night-time environment',
] as const

const sourceIds = Object.keys(SOURCE_METADATA) as [keyof typeof SOURCE_METADATA, ...(keyof typeof SOURCE_METADATA)[]]
export const chatResponseSchema = z.object({
  source: z.enum(['gemini', 'fallback']),
  answer: z.string().min(1).max(1800),
  sources: z.array(z.enum(sourceIds)).max(5),
}).strict()
const sectionSchema = z.object({
  title: z.enum(sectionTitles),
  guidance: z.string().trim().min(10).max(600),
}).strict()

const uniqueSections = z.array(sectionSchema).min(1).max(6).refine(
  items => new Set(items.map(item => item.title)).size === items.length,
  'Duplicate section titles are not allowed',
)

export const briefSchema = z.object({
  greeting: z.string().max(600).optional(),
  sections: uniqueSections,
}).strict()

export const planResponseSchema = z.discriminatedUnion('source', [
  z.object({
    source: z.literal('gemini'),
    greeting: z.string().max(160).nullable(),
    sections: uniqueSections,
    sources: z.array(z.enum(sourceIds)).max(5),
    reason: z.null(),
  }).strict(),
  z.object({
    source: z.literal('unavailable'),
    greeting: z.null(),
    sections: z.tuple([]),
    sources: z.tuple([]),
    reason: z.string().trim().min(1).max(300),
  }).strict(),
])

export type BriefSection = z.infer<typeof sectionSchema>
export type PlanResponse = z.infer<typeof planResponseSchema>
export type ChatResponse = z.infer<typeof chatResponseSchema>
