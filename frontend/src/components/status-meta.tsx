import type { ReactNode } from 'react'

import type { TaskStatus } from '../features/tasks/api'

export type StatusMeta = {
  label: string
  pillClass: string
  dotClass: string
  icon: ReactNode
}

export function getStatusMeta(status: TaskStatus): StatusMeta {
  switch (status) {
    case 'completed':
      return {
        label: 'completed',
        pillClass: 'border-emerald-200 bg-emerald-50 text-emerald-800',
        dotClass: 'bg-emerald-500',
        icon: (
          <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" aria-hidden="true">
            <path
              fill="currentColor"
              d="M7.667 13.2 4.6 10.133l1.06-1.06 2.007 2.007 6.673-6.673 1.06 1.06L7.667 13.2Z"
            />
          </svg>
        ),
      }
    case 'in_progress':
      return {
        label: 'in progress',
        pillClass: 'border-sky-200 bg-sky-50 text-sky-800',
        dotClass: 'bg-sky-500',
        icon: (
          <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 animate-spin" aria-hidden="true">
            <path
              fill="currentColor"
              d="M10 2a8 8 0 1 0 8 8h-2a6 6 0 1 1-6-6V2Z"
              opacity="0.35"
            />
            <path fill="currentColor" d="M18 10a8 8 0 0 0-8-8v2a6 6 0 0 1 6 6h2Z" />
          </svg>
        ),
      }
    case 'canceled':
      return {
        label: 'canceled',
        pillClass: 'border-rose-200 bg-rose-50 text-rose-800',
        dotClass: 'bg-rose-500',
        icon: (
          <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" aria-hidden="true">
            <path
              fill="currentColor"
              d="M11.414 10l3.536-3.536-1.414-1.414L10 8.586 6.464 5.05 5.05 6.464 8.586 10 5.05 13.536l1.414 1.414L10 11.414l3.536 3.536 1.414-1.414L11.414 10Z"
            />
          </svg>
        ),
      }
    case 'pending':
    default:
      return {
        label: 'pending',
        pillClass: 'border-slate-200 bg-slate-50 text-slate-800',
        dotClass: 'bg-slate-400',
        icon: (
          <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" aria-hidden="true">
            <path
              fill="currentColor"
              d="M10 2a8 8 0 1 0 8 8A8.01 8.01 0 0 0 10 2Zm1 8.414 2.293 2.293-1.414 1.414L9 11V5h2v5.414Z"
            />
          </svg>
        ),
      }
  }
}

