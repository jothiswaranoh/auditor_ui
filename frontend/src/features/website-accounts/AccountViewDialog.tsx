import { ExternalLink, Lock, Mail, Play } from 'lucide-react'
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
import type { WebsiteAccount } from '@/types/accounts'

interface AccountViewDialogProps {
  account: WebsiteAccount | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onRunAgent: (account: WebsiteAccount) => void
}

export function AccountViewDialog({
  account,
  open,
  onOpenChange,
  onRunAgent,
}: AccountViewDialogProps) {
  if (!account) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="flex items-center justify-between gap-2 pr-6">
            <DialogTitle>{account.website_name}</DialogTitle>
            <StatusBadge status={account.status} />
          </div>
          <DialogDescription>Account details and synchronization metadata</DialogDescription>
        </DialogHeader>

        <div className="space-y-3 rounded-lg border border-border bg-slate-50/60 p-4 text-sm">
          <div className="grid grid-cols-3 gap-2">
            <span className="text-xs font-medium text-secondary">Login URL</span>
            <a
              href={account.login_url}
              target="_blank"
              rel="noreferrer"
              className="col-span-2 inline-flex items-center gap-1 truncate text-xs font-medium text-primary hover:underline"
            >
              {account.login_url}
              <ExternalLink className="h-3 w-3 shrink-0" />
            </a>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <span className="text-xs font-medium text-secondary">Username</span>
            <span className="col-span-2 break-all text-xs font-medium text-foreground">
              {account.username}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <span className="text-xs font-medium text-secondary">Password</span>
            <span className="col-span-2 inline-flex items-center gap-1.5 text-xs text-secondary">
              <Lock className="h-3 w-3" />
              {account.masked_password} (encrypted at rest)
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <span className="text-xs font-medium text-secondary">Emails Synced</span>
            <span className="col-span-2 inline-flex items-center gap-1.5 text-xs font-medium text-foreground">
              <Mail className="h-3.5 w-3.5 text-primary" />
              {account.emails_count} retrieved
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <span className="text-xs font-medium text-secondary">Last Run</span>
            <span className="col-span-2 text-xs text-foreground">
              {formatDateTime(account.last_run_at)}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <span className="text-xs font-medium text-secondary">Last Email Sync</span>
            <span className="col-span-2 text-xs text-foreground">
              {formatDateTime(account.last_email_sync_at)}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <span className="text-xs font-medium text-secondary">Created By</span>
            <span className="col-span-2 text-xs text-foreground">
              {account.created_by} on {formatDateTime(account.created_at)}
            </span>
          </div>
        </div>

        {account.description && (
          <div>
            <p className="text-xs font-medium text-secondary">Description</p>
            <p className="mt-1 text-sm text-foreground">{account.description}</p>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button
            onClick={() => {
              onOpenChange(false)
              onRunAgent(account)
            }}
          >
            <Play className="h-3.5 w-3.5" />
            Run Agent Now
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
