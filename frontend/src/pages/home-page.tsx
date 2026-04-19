/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useMemo, useState } from 'react'

import { parseTask, summarize, type ParseTaskResponse } from '../features/ai/api'
import { createTask, listTasks, type TaskListItem } from '../features/tasks/api'
import { PriorityPill } from '../components/priority-pill'
import { StatusPill } from '../components/status-pill'

function TagChip({ children }: { children: string }) {
  return (
    <span className="inline-flex items-center rounded-full border border-brand-primary/15 bg-white px-2.5 py-1 text-xs font-medium text-brand-text shadow-soft">
      {children}
    </span>
  )
}

function PriorityChip({ priority }: { priority: ParseTaskResponse['priority'] }) {
  const p = priority ?? null
  const palette =
    p === 'high'
      ? 'border-brand-primary/30 bg-brand-primary text-white'
      : p === 'medium'
        ? 'border-brand-primary/20 bg-brand-primary/15 text-brand-text'
        : p === 'low'
          ? 'border-brand-primary/15 bg-brand-primary/5 text-brand-text/80'
          : 'border-brand-primary/15 bg-white text-brand-text/70'

  const label = p ? `priority: ${p}` : 'priority: —'

  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-medium shadow-soft ${palette}`}>
      {label}
    </span>
  )
}

function formatMaybeDateTime(value: string) {
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return d.toLocaleString()
}

export function HomePage() {
  const [summaryScope, setSummaryScope] = useState<'today' | 'week'>('today')
  const [summaryText, setSummaryText] = useState<string>('')
  const [summaryLoading, setSummaryLoading] = useState(false)
  const [summaryError, setSummaryError] = useState<string | null>(null)

  const [recent, setRecent] = useState<TaskListItem[]>([])
  const [recentLoading, setRecentLoading] = useState(false)
  const [recentError, setRecentError] = useState<string | null>(null)

  const [nlText, setNlText] = useState('Remind me to buy groceries tomorrow at 3pm, high priority')
  const [parseLoading, setParseLoading] = useState(false)
  const [parseError, setParseError] = useState<string | null>(null)
  const [parseResult, setParseResult] = useState<ParseTaskResponse | null>(null)
  const [createLoading, setCreateLoading] = useState(false)
  const [createMsg, setCreateMsg] = useState<string | null>(null)

  const tagList = useMemo(() => (parseResult?.tags ?? []).filter(Boolean), [parseResult])

  async function loadSummary(scope: 'today' | 'week') {
    setSummaryScope(scope)
    setSummaryLoading(true)
    setSummaryError(null)
    try {
      const res = await summarize(scope)
      setSummaryText(res.summary)
    } catch (e) {
      setSummaryError(e instanceof Error ? e.message : 'Failed to summarize')
    } finally {
      setSummaryLoading(false)
    }
  }

  async function loadRecent() {
    setRecentLoading(true)
    setRecentError(null)
    try {
      const res = await listTasks({ page: 1, page_size: 8, sort_by: 'updated_at', sort_order: 'desc' })
      setRecent(res.items)
    } catch (e) {
      setRecentError(e instanceof Error ? e.message : 'Failed to load tasks')
    } finally {
      setRecentLoading(false)
    }
  }

  useEffect(() => {
    void loadSummary('today')
    void loadRecent()
  }, [])

  async function onParse() {
    if (!nlText.trim()) return
    setParseLoading(true)
    setParseError(null)
    setCreateMsg(null)
    try {
      const res = await parseTask(nlText.trim())
      setParseResult(res)
    } catch (e) {
      setParseError(e instanceof Error ? e.message : 'Parse failed')
    } finally {
      setParseLoading(false)
    }
  }

  async function onCreateFromParse() {
    const p = parseResult
    if (!p) return
    setCreateLoading(true)
    setParseError(null)
    setCreateMsg(null)
    try {
      const created = await createTask({
        title: p.title,
        description: p.description ?? undefined,
        priority: p.priority ?? undefined,
        tags: Array.isArray(p.tags) ? p.tags : undefined,
        category: p.category ?? undefined,
        due_date: p.due_date ?? undefined,
        status: 'pending',
      })
      setCreateMsg(`Created task #${created.id}`)
      await loadRecent()
    } catch (e) {
      setParseError(e instanceof Error ? e.message : 'Create failed')
    } finally {
      setCreateLoading(false)
    }
  }

  return (
    <div className="grid gap-6">
      <section className="rounded-2xl border border-brand-primary/10 bg-white p-6 shadow-soft">
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-semibold text-brand-text md:text-3xl">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-brand-primary/15 bg-brand-bg shadow-soft">
                <span className="animate-bounce">👋</span>
              </span>
              Welcome to Intelligent Task Management System
              <span className="relative inline-flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-primary/40 opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-brand-primary" />
              </span>
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-brand-text/70">
              ✨ Use AI to create, break down, and find tasks faster—stay focused and ship more.
            </p>
          </div>
          <a
            className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-brand-primary/20 bg-white px-4 py-2 text-sm font-medium text-brand-text shadow-soft transition-colors hover:bg-brand-bg"
            href="http://localhost:8000/health"
            target="_blank"
            rel="noreferrer"
          >
            Check /health
          </a>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-brand-primary/10 bg-white p-6 shadow-soft lg:col-span-2">
          <div className="text-sm font-semibold text-brand-text">AI Quick Create</div>
          <p className="mt-1 text-xs text-brand-text/70">Describe what you want to do; parse into a task, then create.</p>

          {parseError ? (
            <div className="mt-3 rounded-lg border border-brand-primary/20 bg-brand-bg px-4 py-3 text-sm text-brand-text">
              {parseError}
            </div>
          ) : null}
          {createMsg ? (
            <div className="mt-3 rounded-lg border border-brand-primary/20 bg-brand-bg px-4 py-3 text-sm text-brand-text">
              {createMsg}
            </div>
          ) : null}

          <textarea
            className="mt-3 min-h-24 w-full rounded-lg border border-brand-primary/20 bg-white p-3 text-sm text-brand-text"
            value={nlText}
            onChange={(e) => setNlText(e.target.value)}
            placeholder="e.g. Remind me to pay rent next Monday, high priority"
          />

          <div className="mt-3 flex flex-wrap gap-3">
            <button
              type="button"
              className="inline-flex cursor-pointer items-center rounded-lg bg-brand-primary px-4 py-2 text-sm font-medium text-white shadow-soft transition-colors hover:bg-brand-primary/90 disabled:opacity-60"
              disabled={parseLoading || !nlText.trim()}
              onClick={() => void onParse()}
            >
              {parseLoading ? 'Parsing…' : 'Parse'}
            </button>
            <button
              type="button"
              className="inline-flex cursor-pointer items-center rounded-lg border border-brand-primary/20 bg-white px-4 py-2 text-sm font-medium text-brand-text shadow-soft transition-colors hover:bg-brand-bg disabled:opacity-60"
              disabled={createLoading || !parseResult}
              onClick={() => void onCreateFromParse()}
            >
              {createLoading ? 'Creating…' : 'Create task'}
            </button>
          </div>

          {parseResult ? (
            <div className="mt-4 rounded-xl border border-brand-primary/10 bg-brand-bg p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-brand-text">{parseResult.title}</div>
                  {parseResult.description ? (
                    <div className="mt-1 line-clamp-2 text-xs text-brand-text/70">{parseResult.description}</div>
                  ) : null}
                </div>
                <PriorityChip priority={parseResult.priority} />
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {tagList.length ? tagList.map((t) => <TagChip key={t}>{t}</TagChip>) : <span className="text-xs text-brand-text/60">No tags</span>}
                {parseResult.due_date ? <TagChip>{`due: ${formatMaybeDateTime(parseResult.due_date)}`}</TagChip> : null}
              </div>
            </div>
          ) : null}
        </div>

        <div className="rounded-2xl border border-brand-primary/10 bg-white p-6 shadow-soft">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold text-brand-text">Summary</div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  summaryScope === 'today' ? 'bg-brand-bg text-brand-text' : 'text-brand-text/70 hover:bg-brand-bg'
                }`}
                onClick={() => void loadSummary('today')}
                disabled={summaryLoading}
              >
                Today
              </button>
              <button
                type="button"
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  summaryScope === 'week' ? 'bg-brand-bg text-brand-text' : 'text-brand-text/70 hover:bg-brand-bg'
                }`}
                onClick={() => void loadSummary('week')}
                disabled={summaryLoading}
              >
                Week
              </button>
            </div>
          </div>
          {summaryError ? (
            <div className="mt-3 rounded-lg border border-brand-primary/20 bg-brand-bg px-4 py-3 text-sm text-brand-text">
              {summaryError}
            </div>
          ) : null}
          <div className="mt-3 rounded-lg border border-brand-primary/10 bg-brand-bg p-4 text-sm text-brand-text">
            {summaryLoading ? 'Loading…' : summaryText || 'No summary yet.'}
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-brand-primary/10 bg-white p-6 shadow-soft">
        <div className="flex items-center justify-between">
          <div className="text-sm font-semibold text-brand-text">Recent tasks</div>
          <button
            type="button"
            className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-brand-primary/20 bg-white px-3 py-1.5 text-xs font-medium text-brand-text shadow-soft transition-colors hover:bg-brand-bg disabled:opacity-60"
            onClick={() => void loadRecent()}
            disabled={recentLoading}
          >
            Refresh
          </button>
        </div>
        {recentError ? (
          <div className="mt-3 rounded-lg border border-brand-primary/20 bg-brand-bg px-4 py-3 text-sm text-brand-text">
            {recentError}
          </div>
        ) : null}
        <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          {recentLoading ? (
            <div className="text-sm text-brand-text/70">Loading…</div>
          ) : recent.length ? (
            recent.map((t) => (
              <div key={t.id} className="rounded-xl border border-brand-primary/10 bg-brand-bg p-4">
                <div className="truncate text-sm font-semibold text-brand-text">{t.title}</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <StatusPill status={t.status} compact />
                    <PriorityPill priority={t.priority} compact />
                  </div>
              </div>
            ))
          ) : (
            <div className="text-sm text-brand-text/70">No tasks yet.</div>
          )}
        </div>
      </section>
    </div>
  )
}
