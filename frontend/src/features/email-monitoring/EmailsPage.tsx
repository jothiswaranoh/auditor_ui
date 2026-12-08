import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { CheckCheck, Download, Eye, FilterX, Paperclip, Search } from 'lucide-react'
import { toast } from 'react-toastify'
import * as XLSX from 'xlsx'
import { DataTable } from '@/components/shared/DataTable'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { formatDateTime } from '@/lib/utils'
import { accountsService } from '@/services/accountsService'
import { emailsService } from '@/services/emailsService'
import type { EmailQueryParams, EmailRecord, EmailStatus } from '@/types/emails'
import { EmailDetailDialog } from './EmailDetailDialog'

export function EmailsPage() {
  const queryClient = useQueryClient()
  const [query, setQuery] = useState<EmailQueryParams>({
    page: 1,
    page_size: 8,
    search: '',
    account_id: 'all',
    sender: '',
    date_from: '',
    date_to: '',
    status: 'all',
    sort_by: 'received_at',
    sort_dir: 'desc',
  })
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [viewingEmail, setViewingEmail] = useState<EmailRecord | null>(null)

  const { data: accounts = [] } = useQuery({
    queryKey: ['accounts'],
    queryFn: () => accountsService.list(),
  })

  const { data, isLoading } = useQuery({
    queryKey: ['emails', query],
    queryFn: () => emailsService.list(query),
  })

  const markReadMutation = useMutation({
    mutationFn: (id: string) => emailsService.markAsRead(id),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['emails'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] })
      if (viewingEmail?.id === updated.id) {
        setViewingEmail(updated)
      }
      toast.success('Email marked as read.')
    },
  })

  const markBulkMutation = useMutation({
    mutationFn: (ids: string[]) => emailsService.markManyAsRead(ids),
    onSuccess: () => {
      setSelectedIds([])
      queryClient.invalidateQueries({ queryKey: ['emails'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] })
      toast.success('Selected emails marked as read.')
    },
  })

  const handleServerSort = (colId: string) => {
    const validCols = ['account_name', 'sender_name', 'subject', 'received_at', 'status']
    if (!validCols.includes(colId)) return
    const typedCol = colId as EmailQueryParams['sort_by']
    setQuery((prev) => ({
      ...prev,
      page: 1,
      sort_by: typedCol,
      sort_dir: prev.sort_by === typedCol && prev.sort_dir === 'asc' ? 'desc' : 'asc',
    }))
  }

  const handleExportExcel = async () => {
    try {
      const items = await emailsService.getAllForExport({
        search: query.search,
        account_id: query.account_id,
        sender: query.sender,
        date_from: query.date_from,
        date_to: query.date_to,
        status: query.status,
        sort_by: query.sort_by,
        sort_dir: query.sort_dir,
      })

      const rows = items.map((e) => ({
        'Website Account': e.account_name,
        Sender: e.sender_name,
        'Sender Email': e.sender_email,
        Subject: e.subject,
        'Received Date': formatDateTime(e.received_at),
        Status: e.status,
        Attachments: e.attachments.map((a) => a.filename).join(', '),
      }))

      const ws = XLSX.utils.json_to_sheet(rows)
      const wb = XLSX.utils.book_new()
      XLSX.utils.book_append_sheet(wb, ws, 'Retrieved_Emails')
      XLSX.writeFile(wb, `Audior_Emails_Export_${new Date().toISOString().slice(0, 10)}.xlsx`)
      toast.success(`Exported ${items.length} email record(s) to Excel.`)
    } catch {
      toast.error('Failed to export emails.')
    }
  }

  const resetFilters = () => {
    setQuery({
      page: 1,
      page_size: 8,
      search: '',
      account_id: 'all',
      sender: '',
      date_from: '',
      date_to: '',
      status: 'all',
      sort_by: 'received_at',
      sort_dir: 'desc',
    })
  }

  const pageItems = data?.items ?? []

  const columns = useMemo<ColumnDef<EmailRecord, unknown>[]>(
    () => [
      {
        id: 'select',
        enableSorting: false,
        header: () => {
          const allSelected =
            pageItems.length > 0 && pageItems.every((e) => selectedIds.includes(e.id))
          return (
            <Checkbox
              checked={allSelected}
              onCheckedChange={(checked) => {
                if (checked) {
                  setSelectedIds(pageItems.map((e) => e.id))
                } else {
                  setSelectedIds([])
                }
              }}
              aria-label="Select all on page"
            />
          )
        },
        cell: ({ row }) => (
          <Checkbox
            checked={selectedIds.includes(row.original.id)}
            onCheckedChange={(checked) => {
              setSelectedIds((prev) =>
                checked
                  ? [...prev, row.original.id]
                  : prev.filter((id) => id !== row.original.id),
              )
            }}
            aria-label={`Select email ${row.original.subject}`}
          />
        ),
      },
      {
        accessorKey: 'account_name',
        id: 'account_name',
        header: 'Website Account',
        cell: ({ row }) => (
          <span className="block max-w-[170px] truncate text-xs font-medium text-foreground">
            {row.original.account_name}
          </span>
        ),
      },
      {
        accessorKey: 'sender_name',
        id: 'sender_name',
        header: 'Sender',
        cell: ({ row }) => (
          <span className="block max-w-[160px] truncate text-xs font-medium text-foreground">
            {row.original.sender_name}
          </span>
        ),
      },
      {
        accessorKey: 'sender_email',
        header: 'Sender Email',
        enableSorting: false,
        cell: ({ row }) => (
          <span className="block max-w-[180px] truncate text-xs text-secondary">
            {row.original.sender_email}
          </span>
        ),
      },
      {
        accessorKey: 'subject',
        id: 'subject',
        header: 'Subject',
        cell: ({ row }) => (
          <div className="max-w-[280px]">
            <div className="flex items-center gap-1.5">
              <span
                className={`truncate text-xs ${
                  row.original.status === 'unread'
                    ? 'font-semibold text-foreground'
                    : 'font-medium text-slate-700'
                }`}
              >
                {row.original.subject}
              </span>
              {row.original.has_attachments && (
                <Paperclip className="h-3 w-3 shrink-0 text-slate-400" />
              )}
            </div>
            <p className="truncate text-[11px] text-secondary">{row.original.body_preview}</p>
          </div>
        ),
      },
      {
        accessorKey: 'received_at',
        id: 'received_at',
        header: 'Received Date',
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-xs text-secondary">
            {formatDateTime(row.original.received_at)}
          </span>
        ),
      },
      {
        accessorKey: 'status',
        id: 'status',
        header: 'Status',
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              title="View email"
              onClick={() => setViewingEmail(row.original)}
            >
              <Eye className="h-4 w-4" />
            </Button>
            {row.original.status === 'unread' && (
              <Button
                variant="ghost"
                size="icon"
                title="Mark as read"
                onClick={() => markReadMutation.mutate(row.original.id)}
              >
                <CheckCheck className="h-4 w-4 text-primary" />
              </Button>
            )}
          </div>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pageItems, selectedIds],
  )

  return (
    <div className="space-y-5">
      <PageHeader
        title="Email Monitoring"
        description="Search, filter, inspect, and export emails retrieved from monitored portals."
        actions={
          <>
            {selectedIds.length > 0 && (
              <Button
                variant="outline"
                onClick={() => markBulkMutation.mutate(selectedIds)}
                disabled={markBulkMutation.isPending}
              >
                <CheckCheck className="h-4 w-4" />
                Mark {selectedIds.length} Read
              </Button>
            )}
            <Button variant="outline" onClick={handleExportExcel}>
              <Download className="h-4 w-4" />
              Export to Excel
            </Button>
          </>
        }
      />

      {/* Filter Bar */}
      <div className="grid grid-cols-1 gap-3 rounded-lg border border-border bg-white p-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search subject, sender, account..."
            className="pl-9"
            value={query.search ?? ''}
            onChange={(e) => setQuery((p) => ({ ...p, page: 1, search: e.target.value }))}
          />
        </div>

        <Select
          value={query.account_id ?? 'all'}
          onValueChange={(val) => setQuery((p) => ({ ...p, page: 1, account_id: val }))}
        >
          <SelectTrigger>
            <SelectValue placeholder="All Accounts" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Accounts</SelectItem>
            {accounts.map((acc) => (
              <SelectItem key={acc.id} value={acc.id}>
                {acc.website_name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Input
          placeholder="Filter by sender..."
          value={query.sender ?? ''}
          onChange={(e) => setQuery((p) => ({ ...p, page: 1, sender: e.target.value }))}
        />

        <Input
          type="date"
          aria-label="Received from date"
          value={query.date_from ?? ''}
          onChange={(e) => setQuery((p) => ({ ...p, page: 1, date_from: e.target.value }))}
        />

        <div className="flex items-center gap-2">
          <Select
            value={query.status ?? 'all'}
            onValueChange={(val) =>
              setQuery((p) => ({ ...p, page: 1, status: val as EmailStatus | 'all' }))
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="unread">Unread</SelectItem>
              <SelectItem value="read">Read</SelectItem>
              <SelectItem value="processed">Processed</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="ghost" size="icon" onClick={resetFilters} title="Clear filters">
            <FilterX className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={pageItems}
        isLoading={isLoading}
        emptyTitle="No matching emails found"
        emptyDescription="Try clearing your date, sender, or account filters."
        emptyAction={
          <Button variant="outline" onClick={resetFilters}>
            Clear All Filters
          </Button>
        }
        sortBy={query.sort_by}
        sortDir={query.sort_dir}
        onServerSort={handleServerSort}
        serverPagination={{
          page: data?.page ?? 1,
          pageSize: data?.page_size ?? query.page_size,
          total: data?.total ?? 0,
          totalPages: data?.total_pages ?? 1,
          onPageChange: (nextPage) => setQuery((p) => ({ ...p, page: nextPage })),
          onPageSizeChange: (nextSize) =>
            setQuery((p) => ({ ...p, page: 1, page_size: nextSize })),
        }}
      />

      <EmailDetailDialog
        email={viewingEmail}
        open={Boolean(viewingEmail)}
        onOpenChange={(open) => {
          if (!open) setViewingEmail(null)
        }}
        onMarkRead={(id) => markReadMutation.mutate(id)}
      />
    </div>
  )
}
