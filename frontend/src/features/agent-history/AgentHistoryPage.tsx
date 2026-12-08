import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { FileText, RotateCcw } from 'lucide-react'
import { DataTable } from '@/components/shared/DataTable'
import { PageHeader } from '@/components/shared/PageHeader'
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { LiveAgentRunDialog } from '@/features/website-accounts/LiveAgentRunDialog'
import { cn, formatDateTime, formatDuration } from '@/lib/utils'
import { accountsService } from '@/services/accountsService'
import { agentService } from '@/services/agentService'
import type { WebsiteAccount } from '@/types/accounts'
import type { AgentRun } from '@/types/agent'

export function AgentHistoryPage() {
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [selectedRun, setSelectedRun] = useState<AgentRun | null>(null)
  const [retryAccount, setRetryAccount] = useState<WebsiteAccount | null>(null)

  const { data: runs = [], isLoading } = useQuery({
    queryKey: ['agent-runs', statusFilter],
    queryFn: () => agentService.listRuns(statusFilter),
  })

  const { data: accounts = [] } = useQuery({
    queryKey: ['accounts'],
    queryFn: () => accountsService.list(),
  })

  const handleRetry = (run: AgentRun) => {
    const matched = accounts.find((a) => a.id === run.account_id)
    if (matched) {
      setRetryAccount(matched)
    } else {
      setRetryAccount({
        id: run.account_id,
        website_name: run.account_name,
        login_url: run.website_url,
        username: 'retry-user',
        masked_password: '••••••••',
        description: '',
        status: 'active',
        last_run_at: run.started_at,
        last_email_sync_at: null,
        emails_count: 0,
        created_at: run.started_at,
        updated_at: run.started_at,
        created_by: run.triggered_by,
      })
    }
  }

  const columns = useMemo<ColumnDef<AgentRun, unknown>[]>(
    () => [
      {
        accessorKey: 'account_name',
        header: 'Account',
        cell: ({ row }) => (
          <div>
            <p className="font-medium text-foreground">{row.original.account_name}</p>
            <p className="text-xs text-secondary">{row.original.triggered_by}</p>
          </div>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        accessorKey: 'duration_seconds',
        header: 'Duration',
        cell: ({ row }) => (
          <span className="text-xs font-medium text-foreground">
            {formatDuration(row.original.duration_seconds)}
          </span>
        ),
      },
      {
        accessorKey: 'emails_fetched',
        header: 'Emails Fetched',
        cell: ({ row }) => <span className="text-xs">{row.original.emails_fetched}</span>,
      },
      {
        accessorKey: 'started_at',
        header: 'Started At',
        cell: ({ row }) => (
          <span className="text-xs text-secondary whitespace-nowrap">
            {formatDateTime(row.original.started_at)}
          </span>
        ),
      },
      {
        accessorKey: 'error_message',
        header: 'Notes / Error',
        cell: ({ row }) =>
          row.original.error_message ? (
            <span className="block max-w-[260px] truncate text-xs text-error">
              {row.original.error_message}
            </span>
          ) : (
            <span className="text-xs text-secondary">Completed cleanly</span>
          ),
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5">
            <Button variant="outline" size="sm" onClick={() => setSelectedRun(row.original)}>
              <FileText className="h-3.5 w-3.5" />
              Logs
            </Button>
            {row.original.status === 'failed' && (
              <Button variant="default" size="sm" onClick={() => handleRetry(row.original)}>
                <RotateCcw className="h-3.5 w-3.5" />
                Retry
              </Button>
            )}
          </div>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [accounts],
  )

  return (
    <div className="space-y-5">
      <PageHeader
        title="Agent History"
        description="Inspect execution logs, durations, and retry failed browser automation runs."
        actions={
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-44">
              <SelectValue placeholder="Filter status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
              <SelectItem value="running">Running</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
            </SelectContent>
          </Select>
        }
      />

      <DataTable
        columns={columns}
        data={runs}
        isLoading={isLoading}
        emptyTitle="No agent runs recorded"
        emptyDescription="Run an agent from Website Accounts to view execution logs here."
      />

      {/* Log Viewer Modal */}
      <Dialog open={Boolean(selectedRun)} onOpenChange={(o) => !o && setSelectedRun(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <div className="flex items-center justify-between pr-6">
              <DialogTitle>Execution Logs — {selectedRun?.account_name}</DialogTitle>
              {selectedRun && <StatusBadge status={selectedRun.status} />}
            </div>
            <DialogDescription>
              Run ID: {selectedRun?.id} · Started {formatDateTime(selectedRun?.started_at)} ·
              Duration {formatDuration(selectedRun?.duration_seconds)}
            </DialogDescription>
          </DialogHeader>

          {selectedRun?.error_message && (
            <div className="rounded-md border border-red-200 bg-red-50 p-3 text-xs text-error">
              <strong>Error:</strong> {selectedRun.error_message}
            </div>
          )}

          <div className="max-h-72 overflow-y-auto rounded-md border border-border bg-slate-50 p-3 font-mono text-xs space-y-1.5">
            {selectedRun?.logs.map((log) => (
              <div key={log.id} className="flex items-start gap-2">
                <span className="shrink-0 text-slate-400">[{log.timestamp}]</span>
                <span
                  className={cn(
                    log.level === 'error' && 'text-error font-medium',
                    log.level === 'success' && 'text-success font-medium',
                    log.level === 'warn' && 'text-warning',
                    log.level === 'info' && 'text-slate-700',
                  )}
                >
                  {log.message}
                </span>
              </div>
            ))}
          </div>

          <DialogFooter>
            {selectedRun?.status === 'failed' && (
              <Button
                onClick={() => {
                  const run = selectedRun
                  setSelectedRun(null)
                  handleRetry(run)
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Retry Failed Run
              </Button>
            )}
            <Button variant="outline" onClick={() => setSelectedRun(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <LiveAgentRunDialog
        account={retryAccount}
        open={Boolean(retryAccount)}
        forceOutcome="success"
        onOpenChange={(open) => {
          if (!open) setRetryAccount(null)
        }}
      />
    </div>
  )
}
