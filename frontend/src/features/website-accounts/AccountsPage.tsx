import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { Building2, ExternalLink, Eye, Globe, Pencil, Play, Plus, Search, Trash2 } from 'lucide-react'
import { toast } from 'react-toastify'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { DataTable } from '@/components/shared/DataTable'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/hooks/useAuth'
import { formatDateTime } from '@/lib/utils'
import { accountsService } from '@/services/accountsService'
import type { WebsiteAccount, WebsiteAccountInput } from '@/types/accounts'
import { AccountFormDialog } from './AccountFormDialog'
import { AccountViewDialog } from './AccountViewDialog'
import { LiveAgentRunDialog } from './LiveAgentRunDialog'

const PORTAL_URL = 'https://eportal.incometax.gov.in/iec/foservices/'

export function AccountsPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editingAccount, setEditingAccount] = useState<WebsiteAccount | null>(null)
  const [viewingAccount, setViewingAccount] = useState<WebsiteAccount | null>(null)
  const [deletingAccount, setDeletingAccount] = useState<WebsiteAccount | null>(null)
  const [runningAccount, setRunningAccount] = useState<WebsiteAccount | null>(null)

  const { data: accounts = [], isLoading } = useQuery({
    queryKey: ['accounts', search],
    queryFn: () => accountsService.list(search),
  })

  const createMutation = useMutation({
    mutationFn: (input: WebsiteAccountInput) =>
      accountsService.create(input, user?.full_name ?? 'Arjun Mehta'),
    onSuccess: () => {
      toast.success('Company account added.')
      setFormOpen(false)
      queryClient.invalidateQueries({ queryKey: ['accounts'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] })
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to create account.'),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: WebsiteAccountInput }) =>
      accountsService.update(id, input, user?.full_name ?? 'Arjun Mehta'),
    onSuccess: () => {
      toast.success('Company account updated.')
      setFormOpen(false)
      setEditingAccount(null)
      queryClient.invalidateQueries({ queryKey: ['accounts'] })
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to update account.'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => accountsService.remove(id, user?.full_name ?? 'Arjun Mehta'),
    onSuccess: () => {
      toast.success('Company account deleted.')
      setDeletingAccount(null)
      queryClient.invalidateQueries({ queryKey: ['accounts'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] })
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to delete account.'),
  })

  const columns = useMemo<ColumnDef<WebsiteAccount, unknown>[]>(
    () => [
      {
        accessorKey: 'website_name',
        header: 'Company',
        cell: ({ row }) => (
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-blue-50 text-primary">
              <Building2 className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground truncate max-w-[200px]">
                {row.original.website_name}
              </p>
              <p className="text-[11px] text-secondary truncate max-w-[200px]">
                {row.original.description || 'Income Tax e-Filing portal'}
              </p>
            </div>
          </div>
        ),
      },
      {
        accessorKey: 'username',
        header: 'Username',
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="text-xs font-medium text-foreground">{row.original.username}</p>
            <p className="font-mono text-[11px] text-slate-400">{row.original.masked_password}</p>
          </div>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        accessorKey: 'last_run_at',
        header: 'Last Run & Sync',
        cell: ({ row }) => (
          <div className="text-[11px] leading-snug text-secondary">
            <p>
              <span className="font-medium text-slate-600">Run:</span>{' '}
              {formatDateTime(row.original.last_run_at)}
            </p>
            <p>
              <span className="font-medium text-slate-600">Sync:</span>{' '}
              {formatDateTime(row.original.last_email_sync_at)}
            </p>
          </div>
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => {
          const item = row.original
          return (
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                variant="default"
                size="sm"
                onClick={() => setRunningAccount(item)}
                title="Run AI Agent"
              >
                <Play className="h-3 w-3" />
                Run
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setViewingAccount(item)}
                title="View account details"
              >
                <Eye className="h-3 w-3" />
                View
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setEditingAccount(item)
                  setFormOpen(true)
                }}
                title="Edit account"
              >
                <Pencil className="h-3 w-3" />
                Edit
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="border-red-200 text-error hover:bg-red-50 hover:text-error"
                onClick={() => setDeletingAccount(item)}
                title="Delete account"
              >
                <Trash2 className="h-3 w-3" />
                Delete
              </Button>
            </div>
          )
        },
      },
    ],
    [],
  )

  return (
    <div className="space-y-4">
      <PageHeader
        title="Website Accounts"
        description="Manage company credentials for the Income Tax e-Filing portal and run automated retrieval."
        actions={
          <Button
            onClick={() => {
              setEditingAccount(null)
              setFormOpen(true)
            }}
          >
            <Plus className="h-4 w-4" />
            Add Company
          </Button>
        }
      />

      {/* Portal URL Banner + Search */}
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-white p-3.5 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-blue-50 text-primary">
            <Globe className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-secondary">
              Target Portal
            </p>
            <a
              href={PORTAL_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline break-all"
            >
              {PORTAL_URL}
              <ExternalLink className="h-3 w-3 shrink-0" />
            </a>
          </div>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search company or username..."
            className="pl-9"
          />
        </div>
      </div>

      <DataTable
        columns={columns}
        data={accounts}
        isLoading={isLoading}
        emptyTitle="No company accounts configured"
        emptyDescription="Add a company account for the Income Tax e-Filing portal."
        emptyAction={
          <Button
            onClick={() => {
              setEditingAccount(null)
              setFormOpen(true)
            }}
          >
            <Plus className="h-4 w-4" />
            Add Company
          </Button>
        }
      />

      <AccountFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open)
          if (!open) setEditingAccount(null)
        }}
        initialAccount={editingAccount}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
        onSubmit={async (values) => {
          if (editingAccount) {
            await updateMutation.mutateAsync({ id: editingAccount.id, input: values })
          } else {
            await createMutation.mutateAsync(values)
          }
        }}
      />

      <AccountViewDialog
        account={viewingAccount}
        open={Boolean(viewingAccount)}
        onOpenChange={(open) => {
          if (!open) setViewingAccount(null)
        }}
        onRunAgent={(acc) => setRunningAccount(acc)}
      />

      <ConfirmDialog
        open={Boolean(deletingAccount)}
        onOpenChange={(open) => {
          if (!open) setDeletingAccount(null)
        }}
        title="Delete Company Account"
        description={`Are you sure you want to delete "${deletingAccount?.website_name}" (${deletingAccount?.username})? Stored credentials and automated sync schedule will be removed.`}
        confirmLabel="Delete Account"
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deletingAccount) {
            deleteMutation.mutate(deletingAccount.id)
          }
        }}
      />

      <LiveAgentRunDialog
        account={runningAccount}
        open={Boolean(runningAccount)}
        onOpenChange={(open) => {
          if (!open) setRunningAccount(null)
        }}
      />
    </div>
  )
}
