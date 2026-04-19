import type { TaskStatus } from '../features/tasks/api'

import { getStatusMeta } from './status-meta'

export function StatusPill({
  status,
  compact,
}: {
  status: TaskStatus
  compact?: boolean
}) {
  const meta = getStatusMeta(status)
  const padding = compact ? 'px-2 py-1 text-xs' : 'px-2.5 py-1 text-xs'
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border ${padding} font-medium shadow-soft ${meta.pillClass}`}
      title={meta.label}
    >
      <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} aria-hidden="true" />
      <span className="inline-flex items-center gap-1.5">
        {meta.icon}
        <span className="capitalize">{meta.label}</span>
      </span>
    </span>
  )
}
