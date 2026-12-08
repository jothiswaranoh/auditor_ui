import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { Eye } from 'lucide-react'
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
import { formatDateTime, formatDuration } from '@/lib/utils'
import { tallyService } from '@/services/tallyService'
import type { TallyImportJob } from '@/types/tally'

export function ImportHistoryPage() {
  const [selectedJob, setSelectedJob] = useState<TallyImportJob | null>(null)

  const { data: jobs = [], isLoading } = useQuery({
    queryKey: ['import-history'],
    queryFn: () => tallyService.listImportHistory(),
  })

  const columns = useMemo<ColumnDef<TallyImportJob, unknown>[]>(
    () => [
      {
        accessorKey: 'file_name',
        header: 'Excel File / Sheet',
        cell: ({ row }) => (
          <div>
            <p className="font-medium text-foreground">{row.original.file_name}</p>
            <p className="text-xs text-secondary">
              Sheet: {row.original.sheet_name} · {row.original.company_name}
            </p>
          </div>
        ),
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        accessorKey: 'total_records',
        header: 'Total',
        cell: ({ row }) => <span className="text-xs font-medium">{row.original.total_records}</span>,
      },
      {
        accessorKey: 'successful_records',
        header: 'Successful',
        cell: ({ row }) => (
          <span className="text-xs font-semibold text-success">
            {row.original.successful_records}
          </span>
        ),
      },
      {
        accessorKey: 'failed_records',
        header: 'Failed',
        cell: ({ row }) => (
          <span
            className={`text-xs font-semibold ${
              row.original.failed_records > 0 ? 'text-error' : 'text-secondary'
            }`}
          >
            {row.original.failed_records}
          </span>
        ),
      },
      {
        accessorKey: 'import_date',
        header: 'Import Date',
        cell: ({ row }) => (
          <span className="text-xs text-secondary whitespace-nowrap">
            {formatDateTime(row.original.import_date)}
          </span>
        ),
      },
      {
        accessorKey: 'triggered_by',
        header: 'Triggered By',
        cell: ({ row }) => <span className="text-xs">{row.original.triggered_by}</span>,
      },
      {
        id: 'actions',
        header: 'Details',
        enableSorting: false,
        cell: ({ row }) => (
          <Button variant="outline" size="sm" onClick={() => setSelectedJob(row.original)}>
            <Eye className="h-3.5 w-3.5" />
            View
          </Button>
        ),
      },
    ],
    [],
  )

  return (
    <div className="space-y-5">
      <PageHeader
        title="Import History"
        description="Audit past Excel-to-Tally import batches, success counts, and row-level error details."
      />

      <DataTable
        columns={columns}
        data={jobs}
        isLoading={isLoading}
        emptyTitle="No Tally imports yet"
        emptyDescription="Run an Auto Import to Tally from Excel & Tally to see batch history here."
      />

      <Dialog open={Boolean(selectedJob)} onOpenChange={(o) => !o && setSelectedJob(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <div className="flex items-center justify-between pr-6">
              <DialogTitle>Import Details — {selectedJob?.file_name}</DialogTitle>
              {selectedJob && <StatusBadge status={selectedJob.status} />}
            </div>
            <DialogDescription>
              Job {selectedJob?.id} · Company: {selectedJob?.company_name} · Duration:{' '}
              {formatDuration(selectedJob?.duration_seconds)}
            </DialogDescription>
          </DialogHeader>

          {selectedJob && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-md border border-border bg-slate-50 p-2.5">
                  <p className="text-[11px] text-secondary">Total</p>
                  <p className="text-lg font-semibold">{selectedJob.total_records}</p>
                </div>
                <div className="rounded-md border border-green-200 bg-green-50 p-2.5">
                  <p className="text-[11px] text-success">Successful</p>
                  <p className="text-lg font-semibold text-success">
                    {selectedJob.successful_records}
                  </p>
                </div>
                <div className="rounded-md border border-red-200 bg-red-50 p-2.5">
                  <p className="text-[11px] text-error">Failed</p>
                  <p className="text-lg font-semibold text-error">{selectedJob.failed_records}</p>
                </div>
              </div>

              {selectedJob.errors.length > 0 ? (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-error">Error Details</p>
                  <div className="max-h-60 overflow-y-auto rounded-md border border-red-200">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-red-200 bg-red-50">
                        <tr>
                          <th className="px-3 py-2">Row</th>
                          <th className="px-3 py-2">Ref</th>
                          <th className="px-3 py-2">Field</th>
                          <th className="px-3 py-2">Error</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-red-100 bg-white">
                        {selectedJob.errors.map((err, idx) => (
                          <tr key={idx}>
                            <td className="px-3 py-2 font-medium">{err.row_number}</td>
                            <td className="px-3 py-2">{err.voucher_ref}</td>
                            <td className="px-3 py-2 font-mono">{err.field}</td>
                            <td className="px-3 py-2 text-error">{err.error_message}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <p className="rounded-md border border-green-200 bg-green-50 p-3 text-xs text-success">
                  No errors recorded in this import batch.
                </p>
              )}
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedJob(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
