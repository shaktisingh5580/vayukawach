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
export const briefSchema = z.object({
  greeting: z.string().max(600).optional(),
  sections: z.array(z.object({
    title: z.enum(sectionTitles),
    guidance: z.string().trim().min(10).max(600),
  }).strict()).min(1).max(6).refine(
    items => new Set(items.map(item => item.title)).size === items.length,
    'Duplicate section titles are not allowed',
  ),
}).strict()

export const planResponseSchema = z.object({
  source: z.enum(['gemini', 'unavailable']),
  greeting: z.string().max(160).nullable(),
  sections: z.array(z.object({ title: z.enum(sectionTitles), guidance: z.string() }).strict()).max(6),
  sources: z.array(z.enum(sourceIds)).max(5),
  reason: z.string().max(300).nullable(),
}).strict()
