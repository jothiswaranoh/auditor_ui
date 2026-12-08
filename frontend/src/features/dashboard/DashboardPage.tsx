import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  FileSpreadsheet,
  Globe,
  Mail,
  PlayCircle,
  XCircle,
} from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { formatDateTime, formatDuration } from '@/lib/utils'
import { dashboardService } from '@/services/dashboardService'

export function DashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard-overview'],
    queryFn: () => dashboardService.getOverview(),
  })

  const stats = [
    {
      label: 'Total Website Accounts',
      value: data?.summary.total_accounts ?? 0,
      icon: Globe,
      tone: 'text-primary bg-blue-50',
    },
    {
      label: 'Active Accounts',
      value: data?.summary.active_accounts ?? 0,
      icon: CheckCircle2,
      tone: 'text-success bg-green-50',
    },
    {
      label: 'Total Emails Retrieved',
      value: data?.summary.total_emails_retrieved ?? 0,
      icon: Mail,
      tone: 'text-primary bg-blue-50',
    },
    {
      label: 'Agent Runs',
      value: data?.summary.agent_runs ?? 0,
      icon: PlayCircle,
      tone: 'text-slate-700 bg-slate-100',
    },
    {
      label: 'Successful Runs',
      value: data?.summary.successful_runs ?? 0,
      icon: Activity,
      tone: 'text-success bg-green-50',
    },
    {
      label: 'Failed Runs',
      value: data?.summary.failed_runs ?? 0,
      icon: XCircle,
      tone: 'text-error bg-red-50',
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Operational overview of monitored email portals, AI agent runs, and Tally voucher imports."
        actions={
          <>
            <Button variant="outline" asChild>
              <Link to="/accounts">Manage Accounts</Link>
            </Button>
            <Button asChild>
              <Link to="/excel-tally">Open Excel & Tally</Link>
            </Button>
          </>
        }
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <Card key={stat.label}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-secondary">{stat.label}</span>
                  <span className={`flex h-8 w-8 items-center justify-center rounded-md ${stat.tone}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                {isLoading ? (
                  <div className="mt-3 h-7 w-16 animate-pulse rounded bg-slate-200" />
                ) : (
                  <p className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
                    {stat.value.toLocaleString()}
                  </p>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Activity Panels */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent Agent Activity */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <div>
              <CardTitle>Recent Agent Activity</CardTitle>
              <CardDescription>Latest automated portal login and retrieval runs</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/agent-history" className="text-xs text-primary">
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="divide-y divide-border pt-0">
            {isLoading ? (
              <div className="space-y-3 py-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-12 animate-pulse rounded bg-slate-100" />
                ))}
              </div>
            ) : (
              data?.recent_agent_runs.map((run) => (
                <div key={run.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{run.account_name}</p>
                    <p className="mt-0.5 text-xs text-secondary">
                      {formatDateTime(run.started_at)} · {formatDuration(run.duration_seconds)} ·{' '}
                      {run.emails_fetched} email{run.emails_fetched === 1 ? '' : 's'}
                    </p>
                    {run.error_message && (
                      <p className="mt-1 truncate text-xs text-error">{run.error_message}</p>
                    )}
                  </div>
                  <StatusBadge status={run.status} />
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Recent Emails */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <div>
              <CardTitle>Recent Emails</CardTitle>
              <CardDescription>Latest messages synced by the browser agent</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/emails" className="text-xs text-primary">
                Open Inbox <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="divide-y divide-border pt-0">
            {isLoading ? (
              <div className="space-y-3 py-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-12 animate-pulse rounded bg-slate-100" />
                ))}
              </div>
            ) : (
              data?.recent_emails.map((email) => (
                <div key={email.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{email.subject}</p>
                    <p className="mt-0.5 truncate text-xs text-secondary">
                      {email.sender_name} ({email.sender_email}) · {formatDateTime(email.received_at)}
                    </p>
                  </div>
                  <StatusBadge status={email.status} />
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Import Activity */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
          <div>
            <CardTitle>Recent Import Activity</CardTitle>
            <CardDescription>Latest Excel-to-Tally voucher batch imports</CardDescription>
          </div>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/import-history" className="text-xs text-primary">
              Import History <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-12 animate-pulse rounded bg-slate-100" />
              ))}
            </div>
          ) : (
            <div className="divide-y divide-border">
              {data?.recent_imports.map((job) => (
                <div
                  key={job.id}
                  className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-slate-100 text-secondary">
                      <FileSpreadsheet className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {job.file_name}{' '}
                        <span className="font-normal text-secondary">({job.sheet_name})</span>
                      </p>
                      <p className="mt-0.5 text-xs text-secondary">
                        {formatDateTime(job.import_date)} · {job.successful_records}/{job.total_records}{' '}
                        records imported · Triggered by {job.triggered_by}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={job.status} />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
