import { apiFetch } from '../../lib/http'

export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'canceled'
export type TaskPriority = 'low' | 'medium' | 'high'

export type TaskListItem = {
  id: number
  title: string
  description: string | null
  status: TaskStatus
  priority: TaskPriority
  category: string | null
  due_date: string | null
  created_at: string
  updated_at: string
  tags: string[]
}

export type SubtaskRead = {
  id: number
  title: string
  status: TaskStatus
  sort_order: number
}

export type TaskRead = TaskListItem & {
  subtasks: SubtaskRead[]
}

export type TaskListResponse = {
  items: TaskListItem[]
  page: number
  page_size: number
  total: number
}

export type TaskCreate = {
  title: string
  description?: string
  status?: TaskStatus
  priority?: TaskPriority
  tags?: string[]
  category?: string
  due_date?: string
}

export type TaskUpdate = Partial<Omit<TaskCreate, 'tags' | 'description'>> & {
  description?: string | null
  tags?: string[] | null
}

export async function listTasks(params: {
  page?: number
  page_size?: number
  status?: TaskStatus
  priority?: TaskPriority
  tag?: string
  tags?: string[]
  keyword?: string
  sort_by?: 'created_at' | 'updated_at' | 'priority' | 'status'
  sort_order?: 'asc' | 'desc'
}): Promise<TaskListResponse> {
  const search = new URLSearchParams()
  if (params.page) search.set('page', String(params.page))
  if (params.page_size) search.set('page_size', String(params.page_size))
  if (params.status) search.set('status', params.status)
  if (params.priority) search.set('priority', params.priority)
  if (params.tag) search.set('tag', params.tag)
  if (params.tags?.length) params.tags.forEach((t) => search.append('tags', t))
  if (params.keyword) search.set('keyword', params.keyword)
  if (params.sort_by) search.set('sort_by', params.sort_by)
  if (params.sort_order) search.set('sort_order', params.sort_order)
  return apiFetch<TaskListResponse>(`/api/tasks?${search.toString()}`)
}

export async function getTask(id: number): Promise<TaskRead> {
  return apiFetch<TaskRead>(`/api/tasks/${id}`)
}

export async function updateTask(id: number, payload: TaskUpdate): Promise<TaskRead> {
  return apiFetch<TaskRead>(`/api/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(payload) })
}

export async function createTask(payload: TaskCreate): Promise<TaskRead> {
  return apiFetch<TaskRead>('/api/tasks', { method: 'POST', body: JSON.stringify(payload) })
}

export async function deleteTask(id: number): Promise<void> {
  await apiFetch<{ ok: boolean }>(`/api/tasks/${id}`, { method: 'DELETE' })
}

export type SubtaskCreate = {
  title: string
  status?: TaskStatus
  sort_order?: number
}

export type SubtaskCreateResult = {
  id: number
  task_id: number
  title: string
  status: TaskStatus
  sort_order: number
}

export async function addSubtask(taskId: number, payload: SubtaskCreate): Promise<SubtaskCreateResult> {
  return apiFetch<SubtaskCreateResult>(`/api/tasks/${taskId}/subtasks`, { method: 'POST', body: JSON.stringify(payload) })
}

export type SubtaskUpdate = {
  title?: string
  status?: TaskStatus
  sort_order?: number
}

export async function updateSubtask(taskId: number, subtaskId: number, payload: SubtaskUpdate): Promise<void> {
  await apiFetch<{ ok: boolean }>(`/api/tasks/${taskId}/subtasks/${subtaskId}`, { method: 'PATCH', body: JSON.stringify(payload) })
}

export type SimilarTasksResponse = {
  mode: 'semantic' | 'keyword_fallback'
  items: TaskListItem[]
  note: string | null
}

export async function similarTasks(taskId: number, top_k = 5): Promise<SimilarTasksResponse> {
  const search = new URLSearchParams()
  search.set('top_k', String(top_k))
  return apiFetch<SimilarTasksResponse>(`/api/tasks/similar/${taskId}?${search.toString()}`)
}

export type SemanticSearchRequest = {
  query: string
  top_k?: number
}

export async function semanticSearch(payload: SemanticSearchRequest): Promise<SimilarTasksResponse> {
  return apiFetch<SimilarTasksResponse>('/api/tasks/semantic-search', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}
