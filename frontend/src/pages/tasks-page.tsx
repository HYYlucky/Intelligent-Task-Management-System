/* eslint-disable react-hooks/set-state-in-effect */
import { useCallback, useEffect, useMemo, useState, type MouseEvent } from 'react'

import {
  addSubtask,
  createTask,
  deleteTask,
  getTask,
  listTasks,
  semanticSearch,
  similarTasks,
  updateSubtask,
  updateTask,
  type SubtaskRead,
  type SimilarTasksResponse,
  type TaskListItem,
  type TaskPriority,
  type TaskRead,
  type TaskStatus,
} from '../features/tasks/api'
import { breakdown, suggestMetadata, type BreakdownResponse, type SuggestMetadataResponse } from '../features/ai/api'
import { getStatusMeta } from '../components/status-meta'
import { StatusPill } from '../components/status-pill'
import { PriorityPill } from '../components/priority-pill'

function TagChip({ children }: { children: string }) {
  return (
    <span className="inline-flex items-center rounded-full border border-brand-primary/15 bg-white px-2.5 py-1 text-xs font-medium text-brand-text shadow-soft">
      {children}
    </span>
  )
}

function PriorityChip({ priority }: { priority: TaskPriority | null | undefined }) {
  const p = priority ?? null
  if (!p) {
    return (
      <span className="inline-flex items-center rounded-full border border-brand-primary/15 bg-white px-2.5 py-1 text-xs font-medium text-brand-text/70 shadow-soft">
        priority: -
      </span>
    )
  }
  return <PriorityPill priority={p} />
}

  function TagPill({ tag, onClick }: { tag: string; onClick?: () => void }) {
  const Body = (
    <>
      <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 text-brand-text/60" aria-hidden="true">
        <path
          fill="currentColor"
          d="M7 3h2l-.5 3H12.5L13 3h2l-.5 3H17v2h-2.8l-.7 4H16v2h-2.9l-.5 3h-2l.5-3H7.5L7 17H5l.5-3H3v-2h2.8l.7-4H4V6h2.9L7 3Zm1.9 5-.7 4h3.9l.7-4H8.9Z"
        />
      </svg>
      <span className="truncate">{tag}</span>
    </>
  )

  if (onClick) {
    return (
      <button
        type="button"
        className="inline-flex max-w-[160px] cursor-pointer items-center gap-1.5 rounded-full border border-brand-primary/15 bg-white px-2.5 py-1 text-xs font-medium text-brand-text shadow-soft transition-colors hover:bg-brand-bg"
        onClick={onClick}
        title={`Filter by tag: ${tag}`}
      >
        {Body}
      </button>
    )
  }

  return (
    <span className="inline-flex max-w-[160px] items-center gap-1.5 rounded-full border border-brand-primary/15 bg-white px-2.5 py-1 text-xs font-medium text-brand-text shadow-soft">
      {Body}
    </span>
  )
}

function normalizeTagInput(raw: string) {
  return raw.trim().toLowerCase()
}

export function TasksPage() {
  const [items, setItems] = useState<TaskListItem[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [filterStatus, setFilterStatus] = useState<TaskStatus | 'all'>('all')
  const [filterPriority, setFilterPriority] = useState<TaskPriority | 'all'>('all')
  const [filterTags, setFilterTags] = useState('')
  const [sortBy, setSortBy] = useState<'created_at' | 'priority' | 'status'>('created_at')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')

  const [semanticQuery, setSemanticQuery] = useState('')
  const [semanticLoading, setSemanticLoading] = useState(false)
  const [semanticError, setSemanticError] = useState<string | null>(null)
  const [semanticResult, setSemanticResult] = useState<SimilarTasksResponse | null>(null)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<TaskPriority>('medium')
  const [tags, setTags] = useState('')

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState<string | null>(null)
  const [detail, setDetail] = useState<TaskRead | null>(null)

  const [subtaskTitle, setSubtaskTitle] = useState('')
  const [editTitle, setEditTitle] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [editTags, setEditTags] = useState<string[]>([])
  const [tagInput, setTagInput] = useState('')

  const [aiBusy, setAiBusy] = useState(false)
  const [aiError, setAiError] = useState<string | null>(null)
  const [breakdownResult, setBreakdownResult] = useState<BreakdownResponse | null>(null)
  const [createdSubtaskKeys, setCreatedSubtaskKeys] = useState<Record<string, number>>({})
  const [metaResult, setMetaResult] = useState<SuggestMetadataResponse | null>(null)
  const [similarResult, setSimilarResult] = useState<SimilarTasksResponse | null>(null)
  const [statusMenu, setStatusMenu] = useState<{ taskId: number; top: number; left: number } | null>(null)
  const [priorityMenu, setPriorityMenu] = useState<{ taskId: number; top: number; left: number } | null>(null)
  const [tagsEditorTaskId, setTagsEditorTaskId] = useState<number | null>(null)
  const [rowTags, setRowTags] = useState<string[]>([])
  const [rowTagInput, setRowTagInput] = useState('')

  const activeStatusForMenu = useMemo(() => {
    if (!statusMenu) return null
    if (detail && detail.id === statusMenu.taskId) return detail.status
    return items.find((x) => x.id === statusMenu.taskId)?.status ?? null
  }, [detail, items, statusMenu])

  const activePriorityForMenu = useMemo(() => {
    if (!priorityMenu) return null
    if (detail && detail.id === priorityMenu.taskId) return detail.priority
    return items.find((x) => x.id === priorityMenu.taskId)?.priority ?? null
  }, [detail, items, priorityMenu])

  const tagList = useMemo(
    () =>
      tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    [tags],
  )

  const filterTagList = useMemo(
    () =>
      filterTags
        .split(',')
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean),
    [filterTags],
  )

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [pageSize, total])

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await listTasks({
        page,
        page_size: pageSize,
        status: filterStatus === 'all' ? undefined : filterStatus,
        priority: filterPriority === 'all' ? undefined : filterPriority,
        tags: filterTagList.length ? filterTagList : undefined,
        sort_by: sortBy,
        sort_order: sortOrder,
      })
      setItems(res.items)
      setTotal(res.total)
      const pages = Math.max(1, Math.ceil(res.total / res.page_size))
      if (page > pages) setPage(pages)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load tasks')
    } finally {
      setLoading(false)
    }
  }, [filterPriority, filterStatus, filterTagList, page, pageSize, sortBy, sortOrder])

  async function openDrawer(id: number) {
    setStatusMenu(null)
    setPriorityMenu(null)
    setTagsEditorTaskId(null)
    setRowTags([])
    setRowTagInput('')
    setDrawerOpen(true)
    setSelectedId(id)
    setDetail(null)
    setDetailError(null)
    setAiError(null)
    setBreakdownResult(null)
    setMetaResult(null)
    setSimilarResult(null)
    setCreatedSubtaskKeys({})
    setSubtaskTitle('')
    setDetailLoading(true)
    try {
      const t = await getTask(id)
      setDetail(t)
      setEditTitle(t.title ?? '')
      setEditDescription(t.description ?? '')
      setEditTags(t.tags ?? [])
      setTagInput('')
    } catch (e) {
      setDetailError(e instanceof Error ? e.message : 'Failed to load task')
    } finally {
      setDetailLoading(false)
    }
  }

  function closeDrawer() {
    setDrawerOpen(false)
    setSelectedId(null)
  }

  async function reloadDetail() {
    if (!selectedId) return
    try {
      const t = await getTask(selectedId)
      setDetail(t)
      setEditTitle(t.title ?? '')
      setEditDescription(t.description ?? '')
      setEditTags(t.tags ?? [])
      setTagInput('')
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    void refresh()
  }, [refresh])

  async function onCreate() {
    if (!title.trim()) {
      setError('Title is required')
      return
    }
    setLoading(true)
    setError(null)
    try {
      await createTask({
        title: title.trim(),
        description: description.trim() ? description.trim() : undefined,
        priority,
        tags: tagList,
      })
      setTitle('')
      setDescription('')
      setTags('')
      await refresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create task')
    } finally {
      setLoading(false)
    }
  }

  async function onSemanticSearch() {
    const q = semanticQuery.trim()
    if (!q) {
      setSemanticError('Query is required')
      return
    }
    setSemanticLoading(true)
    setSemanticError(null)
    try {
      const res = await semanticSearch({ query: q, top_k: 3 })
      setSemanticResult(res)
    } catch (e) {
      setSemanticError(e instanceof Error ? e.message : 'Semantic search failed')
    } finally {
      setSemanticLoading(false)
    }
  }

  async function onDelete(id: number) {
    setLoading(true)
    setError(null)
    try {
      await deleteTask(id)
      await refresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to delete task')
    } finally {
      setLoading(false)
    }
  }

  async function onQuickAddSubtask() {
    if (!selectedId || !subtaskTitle.trim()) return
    setDetailError(null)
    try {
      await addSubtask(selectedId, {
        title: subtaskTitle.trim(),
        status: 'pending',
        sort_order: detail?.subtasks.length ?? 0,
      })
      setSubtaskTitle('')
      await reloadDetail()
    } catch (e) {
      setDetailError(e instanceof Error ? e.message : 'Failed to create subtask')
    }
  }

  async function onToggleSubtask(s: SubtaskRead) {
    if (!selectedId) return
    const next: TaskStatus = s.status === 'completed' ? 'pending' : 'completed'
    setDetailError(null)
    try {
      await updateSubtask(selectedId, s.id, { status: next })
      await reloadDetail()
    } catch (e) {
      setDetailError(e instanceof Error ? e.message : 'Failed to update subtask')
    }
  }

  async function onSaveDetails() {
    const t = detail
    if (!t) return
    const title = editTitle.trim()
    if (!title) {
      setDetailError('Title is required')
      return
    }
    setDetailError(null)
    try {
      const updated = await updateTask(t.id, {
        title,
        description: editDescription.trim() ? editDescription : null,
        tags: editTags,
      })
      setDetail(updated)
      setEditTitle(updated.title ?? '')
      await refresh()
    } catch (e) {
      setDetailError(e instanceof Error ? e.message : 'Failed to save changes')
    }
  }

  function addTag(raw: string) {
    const tag = raw.trim().toLowerCase()
    if (!tag) return
    if (tag.length > 50) {
      setDetailError('Tag is too long (max 50 chars)')
      return
    }
    setDetailError(null)
    setEditTags((prev) => (prev.includes(tag) ? prev : [...prev, tag]))
  }

  function removeTag(tag: string) {
    setEditTags((prev) => prev.filter((t) => t !== tag))
  }

  async function runAi<T>(fn: () => Promise<T>, onOk: (v: T) => void) {
    setAiBusy(true)
    setAiError(null)
    try {
      const v = await fn()
      onOk(v)
    } catch (e) {
      setAiError(e instanceof Error ? e.message : 'AI request failed')
    } finally {
      setAiBusy(false)
    }
  }

  function openStatusMenu(e: MouseEvent<HTMLElement>, taskId: number) {
    e.stopPropagation()
    const rect = e.currentTarget.getBoundingClientRect()
    setPriorityMenu(null)
    setTagsEditorTaskId(null)
    setStatusMenu({ taskId, top: rect.bottom + 6, left: rect.left })
  }

  useEffect(() => {
    if (!statusMenu) return
    function onKeyDown(ev: KeyboardEvent) {
      if (ev.key === 'Escape') setStatusMenu(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [statusMenu])

  function openPriorityMenu(e: MouseEvent<HTMLElement>, taskId: number) {
    e.stopPropagation()
    const rect = e.currentTarget.getBoundingClientRect()
    setStatusMenu(null)
    setTagsEditorTaskId(null)
    setPriorityMenu({ taskId, top: rect.bottom + 6, left: rect.left })
  }

  useEffect(() => {
    if (!priorityMenu) return
    function onKeyDown(ev: KeyboardEvent) {
      if (ev.key === 'Escape') setPriorityMenu(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [priorityMenu])

  return (
    <div className="grid gap-6">
      <section className="rounded-2xl border border-brand-primary/10 bg-white p-6 shadow-soft">
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-brand-text md:text-3xl">Tasks</h1>
            <p className="mt-1 text-sm text-brand-text/70">Phase 2 minimal backend CRUD + list queries.</p>
          </div>
          <button
            className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-brand-primary/20 bg-white px-4 py-2 text-sm font-medium text-brand-text shadow-soft transition-colors hover:bg-brand-bg"
            onClick={() => void refresh()}
            disabled={loading}
          >
            Refresh
          </button>
        </div>

        {error ? (
          <div className="mt-4 rounded-lg border border-brand-primary/20 bg-brand-bg px-4 py-3 text-sm text-brand-text">
            {error}
          </div>
        ) : null}

        <div className="mt-5 grid gap-3 md:grid-cols-4">
          <label className="grid gap-1 md:col-span-3">
            <span className="text-xs font-medium text-brand-text/70">Title *</span>
            <input
              className="h-10 rounded-lg border border-brand-primary/20 bg-white px-3 text-sm text-brand-text placeholder:text-brand-text/40"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Prepare interview notes"
            />
          </label>

          <label className="grid gap-1">
            <span className="text-xs font-medium text-brand-text/70">Priority</span>
            <select
              className="h-10 rounded-lg border border-brand-primary/20 bg-white px-3 text-sm text-brand-text"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
            >
              <option value="low">low</option>
              <option value="medium">medium</option>
              <option value="high">high</option>
            </select>
          </label>

          <label className="grid gap-1 md:col-span-4">
            <span className="text-xs font-medium text-brand-text/70">Description</span>
            <textarea
              className="min-h-20 w-full resize-y rounded-lg border border-brand-primary/20 bg-white p-3 text-sm text-brand-text placeholder:text-brand-text/40"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add a short description…"
            />
          </label>

          <label className="grid gap-1 md:col-span-3">
            <span className="text-xs font-medium text-brand-text/70">Tags (comma-separated)</span>
            <input
              className="h-10 rounded-lg border border-brand-primary/20 bg-white px-3 text-sm text-brand-text placeholder:text-brand-text/40"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="interview, career"
            />
          </label>

          <div className="md:col-span-1 md:self-end">
            <button
              className="inline-flex w-full cursor-pointer items-center justify-center rounded-lg bg-brand-primary px-4 py-2 text-sm font-medium text-white shadow-soft transition-colors hover:bg-brand-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
              onClick={() => void onCreate()}
              disabled={loading}
            >
              Create
            </button>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-brand-primary/10 bg-white p-6 shadow-soft">
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="text-sm font-semibold text-brand-text">Semantic search</div>
            <div className="mt-1 text-xs text-brand-text/70">Search tasks by meaning (embedding-based). </div>
          </div>
          {semanticResult ? (
            <div className="flex flex-wrap items-center gap-2">
              <TagChip>{`mode: ${semanticResult.mode}`}</TagChip>
              {semanticResult.note ? <TagChip>{semanticResult.note}</TagChip> : null}
            </div>
          ) : null}
        </div>

        {semanticError ? (
          <div className="mt-4 rounded-lg border border-brand-primary/20 bg-brand-bg px-4 py-3 text-sm text-brand-text">
            {semanticError}
          </div>
        ) : null}

        <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-center">
          <input
            className="h-10 w-full flex-1 rounded-lg border border-brand-primary/20 bg-white px-3 text-sm text-brand-text placeholder:text-brand-text/40"
            value={semanticQuery}
            onChange={(e) => setSemanticQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void onSemanticSearch()
            }}
            placeholder="e.g. interview preparation"
          />
          <button
            type="button"
            className="inline-flex h-10 cursor-pointer items-center justify-center rounded-lg bg-brand-primary px-5 text-sm font-medium text-white shadow-soft transition-colors hover:bg-brand-primary/90 disabled:opacity-60"
            onClick={() => void onSemanticSearch()}
            disabled={semanticLoading}
          >
            {semanticLoading ? 'Searching…' : 'Search'}
          </button>
        </div>

        {semanticResult ? (
          <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {semanticResult.items.length ? (
              semanticResult.items.map((t) => (
                <button
                  key={`semantic-${t.id}`}
                  type="button"
                  className="group rounded-xl border border-brand-primary/10 bg-brand-bg p-4 text-left shadow-soft transition-colors hover:bg-white"
                  onClick={() => void openDrawer(t.id)}
                >
                  <div className="truncate text-sm font-semibold text-brand-text" title={t.title}>
                    {t.title}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <StatusPill status={t.status} compact />
                    <PriorityPill priority={t.priority} compact />
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {t.tags.slice(0, 4).map((tag) => (
                      <span key={`semantic-${t.id}-${tag}`} onClick={(e) => e.stopPropagation()} role="presentation">
                        <TagPill
                          tag={tag}
                          onClick={() => {
                            setPage(1)
                            setFilterTags(tag)
                          }}
                        />
                      </span>
                    ))}
                    {t.tags.length > 4 ? (
                      <span className="inline-flex items-center text-xs font-medium text-brand-text/60">
                        +{t.tags.length - 4}
                      </span>
                    ) : null}
                  </div>
                </button>
              ))
            ) : (
              <div className="text-sm text-brand-text/70">No results.</div>
            )}
          </div>
        ) : null}
      </section>

      <section className="rounded-2xl border border-brand-primary/10 bg-white p-6 shadow-soft">
        <div className="flex items-center justify-between">
          <div className="text-sm font-semibold text-brand-text">List</div>
          <div className="text-xs text-brand-text/70">
            {loading ? 'Loading…' : `Showing ${items.length} of ${total} (page ${page}/${totalPages})`}
          </div>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-12">
          <label className="grid gap-1 md:col-span-2">
            <span className="text-xs font-medium text-brand-text/70">Status</span>
            <select
              className="h-10 rounded-lg border border-brand-primary/20 bg-white px-3 text-sm text-brand-text"
              value={filterStatus}
              onChange={(e) => {
                setPage(1)
                setFilterStatus(e.target.value as TaskStatus | 'all')
              }}
            >
              <option value="all">all</option>
              <option value="pending">pending</option>
              <option value="in_progress">in_progress</option>
              <option value="completed">completed</option>
              <option value="canceled">canceled</option>
            </select>
          </label>

          <label className="grid gap-1 md:col-span-2">
            <span className="text-xs font-medium text-brand-text/70">Priority</span>
            <select
              className="h-10 rounded-lg border border-brand-primary/20 bg-white px-3 text-sm text-brand-text"
              value={filterPriority}
              onChange={(e) => {
                setPage(1)
                setFilterPriority(e.target.value as TaskPriority | 'all')
              }}
            >
              <option value="all">all</option>
              <option value="low">low</option>
              <option value="medium">medium</option>
              <option value="high">high</option>
            </select>
          </label>

          <label className="grid gap-1 md:col-span-4">
            <span className="text-xs font-medium text-brand-text/70">Tags</span>
            <input
              className="h-10 rounded-lg border border-brand-primary/20 bg-white px-3 text-sm text-brand-text placeholder:text-brand-text/40"
              value={filterTags}
              onChange={(e) => {
                setPage(1)
                setFilterTags(e.target.value)
              }}
              placeholder="interview, shopping"
            />
          </label>

          <label className="grid gap-1 md:col-span-2">
            <span className="text-xs font-medium text-brand-text/70">Sort</span>
            <select
              className="h-10 rounded-lg border border-brand-primary/20 bg-white px-3 text-sm text-brand-text"
              value={sortBy}
              onChange={(e) => {
                setPage(1)
                setSortBy(e.target.value as 'created_at' | 'priority' | 'status')
              }}
            >
              <option value="created_at">created_at</option>
              <option value="priority">priority</option>
              <option value="status">status</option>
            </select>
          </label>

          <label className="grid gap-1 md:col-span-1">
            <span className="text-xs font-medium text-brand-text/70">Order</span>
            <select
              className="h-10 rounded-lg border border-brand-primary/20 bg-white px-3 text-sm text-brand-text"
              value={sortOrder}
              onChange={(e) => {
                setPage(1)
                setSortOrder(e.target.value as 'asc' | 'desc')
              }}
            >
              <option value="desc">desc</option>
              <option value="asc">asc</option>
            </select>
          </label>

          <div className="flex items-end justify-end md:col-span-1">
            <button
              type="button"
              className="inline-flex h-10 cursor-pointer items-center justify-center rounded-lg border border-brand-primary/20 bg-white px-3 text-sm font-medium text-brand-text shadow-soft transition-colors hover:bg-brand-bg"
              onClick={() => {
                setPage(1)
                setFilterStatus('all')
                setFilterPriority('all')
                setFilterTags('')
                setSortBy('created_at')
                setSortOrder('desc')
              }}
            >
              Clear
            </button>
          </div>
        </div>

        <div className="mt-4 overflow-hidden rounded-xl border border-brand-primary/10">
          <table className="w-full text-left text-sm">
            <thead className="bg-brand-bg text-xs text-brand-text/70">
              <tr>
                <th className="px-4 py-3 w-[280px]">Title</th>
                <th className="px-4 py-3 w-[220px]">Status</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Tags</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td className="px-4 py-6 text-sm text-brand-text/70" colSpan={5}>
                    No tasks yet.
                  </td>
                </tr>
              ) : (
                items.map((t) => (
                  <tr
                    key={t.id}
                    className="cursor-pointer border-t border-brand-primary/10 hover:bg-brand-bg/60"
                    onClick={() => void openDrawer(t.id)}
                  >
                    <td className="max-w-[280px] truncate px-4 py-3 font-medium text-brand-text" title={t.title}>
                      {t.title}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        className="inline-flex cursor-pointer items-center gap-2"
                        onClick={(e) => openStatusMenu(e, t.id)}
                        title="Change status"
                      >
                        <StatusPill status={t.status} compact />
                        <svg viewBox="0 0 20 20" className="h-4 w-4 text-brand-text/50" aria-hidden="true">
                          <path
                            fill="currentColor"
                            d="M5.5 7.5 10 12l4.5-4.5-1.4-1.4L10 9.2 6.9 6.1 5.5 7.5Z"
                          />
                        </svg>
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        className="inline-flex cursor-pointer items-center gap-2"
                        onClick={(e) => openPriorityMenu(e, t.id)}
                        title="Change priority"
                      >
                        <PriorityPill priority={t.priority} compact />
                        <svg viewBox="0 0 20 20" className="h-4 w-4 text-brand-text/50" aria-hidden="true">
                          <path
                            fill="currentColor"
                            d="M5.5 7.5 10 12l4.5-4.5-1.4-1.4L10 9.2 6.9 6.1 5.5 7.5Z"
                          />
                        </svg>
                      </button>
                    </td>
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()} role="presentation">
                      {tagsEditorTaskId === t.id ? (
                        <div className="grid gap-2">
                          <div className="flex flex-wrap gap-2">
                            {rowTags.length ? (
                              rowTags.map((tag) => (
                                <span
                                  key={`${t.id}-edit-${tag}`}
                                  className="inline-flex items-center gap-1 rounded-full border border-brand-primary/15 bg-white px-2.5 py-1 text-xs font-medium text-brand-text shadow-soft"
                                >
                                  <span className="max-w-[140px] truncate">{tag}</span>
                                  <button
                                    type="button"
                                    className="ml-1 inline-flex h-4 w-4 items-center justify-center rounded-full text-brand-text/60 transition-colors hover:bg-brand-bg hover:text-brand-text"
                                    onClick={() => setRowTags((prev) => prev.filter((x) => x !== tag))}
                                    aria-label={`Remove tag ${tag}`}
                                    title="Remove"
                                  >
                                    ×
                                  </button>
                                </span>
                              ))
                            ) : (
                              <span className="text-xs text-brand-text/60">No tags</span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              className="h-9 flex-1 rounded-lg border border-brand-primary/20 bg-white px-3 text-sm text-brand-text placeholder:text-brand-text/40"
                              value={rowTagInput}
                              onChange={(e) => setRowTagInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ',') {
                                  e.preventDefault()
                                  const next = normalizeTagInput(rowTagInput)
                                  if (!next) return
                                  setRowTags((prev) => (prev.includes(next) ? prev : [...prev, next]))
                                  setRowTagInput('')
                                } else if (e.key === 'Backspace' && !rowTagInput && rowTags.length) {
                                  setRowTags((prev) => prev.slice(0, -1))
                                }
                              }}
                              placeholder="Add a tag"
                            />
                            <button
                              type="button"
                              className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg border border-brand-primary/20 bg-white px-3 text-xs font-medium text-brand-text shadow-soft transition-colors hover:bg-brand-bg disabled:opacity-60"
                              disabled={loading}
                              onClick={() => {
                                const next = normalizeTagInput(rowTagInput)
                                if (!next) return
                                setRowTags((prev) => (prev.includes(next) ? prev : [...prev, next]))
                                setRowTagInput('')
                              }}
                            >
                              Add
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center justify-end gap-2">
                            <button
                              type="button"
                              className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg border border-brand-primary/20 bg-white px-3 text-xs font-medium text-brand-text shadow-soft transition-colors hover:bg-brand-bg disabled:opacity-60"
                              disabled={loading}
                              onClick={() => {
                                setTagsEditorTaskId(null)
                                setRowTags([])
                                setRowTagInput('')
                              }}
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg border border-brand-primary/20 bg-white px-3 text-xs font-medium text-brand-text shadow-soft transition-colors hover:bg-brand-bg disabled:opacity-60"
                              disabled={loading}
                              onClick={() => setRowTags([])}
                            >
                              Clear
                            </button>
                            <button
                              type="button"
                              className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg bg-brand-primary px-3 text-xs font-medium text-white shadow-soft transition-colors hover:bg-brand-primary/90 disabled:opacity-60"
                              disabled={loading}
                              onClick={() =>
                                void (async () => {
                                  try {
                                    const updated = await updateTask(t.id, { tags: rowTags })
                                    setItems((prev) => prev.map((x) => (x.id === t.id ? { ...x, tags: updated.tags } : x)))
                                    if (detail && detail.id === t.id) setDetail(updated)
                                    setTagsEditorTaskId(null)
                                    setRowTags([])
                                    setRowTagInput('')
                                  } catch (err) {
                                    setError(err instanceof Error ? err.message : 'Failed to update tags')
                                  }
                                })()
                              }
                            >
                              Save
                            </button>
                          </div>
                        </div>
                      ) : t.tags.length ? (
                        <div className="flex flex-wrap items-center gap-2">
                          {t.tags.slice(0, 3).map((tag) => (
                            <TagPill
                              key={`${t.id}-${tag}`}
                              tag={tag}
                              onClick={() => {
                                setPage(1)
                                setFilterTags(tag)
                              }}
                            />
                          ))}
                          {t.tags.length > 3 ? (
                            <span className="inline-flex items-center text-xs font-medium text-brand-text/60">
                              +{t.tags.length - 3}
                            </span>
                          ) : null}
                          <button
                            type="button"
                            className="ml-1 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-brand-primary/20 bg-white text-brand-text/60 shadow-soft transition-colors hover:bg-brand-bg hover:text-brand-text"
                            onClick={() => {
                              setStatusMenu(null)
                              setPriorityMenu(null)
                              setTagsEditorTaskId(t.id)
                              setRowTags(t.tags)
                              setRowTagInput('')
                            }}
                            aria-label="Edit tags"
                            title="Edit tags"
                          >
                            <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden="true">
                              <path
                                fill="currentColor"
                                d="M14.7 2.3a1 1 0 0 1 1.4 0l1.6 1.6a1 1 0 0 1 0 1.4l-9.9 9.9-3.6.7.7-3.6 9.9-9.9ZM5.8 12.8l-.2 1.2 1.2-.2 8.7-8.7-1-1-8.7 8.7Z"
                              />
                            </svg>
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-brand-text/50">-</span>
                          <button
                            type="button"
                            className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg border border-brand-primary/20 bg-white px-3 text-xs font-medium text-brand-text shadow-soft transition-colors hover:bg-brand-bg"
                            onClick={() => {
                              setStatusMenu(null)
                              setPriorityMenu(null)
                              setTagsEditorTaskId(t.id)
                              setRowTags([])
                              setRowTagInput('')
                            }}
                          >
                            Add tags
                          </button>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-brand-primary/20 bg-white px-3 py-1.5 text-xs font-medium text-brand-text transition-colors hover:bg-brand-bg"
                        onClick={(e) => {
                          e.stopPropagation()
                          void onDelete(t.id)
                        }}
                        disabled={loading}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-brand-text/60">Total {total} items</div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-brand-text/70">
              Page size
              <select
                className="h-9 rounded-lg border border-brand-primary/20 bg-white px-2 text-xs text-brand-text"
                value={pageSize}
                onChange={(e) => {
                  setPage(1)
                  setPageSize(Number(e.target.value))
                }}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </label>

            <button
              type="button"
              className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg border border-brand-primary/20 bg-white px-3 text-xs font-medium text-brand-text shadow-soft transition-colors hover:bg-brand-bg disabled:cursor-not-allowed disabled:opacity-60"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1 || loading}
            >
              Prev
            </button>
            <div className="text-xs font-medium text-brand-text/70">
              Page {page} / {totalPages}
            </div>
            <button
              type="button"
              className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg border border-brand-primary/20 bg-white px-3 text-xs font-medium text-brand-text shadow-soft transition-colors hover:bg-brand-bg disabled:cursor-not-allowed disabled:opacity-60"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages || loading}
            >
              Next
            </button>
          </div>
        </div>
      </section>

      {statusMenu ? (
        <div
          className="fixed inset-0 z-[60]"
          onClick={() => setStatusMenu(null)}
          role="button"
          tabIndex={-1}
          aria-label="Close status menu"
        >
          <div
            className="absolute w-56 rounded-xl border border-brand-primary/15 bg-white p-2 shadow-soft"
            style={{ top: statusMenu.top, left: statusMenu.left }}
            onClick={(e) => e.stopPropagation()}
            role="presentation"
          >
            <div className="px-2 pb-2 text-xs font-medium text-brand-text/70">Status</div>
            {(['pending', 'in_progress', 'completed', 'canceled'] as const).map((s) => {
              const meta = getStatusMeta(s)
              const isActive = activeStatusForMenu === s
              return (
                <button
                  key={s}
                  type="button"
                  className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-2 py-2 text-left text-sm text-brand-text transition-colors hover:bg-brand-bg ${isActive ? 'bg-brand-bg' : ''}`}
                  onClick={() => {
                    const taskId = statusMenu.taskId
                    setStatusMenu(null)
                    void (async () => {
                      try {
                        const updated = await updateTask(taskId, { status: s })
                        setItems((prev) => prev.map((x) => (x.id === taskId ? { ...x, status: updated.status } : x)))
                        if (detail && detail.id === taskId) setDetail(updated)
                      } catch (e) {
                        setError(e instanceof Error ? e.message : 'Failed to update status')
                      }
                    })()
                  }}
                >
                  <span className="inline-flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} aria-hidden="true" />
                    <span className="inline-flex items-center gap-2">
                      {meta.icon}
                      <span className="capitalize">{meta.label}</span>
                    </span>
                  </span>
                  {isActive ? (
                    <svg viewBox="0 0 20 20" className="h-4 w-4 text-brand-primary" aria-hidden="true">
                      <path
                        fill="currentColor"
                        d="M7.667 13.2 4.6 10.133l1.06-1.06 2.007 2.007 6.673-6.673 1.06 1.06L7.667 13.2Z"
                      />
                    </svg>
                  ) : (
                    <span aria-hidden="true" className="h-4 w-4" />
                  )}
                </button>
              )
            })}
            <div className="mt-1 px-2 text-[11px] text-brand-text/60">Esc / click outside to close</div>
          </div>
        </div>
      ) : null}

      {priorityMenu ? (
        <div
          className="fixed inset-0 z-[60]"
          onClick={() => setPriorityMenu(null)}
          role="button"
          tabIndex={-1}
          aria-label="Close priority menu"
        >
          <div
            className="absolute w-48 rounded-xl border border-brand-primary/15 bg-white p-2 shadow-soft"
            style={{ top: priorityMenu.top, left: priorityMenu.left }}
            onClick={(e) => e.stopPropagation()}
            role="presentation"
          >
            <div className="px-2 pb-2 text-xs font-medium text-brand-text/70">Priority</div>
            {(['low', 'medium', 'high'] as const).map((p) => {
              const isActive = activePriorityForMenu === p
              return (
                <button
                  key={p}
                  type="button"
                  className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-2 py-2 text-left text-sm text-brand-text transition-colors hover:bg-brand-bg ${isActive ? 'bg-brand-bg' : ''}`}
                  onClick={() => {
                    const taskId = priorityMenu.taskId
                    setPriorityMenu(null)
                    void (async () => {
                      try {
                        const updated = await updateTask(taskId, { priority: p })
                        setItems((prev) => prev.map((x) => (x.id === taskId ? { ...x, priority: updated.priority } : x)))
                        if (detail && detail.id === taskId) setDetail(updated)
                      } catch (err) {
                        setError(err instanceof Error ? err.message : 'Failed to update priority')
                      }
                    })()
                  }}
                >
                  <PriorityPill priority={p} compact />
                  {isActive ? (
                    <svg viewBox="0 0 20 20" className="h-4 w-4 text-brand-primary" aria-hidden="true">
                      <path
                        fill="currentColor"
                        d="M7.667 13.2 4.6 10.133l1.06-1.06 2.007 2.007 6.673-6.673 1.06 1.06L7.667 13.2Z"
                      />
                    </svg>
                  ) : (
                    <span aria-hidden="true" className="h-4 w-4" />
                  )}
                </button>
              )
            })}
            <div className="mt-1 px-2 text-[11px] text-brand-text/60">Esc / click outside to close</div>
          </div>
        </div>
      ) : null}

      {drawerOpen ? (
        <div className="fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-black/20"
            onClick={() => closeDrawer()}
            role="button"
            tabIndex={-1}
            aria-label="Close"
          />
          <aside className="absolute right-0 top-0 h-full w-full max-w-xl overflow-auto border-l border-brand-primary/10 bg-white shadow-soft">
                  <div className="sticky top-0 z-10 border-b border-brand-primary/10 bg-white/90 backdrop-blur">
              <div className="flex items-center justify-between gap-3 px-5 py-4">
                <div className="min-w-0">
                  <div className="truncate text-base font-semibold text-brand-text">
                    {detail ? (editTitle || detail.title) : selectedId ? `Task #${selectedId}` : 'Task'}
                  </div>
                  <div className="mt-1 flex flex-wrap gap-2">
                    {detail ? <StatusPill status={detail.status} compact /> : null}
                    {detail ? <PriorityChip priority={detail.priority} /> : null}
                    {detail ? <TagChip>{`id: ${detail.id}`}</TagChip> : null}
                  </div>
                </div>
                <button
                  type="button"
                  className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-brand-primary/20 bg-white px-3 py-1.5 text-xs font-medium text-brand-text shadow-soft transition-colors hover:bg-brand-bg"
                  onClick={() => closeDrawer()}
                >
                  Close
                </button>
              </div>
            </div>

            <div className="grid gap-5 px-5 py-5">
              {detailError ? (
                <div className="rounded-lg border border-brand-primary/20 bg-brand-bg px-4 py-3 text-sm text-brand-text">
                  {detailError}
                </div>
              ) : null}
              {aiError ? (
                <div className="rounded-lg border border-brand-primary/20 bg-brand-bg px-4 py-3 text-sm text-brand-text">
                  {aiError}
                </div>
              ) : null}

              {detailLoading ? <div className="text-sm text-brand-text/70">Loading…</div> : null}

              {detail ? (
                <>
                  <section className="rounded-2xl border border-brand-primary/10 bg-brand-bg p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="text-sm font-semibold text-brand-text">Details</div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          className="inline-flex cursor-pointer items-center justify-center rounded-lg bg-brand-primary px-3 py-1.5 text-xs font-medium text-white shadow-soft transition-colors hover:bg-brand-primary/90 disabled:opacity-60"
                          onClick={() => void onSaveDetails()}
                          disabled={loading || detailLoading}
                          title="Save description and tags"
                        >
                          Save
                        </button>
                        <div className="flex items-center gap-2">
                          <StatusPill status={detail.status} compact />
                          <PriorityPill priority={detail.priority} compact />
                        </div>
                      </div>
                    </div>

                    <label className="mt-3 grid gap-1">
                      <span className="text-[11px] font-medium text-brand-text/60">Title</span>
                      <input
                        className="h-10 w-full rounded-lg border border-brand-primary/20 bg-white px-3 text-sm text-brand-text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        placeholder="Task title"
                      />
                    </label>

                    <label className="mt-3 grid gap-1">
                      <span className="text-[11px] font-medium text-brand-text/60">Description</span>
                      <textarea
                        className="min-h-20 w-full resize-y rounded-lg border border-brand-primary/20 bg-white p-3 text-sm text-brand-text"
                        value={editDescription}
                        onChange={(e) => setEditDescription(e.target.value)}
                        placeholder="Add a short description…"
                      />
                    </label>

                    <label className="mt-3 grid gap-1">
                      <span className="text-[11px] font-medium text-brand-text/60">Tags</span>
                      <div className="rounded-lg border border-brand-primary/20 bg-white p-3">
                        <div className="flex flex-wrap gap-2">
                          {editTags.length ? (
                            editTags.map((t) => (
                              <span
                                key={t}
                                className="group inline-flex items-center gap-1 rounded-full border border-brand-primary/15 bg-brand-bg px-2.5 py-1 text-xs font-medium text-brand-text shadow-soft"
                              >
                                {t}
                                <button
                                  type="button"
                                  className="ml-1 inline-flex h-4 w-4 items-center justify-center rounded-full text-brand-text/60 transition-colors hover:bg-white hover:text-brand-text"
                                  onClick={() => removeTag(t)}
                                  aria-label={`Remove tag ${t}`}
                                  title="Remove"
                                >
                                  ×
                                </button>
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-brand-text/60">No tags</span>
                          )}
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <input
                            className="h-10 flex-1 rounded-lg border border-brand-primary/20 bg-white px-3 text-sm text-brand-text"
                            value={tagInput}
                            onChange={(e) => setTagInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ',') {
                                e.preventDefault()
                                addTag(tagInput)
                                setTagInput('')
                              } else if (e.key === 'Backspace' && !tagInput && editTags.length) {
                                // quick remove last tag
                                removeTag(editTags[editTags.length - 1])
                              }
                            }}
                            placeholder="Type a tag and press Enter"
                          />
                          <button
                            type="button"
                            className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-brand-primary/20 bg-white px-3 py-2 text-sm font-medium text-brand-text shadow-soft transition-colors hover:bg-brand-bg disabled:opacity-60"
                            disabled={!tagInput.trim()}
                            onClick={() => {
                              addTag(tagInput)
                              setTagInput('')
                            }}
                          >
                            Add
                          </button>
                          {editTags.length ? (
                            <button
                              type="button"
                              className="inline-flex cursor-pointer items-center justify-center rounded-lg px-3 py-2 text-sm font-medium text-brand-text/70 transition-colors hover:bg-brand-bg"
                              onClick={() => setEditTags([])}
                            >
                              Clear
                            </button>
                          ) : null}
                        </div>
                      </div>
                    </label>
                  </section>

                  <section className="rounded-2xl border border-brand-primary/10 bg-white p-4 shadow-soft">
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-sm font-semibold text-brand-text">Subtasks</div>
                      <div className="text-xs text-brand-text/60">{detail.subtasks.length} items</div>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <input
                        className="h-10 flex-1 rounded-lg border border-brand-primary/20 bg-white px-3 text-sm text-brand-text"
                        value={subtaskTitle}
                        onChange={(e) => setSubtaskTitle(e.target.value)}
                        placeholder="Add a subtask…"
                      />
                      <button
                        type="button"
                        className="inline-flex cursor-pointer items-center justify-center rounded-lg bg-brand-primary px-4 py-2 text-sm font-medium text-white shadow-soft transition-colors hover:bg-brand-primary/90 disabled:opacity-60"
                        disabled={!subtaskTitle.trim()}
                        onClick={() => void onQuickAddSubtask()}
                      >
                        Add
                      </button>
                    </div>
                    <div className="mt-3 grid gap-2">
                      {detail.subtasks.length ? (
                        detail.subtasks
                          .slice()
                          .sort((a, b) => a.sort_order - b.sort_order)
                          .map((s) => (
                            <button
                              key={s.id}
                              type="button"
                              className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg border border-brand-primary/10 bg-brand-bg px-3 py-2 text-left text-sm text-brand-text shadow-soft transition-colors hover:bg-brand-bg/70"
                              onClick={() => void onToggleSubtask(s)}
                              title="Toggle completed"
                            >
                              <span className={s.status === 'completed' ? 'text-brand-text/50 line-through' : ''}>{s.title}</span>
                              <span className="text-xs text-brand-text/60">{s.status}</span>
                            </button>
                          ))
                      ) : (
                        <div className="text-sm text-brand-text/70">No subtasks yet.</div>
                      )}
                    </div>
                  </section>

                  <section className="rounded-2xl border border-brand-primary/10 bg-white p-4 shadow-soft">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold text-brand-text">AI Assist</div>
                        <div className="mt-1 text-xs text-brand-text/70">Breakdown, suggest metadata, and find similar tasks.</div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          className="inline-flex cursor-pointer items-center justify-center rounded-lg bg-brand-primary px-3 py-1.5 text-xs font-medium text-white shadow-soft transition-colors hover:bg-brand-primary/90 disabled:opacity-60"
                          disabled={aiBusy}
                          onClick={() =>
                            void runAi(() => breakdown({ task_id: detail.id }), (v) => {
                              setBreakdownResult(v)
                              setCreatedSubtaskKeys({})
                            })
                          }
                        >
                          Breakdown
                        </button>
                        <button
                          type="button"
                          className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-brand-primary/20 bg-white px-3 py-1.5 text-xs font-medium text-brand-text shadow-soft transition-colors hover:bg-brand-bg disabled:opacity-60"
                          disabled={aiBusy}
                          onClick={() =>
                            void runAi(
                              () => suggestMetadata({ title: detail.title, description: detail.description ?? undefined }),
                              (v) => setMetaResult(v),
                            )
                          }
                        >
                          Suggest metadata
                        </button>
                        <button
                          type="button"
                          className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-brand-primary/20 bg-white px-3 py-1.5 text-xs font-medium text-brand-text shadow-soft transition-colors hover:bg-brand-bg disabled:opacity-60"
                          disabled={aiBusy}
                          onClick={() => void runAi(() => similarTasks(detail.id, 5), (v) => setSimilarResult(v))}
                        >
                          Similar
                        </button>
                      </div>
                    </div>

                    {breakdownResult ? (
                      <div className="mt-4 rounded-xl border border-brand-primary/10 bg-brand-bg p-4">
                        {breakdownResult.reason ? (
                          <div className="text-xs text-brand-text/70">{breakdownResult.reason}</div>
                        ) : (
                          <div className="text-xs text-brand-text/70">Generated subtasks</div>
                        )}
                        <div className="mt-3 grid gap-2">
                          {breakdownResult.subtasks.map((s) => {
                            const key = `${s.sort_order}:${s.title}`
                            const createdId = createdSubtaskKeys[key]
                            return (
                              <button
                                key={key}
                                type="button"
                                className={`flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left text-sm shadow-soft transition-colors ${
                                  createdId
                                    ? 'cursor-not-allowed border-brand-primary/20 bg-brand-bg text-brand-text/70'
                                    : 'cursor-pointer border-brand-primary/10 bg-white text-brand-text hover:bg-brand-bg'
                                }`}
                                disabled={aiBusy || Boolean(createdId)}
                                onClick={() =>
                                  void (async () => {
                                    if (createdId) return
                                    setAiError(null)
                                    try {
                                      const res = await addSubtask(detail.id, {
                                        title: s.title,
                                        status: 'pending',
                                        sort_order: s.sort_order,
                                      })
                                      setCreatedSubtaskKeys((prev) => ({ ...prev, [key]: res.id }))
                                      await reloadDetail()
                                    } catch (e) {
                                      setAiError(e instanceof Error ? e.message : 'Failed to create subtask')
                                    }
                                  })()
                                }
                                title={createdId ? 'Already created' : 'Click to create this subtask'}
                              >
                                <span className={createdId ? 'line-through' : ''}>{s.title}</span>
                                {createdId ? <span className="text-xs text-brand-text/60">Created</span> : <span className="text-xs text-brand-text/60">Create</span>}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    ) : null}

                    {metaResult ? (
                      <div className="mt-4 rounded-xl border border-brand-primary/10 bg-brand-bg p-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <PriorityChip priority={metaResult.priority ?? undefined} />
                          <div className="flex flex-wrap gap-2">
                            {metaResult.tags.map((t) => (
                              <TagChip key={t}>{t}</TagChip>
                            ))}
                            {!metaResult.tags.length ? <span className="text-xs text-brand-text/60">No tags</span> : null}
                          </div>
                        </div>
                        {metaResult.reason ? <div className="mt-3 text-xs text-brand-text/70">{metaResult.reason}</div> : null}
                        <div className="mt-3 flex flex-wrap gap-2">
                          <button
                            type="button"
                            className="inline-flex cursor-pointer items-center justify-center rounded-lg bg-brand-primary px-3 py-1.5 text-xs font-medium text-white shadow-soft transition-colors hover:bg-brand-primary/90 disabled:opacity-60"
                            disabled={aiBusy}
                            onClick={() =>
                              void runAi(
                                () =>
                                  updateTask(detail.id, {
                                    tags: metaResult.tags,
                                    priority: metaResult.priority ?? undefined,
                                  }),
                                async (updated) => {
                                  setDetail(updated)
                                  await refresh()
                                },
                              )
                            }
                          >
                            Apply
                          </button>
                        </div>
                      </div>
                    ) : null}

                    {similarResult ? (
                      <div className="mt-4 rounded-xl border border-brand-primary/10 bg-brand-bg p-4">
                        <div className="text-xs text-brand-text/70">
                          Similar tasks ({similarResult.mode})
                        </div>
                        <div className="mt-3 grid gap-2">
                          {similarResult.items.length ? (
                            similarResult.items.map((t) => (
                              <button
                                key={t.id}
                                type="button"
                                className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg border border-brand-primary/10 bg-white px-3 py-2 text-left text-sm text-brand-text shadow-soft transition-colors hover:bg-brand-bg"
                                onClick={() => void openDrawer(t.id)}
                              >
                                <span className="truncate">{t.title}</span>
                                <span className="flex items-center gap-2">
                                  <TagChip>{t.priority}</TagChip>
                                </span>
                              </button>
                            ))
                          ) : (
                            <div className="text-sm text-brand-text/70">No similar tasks found.</div>
                          )}
                        </div>
                      </div>
                    ) : null}
                  </section>
                </>
              ) : null}
            </div>
          </aside>
        </div>
      ) : null}
    </div>
  )
}
