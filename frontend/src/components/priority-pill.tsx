import type { ReactNode } from 'react'

import type { TaskPriority } from '../features/tasks/api'

type PriorityMeta = {
  label: string
  pillClass: string
  icon: ReactNode
}

function getPriorityMeta(priority: TaskPriority): PriorityMeta {
  switch (priority) {
    case 'high':
      return {
        label: 'high',
        pillClass: 'border-rose-200 bg-rose-50 text-rose-800',
        icon: (
          <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" aria-hidden="true">
            <path fill="currentColor" d="M10 3 4 9h4v8h4V9h4L10 3Z" />
          </svg>
        ),
      }
    case 'low':
      return {
        label: 'low',
        pillClass: 'border-slate-200 bg-slate-50 text-slate-700',
        icon: (
          <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" aria-hidden="true">
            <path fill="currentColor" d="M10 17l6-6h-4V3H8v8H4l6 6Z" />
          </svg>
        ),
      }
    case 'medium':
    default:
      return {
        label: 'medium',
        pillClass: 'border-amber-200 bg-amber-50 text-amber-800',
        icon: (
          <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" aria-hidden="true">
            <path fill="currentColor" d="M4 9h12v2H4V9Z" />
          </svg>
        ),
      }
  }
}

export function PriorityPill({
  priority,
  compact,
}: {
  priority: TaskPriority
  compact?: boolean
}) {
  const meta = getPriorityMeta(priority)
  const padding = compact ? 'px-2 py-1 text-xs' : 'px-2.5 py-1 text-xs'
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border ${padding} font-medium shadow-soft ${meta.pillClass}`}
      title={meta.label}
    >
      {meta.icon}
      <span className="capitalize">{meta.label}</span>
    </span>
  )
}

