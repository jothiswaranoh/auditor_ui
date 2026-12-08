import { useState, type ReactNode } from 'react'
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from '@tanstack/react-table'
import { ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { EmptyState } from './EmptyState'
import { TableSkeleton } from './TableSkeleton'

export interface ServerPaginationConfig {
  page: number
  pageSize: number
  total: number
  totalPages: number
  onPageChange: (nextPage: number) => void
  onPageSizeChange?: (nextSize: number) => void
}

interface DataTableProps<TData> {
  columns: ColumnDef<TData, unknown>[]
  data: TData[]
  isLoading?: boolean
  emptyTitle?: string
  emptyDescription?: string
  emptyAction?: ReactNode
  serverPagination?: ServerPaginationConfig
  sortBy?: string
  sortDir?: 'asc' | 'desc'
  onServerSort?: (columnId: string) => void
  pageSize?: number
  onRowClick?: (row: TData) => void
}

export function DataTable<TData>({
  columns,
  data,
  isLoading = false,
  emptyTitle = 'No records found',
  emptyDescription = 'Adjust your filters or add a new record to get started.',
  emptyAction,
  serverPagination,
  sortBy,
  sortDir,
  onServerSort,
  pageSize = 10,
  onRowClick,
}: DataTableProps<TData>) {
  const [sorting, setSorting] = useState<SortingState>([])

  const table = useReactTable({
    data,
    columns,
    state: serverPagination ? undefined : { sorting },
    onSortingChange: serverPagination ? undefined : setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: serverPagination ? undefined : getSortedRowModel(),
    getPaginationRowModel: serverPagination ? undefined : getPaginationRowModel(),
    initialState: {
      pagination: {
        pageSize,
      },
    },
  })

  if (isLoading) {
    return <TableSkeleton rows={5} columns={Math.min(columns.length, 6)} />
  }

  if (!data.length) {
    return <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />
  }

  const currentPage = serverPagination ? serverPagination.page : table.getState().pagination.pageIndex + 1
  const totalPages = serverPagination ? serverPagination.totalPages : Math.max(1, table.getPageCount())
  const totalItems = serverPagination ? serverPagination.total : data.length

  const canPrev = serverPagination ? currentPage > 1 : table.getCanPreviousPage()
  const canNext = serverPagination ? currentPage < totalPages : table.getCanNextPage()

  const handlePrev = () => {
    if (serverPagination) {
      serverPagination.onPageChange(currentPage - 1)
    } else {
      table.previousPage()
    }
  }

  const handleNext = () => {
    if (serverPagination) {
      serverPagination.onPageChange(currentPage + 1)
    } else {
      table.nextPage()
    }
  }

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-white shadow-card">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className="border-b border-border bg-slate-50/80">
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort()
                  const colId = header.column.id
                  const isServerSorted = sortBy === colId

                  return (
                    <th
                      key={header.id}
                      className="whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wide text-secondary"
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          onClick={() => {
                            if (onServerSort) {
                              onServerSort(colId)
                            } else {
                              header.column.toggleSorting(header.column.getIsSorted() === 'asc')
                            }
                          }}
                          className="inline-flex items-center gap-1 hover:text-foreground"
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          <ArrowUpDown
                            className={cn(
                              'h-3.5 w-3.5',
                              isServerSorted ? 'text-primary' : 'text-slate-400',
                            )}
                          />
                          {isServerSorted && (
                            <span className="text-[10px] font-bold text-primary">
                              {sortDir === 'asc' ? '↑' : '↓'}
                            </span>
                          )}
                        </button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </th>
                  )
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-border">
            {table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                onClick={onRowClick ? () => onRowClick(row.original) : undefined}
                className={cn(
                  'transition-colors hover:bg-slate-50/80',
                  onRowClick && 'cursor-pointer',
                )}
              >
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="px-4 py-3 text-sm text-foreground align-middle">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-2 border-t border-border bg-slate-50/40 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-secondary">
          Showing page <span className="font-medium text-foreground">{currentPage}</span> of{' '}
          <span className="font-medium text-foreground">{totalPages}</span> ({totalItems} total record
          {totalItems === 1 ? '' : 's'})
        </p>
        <div className="flex items-center gap-2">
          {serverPagination?.onPageSizeChange && (
            <select
              aria-label="Rows per page"
              value={serverPagination.pageSize}
              onChange={(e) => serverPagination.onPageSizeChange?.(Number(e.target.value))}
              className="h-8 rounded-md border border-border bg-white px-2 text-xs text-foreground"
            >
              {[5, 10, 20, 50].map((size) => (
                <option key={size} value={size}>
                  {size} / page
                </option>
              ))}
            </select>
          )}
          <Button variant="outline" size="sm" onClick={handlePrev} disabled={!canPrev}>
            <ChevronLeft className="h-3.5 w-3.5" />
            Previous
          </Button>
          <Button variant="outline" size="sm" onClick={handleNext} disabled={!canNext}>
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  )
}
