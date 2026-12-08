import { CheckCheck, Mail, Paperclip } from 'lucide-react'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { formatDateTime } from '@/lib/utils'
import type { EmailRecord } from '@/types/emails'

interface EmailDetailDialogProps {
  email: EmailRecord | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onMarkRead: (emailId: string) => void
}

export function EmailDetailDialog({
  email,
  open,
  onOpenChange,
  onMarkRead,
}: EmailDetailDialogProps) {
  if (!email) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <div className="flex items-start justify-between gap-3 pr-6">
            <div className="space-y-1">
              <DialogTitle className="leading-snug">{email.subject}</DialogTitle>
              <DialogDescription>
                From {email.sender_name} &lt;{email.sender_email}&gt; via {email.account_name}
              </DialogDescription>
            </div>
            <StatusBadge status={email.status} />
          </div>
        </DialogHeader>

        <div className="flex flex-wrap items-center gap-4 rounded-md border border-border bg-slate-50 px-3 py-2 text-xs text-secondary">
          <span>
            <strong className="text-foreground">Received:</strong>{' '}
            {formatDateTime(email.received_at)}
          </span>
          <span>
            <strong className="text-foreground">Synced:</strong> {formatDateTime(email.synced_at)}
          </span>
        </div>

        <div className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-md border border-border bg-white p-4 text-sm leading-relaxed text-foreground">
          {email.body_full}
        </div>

        {email.attachments.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-secondary">
              Attachments ({email.attachments.length})
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {email.attachments.map((att) => (
                <div
                  key={att.id}
                  className="flex items-center justify-between rounded-md border border-border bg-slate-50 px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Paperclip className="h-3.5 w-3.5 shrink-0 text-primary" />
                    <span className="truncate font-medium text-foreground">{att.filename}</span>
                  </div>
                  <span className="shrink-0 text-secondary">{att.size_kb} KB</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <DialogFooter>
          {email.status === 'unread' && (
            <Button
              variant="outline"
              onClick={() => {
                onMarkRead(email.id)
              }}
            >
              <CheckCheck className="h-4 w-4" />
              Mark as Read
            </Button>
          )}
          <Button onClick={() => onOpenChange(false)}>
            <Mail className="h-4 w-4" />
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
