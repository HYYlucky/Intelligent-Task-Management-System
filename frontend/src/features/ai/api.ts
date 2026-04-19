import { apiFetch } from '../../lib/http'
import type { TaskPriority } from '../tasks/api'

export type ParseTaskResponse = {
  title: string
  description: string | null
  due_date: string | null
  priority: TaskPriority | null
  tags: string[]
  category: string | null
  confidence: number | null
}

export async function parseTask(text: string): Promise<ParseTaskResponse> {
  return apiFetch<ParseTaskResponse>('/api/ai/parse-task', {
    method: 'POST',
    body: JSON.stringify({ text }),
  })
}

export type SuggestMetadataResponse = {
  tags: string[]
  category: string | null
  priority: TaskPriority | null
  reason: string | null
  confidence: number | null
}

export async function suggestMetadata(payload: { title: string; description?: string }): Promise<SuggestMetadataResponse> {
  return apiFetch<SuggestMetadataResponse>('/api/ai/suggest-metadata', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export type BreakdownResponse = {
  subtasks: { title: string; status: string; sort_order: number }[]
  reason: string | null
  confidence: number | null
}

export async function breakdown(payload: { task_id?: number; title?: string; description?: string }): Promise<BreakdownResponse> {
  return apiFetch<BreakdownResponse>('/api/ai/breakdown', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export type SummarizeResponse = { summary: string }

export async function summarize(scope: 'today' | 'week'): Promise<SummarizeResponse> {
  return apiFetch<SummarizeResponse>('/api/ai/summarize', { method: 'POST', body: JSON.stringify({ scope }) })
}

export type SemanticSearchResponse = {
  mode: 'semantic' | 'keyword_fallback'
  items: { id: number; title: string; status: string; priority: string; tags: string[] }[]
  note: string | null
}

export async function semanticSearch(query: string, top_k = 5): Promise<SemanticSearchResponse> {
  return apiFetch<SemanticSearchResponse>('/api/tasks/semantic-search', {
    method: 'POST',
    body: JSON.stringify({ query, top_k }),
  })
}

