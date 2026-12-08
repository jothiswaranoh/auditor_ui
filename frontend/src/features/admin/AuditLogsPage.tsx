import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { Search } from 'lucide-react'
import { DataTable } from '@/components/shared/DataTable'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { formatDateTime } from '@/lib/utils'
import { adminService } from '@/services/adminService'
import type { AuditLogEntry, AuditLogQueryParams } from '@/types/admin'

export function AuditLogsPage() {
  const [query, setQuery] = useState<AuditLogQueryParams>({
    page: 1,
    page_size: 10,
    search: '',
    module: 'all',
    status: 'all',
  })

  const { data, isLoading } = useQuery({
    queryKey: ['audit-logs', query],
    queryFn: () => adminService.listAuditLogs(query),
  })

  const columns = useMemo<ColumnDef<AuditLogEntry, unknown>[]>(
    () => [
      {
        accessorKey: 'timestamp',
        header: 'Timestamp',
        cell: ({ row }) => (
          <span className="text-xs text-secondary whitespace-nowrap">
            {formatDateTime(row.original.timestamp)}
          </span>
        ),
      },
      {
        accessorKey: 'actor_name',
        header: 'Actor',
        cell: ({ row }) => (
          <div>
            <p className="text-xs font-medium text-foreground">{row.original.actor_name}</p>
            <p className="text-[11px] text-secondary">{row.original.actor_role}</p>
          </div>
        ),
      },
      {
        accessorKey: 'module',
        header: 'Module',
        cell: ({ row }) => <span className="text-xs font-medium">{row.original.module}</span>,
      },
      {
        accessorKey: 'action',
        header: 'Action',
        cell: ({ row }) => (
          <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-foreground">
            {row.original.action}
          </span>
        ),
      },
      {
        accessorKey: 'target',
        header: 'Target',
        cell: ({ row }) => (
          <span className="block max-w-[180px] truncate text-xs text-foreground">
            {row.original.target}
          </span>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Outcome',
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        accessorKey: 'details',
        header: 'Details',
        cell: ({ row }) => (
          <span className="block max-w-[260px] truncate text-xs text-secondary">
            {row.original.details}
          </span>
        ),
      },
    ],
    [],
  )

  return (
    <div className="space-y-5">
      <PageHeader
        title="Audit Logs"
        description="Immutable security and operational trail across authentication, agents, Tally imports, and RBAC."
      />

      <div className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-white p-4 sm:grid-cols-3">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search actor, action, target, details..."
            className="pl-9"
            value={query.search ?? ''}
            onChange={(e) => setQuery((p) => ({ ...p, page: 1, search: e.target.value }))}
          />
        </div>

        <Select
          value={query.module ?? 'all'}
          onValueChange={(v) => setQuery((p) => ({ ...p, page: 1, module: v }))}
        >
          <SelectTrigger>
            <SelectValue placeholder="All Modules" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Modules</SelectItem>
            <SelectItem value="Auth">Auth</SelectItem>
            <SelectItem value="Website Accounts">Website Accounts</SelectItem>
            <SelectItem value="Excel Management">Excel Management</SelectItem>
            <SelectItem value="Tally Import">Tally Import</SelectItem>
            <SelectItem value="User Management">User Management</SelectItem>
            <SelectItem value="Access Management">Access Management</SelectItem>
            <SelectItem value="Session Management">Session Management</SelectItem>
            <SelectItem value="System Settings">System Settings</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={query.status ?? 'all'}
          onValueChange={(v) =>
            setQuery((p) => ({
              ...p,
              page: 1,
              status: v as AuditLogQueryParams['status'],
            }))
          }
        >
          <SelectTrigger>
            <SelectValue placeholder="All Outcomes" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Outcomes</SelectItem>
            <SelectItem value="success">Success</SelectItem>
            <SelectItem value="warning">Warning</SelectItem>
            <SelectItem value="failure">Failure</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <DataTable
        columns={columns}
        data={data?.items ?? []}
        isLoading={isLoading}
        emptyTitle="No audit entries match your filters"
        serverPagination={{
          page: data?.page ?? 1,
          pageSize: data?.page_size ?? 10,
          total: data?.total ?? 0,
          totalPages: data?.total_pages ?? 1,
          onPageChange: (nextPage) => setQuery((p) => ({ ...p, page: nextPage })),
          onPageSizeChange: (nextSize) =>
            setQuery((p) => ({ ...p, page: 1, page_size: nextSize })),
        }}
      />
    </div>
  )
}
