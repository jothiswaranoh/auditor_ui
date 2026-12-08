import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { Ban } from 'lucide-react'
import { toast } from 'react-toastify'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { DataTable } from '@/components/shared/DataTable'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import { formatDateTime } from '@/lib/utils'
import { adminService } from '@/services/adminService'
import type { UserSessionRecord } from '@/types/admin'

export function SessionManagementPage() {
  const queryClient = useQueryClient()
  const [terminating, setTerminating] = useState<UserSessionRecord | null>(null)

  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ['admin-sessions'],
    queryFn: () => adminService.listSessions(),
  })

  const terminateMutation = useMutation({
    mutationFn: (id: string) => adminService.terminateSession(id),
    onSuccess: () => {
      toast.success('User session terminated.')
      setTerminating(null)
      queryClient.invalidateQueries({ queryKey: ['admin-sessions'] })
      queryClient.invalidateQueries({ queryKey: ['audit-logs'] })
    },
  })

  const columns = useMemo<ColumnDef<UserSessionRecord, unknown>[]>(
    () => [
      {
        accessorKey: 'user_name',
        header: 'User',
        cell: ({ row }) => (
          <div>
            <p className="font-medium text-foreground">{row.original.user_name}</p>
            <p className="text-xs text-secondary">{row.original.user_email}</p>
          </div>
        ),
      },
      {
        accessorKey: 'role',
        header: 'Role',
        cell: ({ row }) => <span className="text-xs font-medium">{row.original.role}</span>,
      },
      {
        accessorKey: 'device',
        header: 'Device & Browser',
        cell: ({ row }) => (
          <div className="text-xs">
            <p className="text-foreground">{row.original.device}</p>
            <p className="text-secondary">
              {row.original.browser} · {row.original.ip_address}
            </p>
          </div>
        ),
      },
      {
        accessorKey: 'login_at',
        header: 'Last Login',
        cell: ({ row }) => (
          <span className="text-xs text-secondary whitespace-nowrap">
            {formatDateTime(row.original.login_at)}
          </span>
        ),
      },
      {
        accessorKey: 'last_activity_at',
        header: 'Last Activity',
        cell: ({ row }) => (
          <span className="text-xs text-secondary whitespace-nowrap">
            {formatDateTime(row.original.last_activity_at)}
          </span>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) =>
          row.original.status === 'active' ? (
            <Button
              variant="outline"
              size="sm"
              className="text-error hover:text-error"
              onClick={() => setTerminating(row.original)}
            >
              <Ban className="h-3.5 w-3.5" />
              Terminate
            </Button>
          ) : (
            <span className="text-xs text-secondary">—</span>
          ),
      },
    ],
    [],
  )

  return (
    <div className="space-y-5">
      <PageHeader
        title="Session Management"
        description="Monitor active user sessions, last login timestamps, and enforce immediate session termination."
      />

      <DataTable
        columns={columns}
        data={sessions}
        isLoading={isLoading}
        emptyTitle="No sessions recorded"
      />

      <ConfirmDialog
        open={Boolean(terminating)}
        onOpenChange={(o) => !o && setTerminating(null)}
        title="Terminate Active Session"
        description={`Force-logout "${terminating?.user_name}" (${terminating?.device})? They will need to re-authenticate immediately.`}
        confirmLabel="Terminate Session"
        loading={terminateMutation.isPending}
        onConfirm={() => {
          if (terminating) terminateMutation.mutate(terminating.id)
        }}
      />
    </div>
  )
}
