import { cn } from '@/lib/utils'

type BadgeTone = 'success' | 'warning' | 'error' | 'info' | 'neutral'

const TONE_CLASSES: Record<BadgeTone, string> = {
  success: 'bg-green-50 text-success border-green-200',
  warning: 'bg-amber-50 text-warning border-amber-200',
  error: 'bg-red-50 text-error border-red-200',
  info: 'bg-blue-50 text-primary border-blue-200',
  neutral: 'bg-slate-100 text-slate-600 border-slate-200',
}

const STATUS_MAP: Record<string, { label: string; tone: BadgeTone }> = {
  active: { label: 'Active', tone: 'success' },
  inactive: { label: 'Inactive', tone: 'neutral' },
  error: { label: 'Error', tone: 'error' },
  completed: { label: 'Completed', tone: 'success' },
  success: { label: 'Success', tone: 'success' },
  connected: { label: 'Connected', tone: 'success' },
  disconnected: { label: 'Disconnected', tone: 'error' },
  untested: { label: 'Untested', tone: 'neutral' },
  running: { label: 'Running', tone: 'info' },
  pending: { label: 'Pending', tone: 'warning' },
  validating: { label: 'Validating', tone: 'info' },
  importing: { label: 'Importing', tone: 'info' },
  ready_to_import: { label: 'Ready to Import', tone: 'neutral' },
  partially_completed: { label: 'Partially Completed', tone: 'warning' },
  failed: { label: 'Failed', tone: 'error' },
  failure: { label: 'Failure', tone: 'error' },
  warning: { label: 'Warning', tone: 'warning' },
  unread: { label: 'Unread', tone: 'info' },
  read: { label: 'Read', tone: 'neutral' },
  processed: { label: 'Processed', tone: 'success' },
  expired: { label: 'Expired', tone: 'warning' },
  terminated: { label: 'Terminated', tone: 'error' },
}

interface StatusBadgeProps {
  status: string
  label?: string
  tone?: BadgeTone
  className?: string
}

export function StatusBadge({ status, label, tone, className }: StatusBadgeProps) {
  const mapped = STATUS_MAP[status.toLowerCase()] ?? {
    label: status,
    tone: 'neutral' as BadgeTone,
  }
  const finalTone = tone ?? mapped.tone
  const finalLabel = label ?? mapped.label

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        TONE_CLASSES[finalTone],
        className,
      )}
    >
      <span
        className={cn(
          'h-1.5 w-1.5 rounded-full',
          finalTone === 'success' && 'bg-success',
          finalTone === 'warning' && 'bg-warning',
          finalTone === 'error' && 'bg-error',
          finalTone === 'info' && 'bg-primary',
          finalTone === 'neutral' && 'bg-slate-400',
        )}
      />
      {finalLabel}
    </span>
  )
}
