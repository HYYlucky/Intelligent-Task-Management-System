import { useMemo, useState } from 'react'

import {
  breakdown,
  parseTask,
  semanticSearch,
  suggestMetadata,
  summarize,
  type BreakdownResponse,
  type ParseTaskResponse,
  type SemanticSearchResponse,
  type SuggestMetadataResponse,
} from '../features/ai/api'
import { addSubtask, createTask } from '../features/tasks/api'

function TagChip({ children }: { children: string }) {
  return (
    <span className="inline-flex items-center rounded-full border border-brand-primary/15 bg-white px-2.5 py-1 text-xs font-medium text-brand-text shadow-soft">
      {children}
    </span>
  )
}

function MetaChip({ label, value }: { label: string; value: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-primary/15 bg-brand-bg px-2.5 py-1 text-xs text-brand-text">
      <span className="text-brand-text/70">{label}</span>
      <span className="font-medium">{value}</span>
    </span>
  )
}

function PriorityChip({ priority }: { priority: SuggestMetadataResponse['priority'] | ParseTaskResponse['priority'] }) {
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

function RawJson({ data }: { data: unknown }) {
  const pretty = useMemo(() => JSON.stringify(data, null, 2), [data])
  return (
    <details className="mt-3">
      <summary className="cursor-pointer select-none text-xs text-brand-text/70 hover:text-brand-text">Raw JSON</summary>
      <pre className="mt-2 overflow-auto rounded-lg border border-brand-primary/10 bg-brand-bg p-3 text-xs text-brand-text">
        {pretty}
      </pre>
    </details>
  )
}

export function AIPage() {
  const [nlText, setNlText] = useState(
    'Remind me to buy groceries tomorrow at 3pm and prepare interview notes, high priority',
  )
  const [parseResult, setParseResult] = useState<ParseTaskResponse | null>(null)

  const [metaTitle, setMetaTitle] = useState('Prepare interview notes')
  const [metaDesc, setMetaDesc] = useState('Summarize project highlights and practice questions')
  const [metaResult, setMetaResult] = useState<SuggestMetadataResponse | null>(null)

  const [breakdownTitle, setBreakdownTitle] = useState('Prepare interview')
  const [breakdownResult, setBreakdownResult] = useState<BreakdownResponse | null>(null)
  const [breakdownTaskId, setBreakdownTaskId] = useState<number | null>(null)
  const [createdSubtaskKeys, setCreatedSubtaskKeys] = useState<Record<string, number>>({})

  const [summaryResult, setSummaryResult] = useState<string | null>(null)

  const [searchQuery, setSearchQuery] = useState('interview')
  const [searchResult, setSearchResult] = useState<SemanticSearchResponse | null>(null)

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run<T>(fn: () => Promise<T>, onOk: (v: T) => void) {
    setBusy(true)
    setError(null)
    try {
      const v = await fn()
      onOk(v)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'AI request failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid gap-6">
      <section className="rounded-2xl border border-brand-primary/10 bg-white p-6 shadow-soft">
        <h1 className="text-2xl font-semibold text-brand-text md:text-3xl">AI / LLM (Phase 3 MVP)</h1>
        <p className="mt-2 text-sm text-brand-text/70">
          Minimal demo endpoints: parse-task, suggest-metadata, breakdown, summarize, semantic-search. Provider defaults to
          mock; OpenAI-compatible is optional via env.
        </p>
        {error ? (
          <div className="mt-4 rounded-lg border border-brand-primary/20 bg-brand-bg px-4 py-3 text-sm text-brand-text">
            {error}
          </div>
        ) : null}
      </section>

      <section className="rounded-2xl border border-brand-primary/10 bg-white p-6 shadow-soft">
        <div className="text-sm font-semibold text-brand-text">1) Parse natural language → structured task</div>
        <textarea
          className="mt-3 min-h-24 w-full rounded-lg border border-brand-primary/20 bg-white p-3 text-sm text-brand-text"
          value={nlText}
          onChange={(e) => setNlText(e.target.value)}
        />
        <div className="mt-3 flex flex-wrap gap-3">
          <button
            className="inline-flex cursor-pointer items-center rounded-lg bg-brand-primary px-4 py-2 text-sm font-medium text-white shadow-soft transition-colors hover:bg-brand-primary/90 disabled:opacity-60"
            disabled={busy}
            onClick={() => void run(() => parseTask(nlText), (v) => setParseResult(v))}
          >
            Parse
          </button>
          <button
            className="inline-flex cursor-pointer items-center rounded-lg border border-brand-primary/20 bg-white px-4 py-2 text-sm font-medium text-brand-text shadow-soft transition-colors hover:bg-brand-bg disabled:opacity-60"
            disabled={busy || !parseResult}
            onClick={() =>
              void run(
                async () => {
                  const p = parseResult
                  if (!p) throw new Error('No parse result')
                  return createTask({
                    title: p.title,
                    description: p.description ?? undefined,
                    priority: p.priority ?? undefined,
                    tags: Array.isArray(p.tags) ? p.tags : undefined,
                    category: p.category ?? undefined,
                    due_date: p.due_date ?? undefined,
                    status: 'pending',
                  })
                },
                (t) => {
                  setError(`Created task #${t.id} from parse output.`)
                  if (!breakdownTaskId) setBreakdownTaskId(t.id)
                },
              )
            }
          >
            Create task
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
              <div className="flex flex-wrap items-center gap-2">
                <PriorityChip priority={parseResult.priority} />
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {Array.isArray(parseResult.tags) && parseResult.tags.length ? (
                parseResult.tags.map((t) => <TagChip key={t}>{t}</TagChip>)
              ) : (
                <span className="text-xs text-brand-text/60">No tags</span>
              )}
              {parseResult.due_date ? <MetaChip label="due" value={formatMaybeDateTime(parseResult.due_date)} /> : null}
            </div>

            <RawJson data={parseResult} />
          </div>
        ) : null}
      </section>

      <section className="rounded-2xl border border-brand-primary/10 bg-white p-6 shadow-soft">
        <div className="text-sm font-semibold text-brand-text">2) Suggest metadata</div>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <input
            className="h-10 rounded-lg border border-brand-primary/20 bg-white px-3 text-sm text-brand-text"
            value={metaTitle}
            onChange={(e) => setMetaTitle(e.target.value)}
          />
          <input
            className="h-10 rounded-lg border border-brand-primary/20 bg-white px-3 text-sm text-brand-text"
            value={metaDesc}
            onChange={(e) => setMetaDesc(e.target.value)}
          />
        </div>
        <button
          className="mt-3 inline-flex cursor-pointer items-center rounded-lg bg-brand-primary px-4 py-2 text-sm font-medium text-white shadow-soft transition-colors hover:bg-brand-primary/90 disabled:opacity-60"
          disabled={busy}
          onClick={() => void run(() => suggestMetadata({ title: metaTitle, description: metaDesc }), (v) => setMetaResult(v))}
        >
          Suggest
        </button>
        {metaResult ? (
          <div className="mt-4 rounded-xl border border-brand-primary/10 bg-brand-bg p-4">
            <div className="flex flex-wrap items-center gap-2">
              <PriorityChip priority={metaResult.priority} />
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {Array.isArray(metaResult.tags) && metaResult.tags.length ? (
                metaResult.tags.map((t) => <TagChip key={t}>{t}</TagChip>)
              ) : (
                <span className="text-xs text-brand-text/60">No tags</span>
              )}
            </div>

            {metaResult.reason ? <div className="mt-3 text-xs text-brand-text/70">{metaResult.reason}</div> : null}

            <RawJson data={metaResult} />
          </div>
        ) : null}
      </section>

      <section className="rounded-2xl border border-brand-primary/10 bg-white p-6 shadow-soft">
        <div className="text-sm font-semibold text-brand-text">3) Breakdown task → subtasks</div>
        <input
          className="mt-3 h-10 w-full rounded-lg border border-brand-primary/20 bg-white px-3 text-sm text-brand-text"
          value={breakdownTitle}
          onChange={(e) => setBreakdownTitle(e.target.value)}
        />
        <button
          className="mt-3 inline-flex cursor-pointer items-center rounded-lg bg-brand-primary px-4 py-2 text-sm font-medium text-white shadow-soft transition-colors hover:bg-brand-primary/90 disabled:opacity-60"
          disabled={busy}
          onClick={() =>
            void run(() => breakdown({ title: breakdownTitle }), (v) => {
              setBreakdownResult(v)
              setCreatedSubtaskKeys({})
            })
          }
        >
          Breakdown
        </button>
        {breakdownResult ? (
          <div className="mt-4 rounded-xl border border-brand-primary/10 bg-brand-bg p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {breakdownTaskId ? <MetaChip label="task" value={`#${breakdownTaskId}`} /> : null}
                {!breakdownTaskId ? (
                  <span className="text-xs text-brand-text/60">No task yet (create one to save subtasks)</span>
                ) : null}
              </div>

              {!breakdownTaskId ? (
                <button
                  type="button"
                  className="inline-flex cursor-pointer items-center rounded-lg border border-brand-primary/20 bg-white px-3 py-1.5 text-xs font-medium text-brand-text shadow-soft transition-colors hover:bg-brand-bg disabled:opacity-60"
                  disabled={busy || !breakdownTitle.trim()}
                  onClick={() =>
                    void run(
                      () => createTask({ title: breakdownTitle.trim(), status: 'pending' }),
                      (t) => {
                        setBreakdownTaskId(t.id)
                        setError(`Created task #${t.id} for breakdown subtasks.`)
                      },
                    )
                  }
                >
                  Create task
                </button>
              ) : null}
            </div>
            {breakdownResult.reason ? <div className="mt-3 text-xs text-brand-text/70">{breakdownResult.reason}</div> : null}
            <ol className="mt-3 grid gap-2">
              {breakdownResult.subtasks.map((s) => (
                <li key={`${s.sort_order}:${s.title}`}>
                  <button
                    type="button"
                    className={`w-full rounded-lg border px-3 py-2 text-left text-sm shadow-soft transition-colors ${
                      createdSubtaskKeys[`${s.sort_order}:${s.title}`]
                        ? 'border-brand-primary/20 bg-brand-bg text-brand-text/70'
                        : 'border-brand-primary/10 bg-white text-brand-text hover:bg-brand-bg'
                    } ${breakdownTaskId ? 'cursor-pointer' : 'cursor-not-allowed opacity-80'}`}
                    disabled={busy || !breakdownTaskId || Boolean(createdSubtaskKeys[`${s.sort_order}:${s.title}`])}
                    onClick={() => {
                      if (!breakdownTaskId) return
                      const key = `${s.sort_order}:${s.title}`
                      void run(
                        () =>
                          addSubtask(breakdownTaskId, {
                            title: s.title,
                            status: 'pending',
                            sort_order: s.sort_order,
                          }),
                        (res) => {
                          setCreatedSubtaskKeys((prev) => ({ ...prev, [key]: res.id }))
                          setError(`Created subtask #${res.id} under task #${breakdownTaskId}.`)
                        },
                      )
                    }}
                    title={breakdownTaskId ? 'Click to create this subtask' : 'Create a task first to save subtasks'}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span>{s.title}</span>
                      {createdSubtaskKeys[`${s.sort_order}:${s.title}`] ? (
                        <span className="text-xs text-brand-text/60">Created</span>
                      ) : null}
                    </div>
                  </button>
                </li>
              ))}
            </ol>
            <RawJson data={breakdownResult} />
          </div>
        ) : null}
      </section>

      <section className="rounded-2xl border border-brand-primary/10 bg-white p-6 shadow-soft">
        <div className="text-sm font-semibold text-brand-text">4) Summarize tasks</div>
        <div className="mt-3 flex flex-wrap gap-3">
          <button
            className="inline-flex cursor-pointer items-center rounded-lg bg-brand-primary px-4 py-2 text-sm font-medium text-white shadow-soft transition-colors hover:bg-brand-primary/90 disabled:opacity-60"
            disabled={busy}
            onClick={() => void run(() => summarize('today'), (v) => setSummaryResult(v.summary))}
          >
            Today
          </button>
          <button
            className="inline-flex cursor-pointer items-center rounded-lg border border-brand-primary/20 bg-white px-4 py-2 text-sm font-medium text-brand-text shadow-soft transition-colors hover:bg-brand-bg disabled:opacity-60"
            disabled={busy}
            onClick={() => void run(() => summarize('week'), (v) => setSummaryResult(v.summary))}
          >
            Week
          </button>
        </div>
        {summaryResult ? (
          <div className="mt-4 rounded-lg border border-brand-primary/10 bg-brand-bg p-3 text-sm text-brand-text">
            {summaryResult}
          </div>
        ) : null}
      </section>

      <section className="rounded-2xl border border-brand-primary/10 bg-white p-6 shadow-soft">
        <div className="text-sm font-semibold text-brand-text">5) Semantic search</div>
        <div className="mt-3 flex flex-col gap-3 md:flex-row md:items-center">
          <input
            className="h-10 flex-1 rounded-lg border border-brand-primary/20 bg-white px-3 text-sm text-brand-text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <button
            className="inline-flex cursor-pointer items-center justify-center rounded-lg bg-brand-primary px-4 py-2 text-sm font-medium text-white shadow-soft transition-colors hover:bg-brand-primary/90 disabled:opacity-60"
            disabled={busy}
            onClick={() => void run(() => semanticSearch(searchQuery, 5), (v) => setSearchResult(v))}
          >
            Search
          </button>
        </div>
        {searchResult ? (
          <div className="mt-4 rounded-xl border border-brand-primary/10 bg-brand-bg p-4">
            <div className="flex flex-wrap items-center gap-2">
              <MetaChip label="mode" value={searchResult.mode} />
              {searchResult.note ? <MetaChip label="note" value={searchResult.note} /> : null}
            </div>
            <div className="mt-3 grid gap-2">
              {searchResult.items.map((it) => (
                <div key={it.id} className="rounded-lg border border-brand-primary/10 bg-white p-3 shadow-soft">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-semibold text-brand-text">{it.title}</div>
                    <PriorityChip priority={(it.priority as ParseTaskResponse['priority']) ?? null} />
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {Array.isArray(it.tags) && it.tags.length ? it.tags.map((t) => <TagChip key={t}>{t}</TagChip>) : null}
                  </div>
                </div>
              ))}
              {!searchResult.items.length ? <div className="text-sm text-brand-text/70">No results</div> : null}
            </div>
            <RawJson data={searchResult} />
          </div>
        ) : null}
      </section>
    </div>
  )
}
