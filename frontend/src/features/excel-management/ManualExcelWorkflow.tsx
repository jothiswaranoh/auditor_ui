import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertTriangle,
  CheckCircle2,
  Columns,
  Download,
  FilePlus2,
  Plus,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react'
import { toast } from 'react-toastify'
import { EmptyState } from '@/components/shared/EmptyState'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/hooks/useAuth'
import { cn, createId, formatBytes, formatDateTime } from '@/lib/utils'
import { excelService } from '@/services/excelService'
import type { ExcelValidationResult, ExcelWorkbook, ExcelWorksheet } from '@/types/excel'

export function ManualExcelWorkflow() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [workbook, setWorkbook] = useState<ExcelWorkbook | null>(null)
  const [validation, setValidation] = useState<ExcelValidationResult | null>(null)
  const [newSheetOpen, setNewSheetOpen] = useState(false)
  const [newSheetName, setNewSheetName] = useState('')
  const [newColOpen, setNewColOpen] = useState(false)
  const [newColName, setNewColName] = useState('')

  const { data: fetchedWorkbook, isLoading } = useQuery({
    queryKey: ['excel-workbook'],
    queryFn: () => excelService.getWorkbook(),
  })

  useEffect(() => {
    if (fetchedWorkbook && !workbook) {
      setWorkbook(fetchedWorkbook)
    }
  }, [fetchedWorkbook, workbook])

  const saveMutation = useMutation({
    mutationFn: (wb: ExcelWorkbook) =>
      excelService.saveWorkbook(wb, user?.full_name ?? 'Arjun Mehta'),
    onSuccess: (saved) => {
      setWorkbook(saved)
      queryClient.setQueryData(['excel-workbook'], saved)
      toast.success('Workbook saved successfully.')
    },
    onError: () => toast.error('Failed to save workbook.'),
  })

  const activeSheet: ExcelWorksheet | undefined = workbook?.worksheets.find(
    (s) => s.id === workbook.active_sheet_id,
  )

  const updateActiveSheet = (updater: (sheet: ExcelWorksheet) => ExcelWorksheet) => {
    if (!workbook || !activeSheet) return
    setValidation(null)
    setWorkbook({
      ...workbook,
      worksheets: workbook.worksheets.map((s) => (s.id === activeSheet.id ? updater(s) : s)),
    })
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const parsed = await excelService.parseUploadedFile(file, user?.full_name ?? 'Arjun Mehta')
      setWorkbook(parsed)
      setValidation(null)
      queryClient.setQueryData(['excel-workbook'], parsed)
      toast.success(`Loaded "${file.name}" (${parsed.worksheets.length} worksheet(s)).`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to parse Excel file.')
    } finally {
      e.target.value = ''
    }
  }

  const handleCellChange = (rowId: string, col: string, value: string) => {
    updateActiveSheet((sheet) => ({
      ...sheet,
      rows: sheet.rows.map((r) =>
        r.id === rowId ? { ...r, cells: { ...r.cells, [col]: value } } : r,
      ),
    }))
  }

  const handleAddRow = () => {
    if (!activeSheet) return
    const emptyCells: Record<string, string> = {}
    activeSheet.columns.forEach((c) => {
      emptyCells[c] = ''
    })
    updateActiveSheet((sheet) => ({
      ...sheet,
      rows: [...sheet.rows, { id: createId('row'), cells: emptyCells }],
    }))
  }

  const handleDeleteRow = (rowId: string) => {
    updateActiveSheet((sheet) => ({
      ...sheet,
      rows: sheet.rows.filter((r) => r.id !== rowId),
    }))
  }

  const handleAddColumn = (e: React.FormEvent) => {
    e.preventDefault()
    const col = newColName.trim()
    if (!col || !activeSheet) return
    if (activeSheet.columns.includes(col)) {
      toast.error(`Column "${col}" already exists.`)
      return
    }
    updateActiveSheet((sheet) => ({
      ...sheet,
      columns: [...sheet.columns, col],
      rows: sheet.rows.map((r) => ({ ...r, cells: { ...r.cells, [col]: '' } })),
    }))
    setNewColName('')
    setNewColOpen(false)
    toast.success(`Added column "${col}".`)
  }

  const handleAddFiveColumns = () => {
    if (!activeSheet) return
    const existingCount = activeSheet.columns.length
    const addedCols = Array.from({ length: 5 }, (_, i) => `Custom_Col_${existingCount + i + 1}`)
    updateActiveSheet((sheet) => ({
      ...sheet,
      columns: [...sheet.columns, ...addedCols],
      rows: sheet.rows.map((r) => {
        const nextCells = { ...r.cells }
        addedCols.forEach((c) => {
          nextCells[c] = ''
        })
        return { ...r, cells: nextCells }
      }),
    }))
    toast.success('Added 5 new columns to the worksheet.')
  }

  const handleGenerateSampleRecords = () => {
    if (!activeSheet) return
    const sampleRows = excelService.generateSampleRows(activeSheet.columns, 10)
    updateActiveSheet((sheet) => ({
      ...sheet,
      rows: [...sheet.rows, ...sampleRows],
    }))
    toast.success('Generated 10 sample accounting records.')
  }

  const handleCreateWorksheet = (e: React.FormEvent) => {
    e.preventDefault()
    const name = newSheetName.trim()
    if (!name || !workbook) return
    const sheet: ExcelWorksheet = {
      id: createId('sh'),
      name,
      columns: ['Txn Date', 'Type', 'Vendor Name', 'Expense Head', 'Bill No', 'Taxable Amt'],
      rows: [],
    }
    setWorkbook({
      ...workbook,
      worksheets: [...workbook.worksheets, sheet],
      active_sheet_id: sheet.id,
    })
    setNewSheetName('')
    setNewSheetOpen(false)
    setValidation(null)
    toast.success(`Created worksheet "${name}".`)
  }

  const handleValidate = () => {
    if (!activeSheet) return
    const result = excelService.validateWorksheet(activeSheet)
    setValidation(result)
    if (result.is_valid) {
      toast.success(`All ${result.total_rows} row(s) passed validation.`)
    } else {
      toast.warning(`Found ${result.error_count} validation issue(s) across ${result.total_rows} row(s).`)
    }
  }

  const handleDownload = () => {
    if (!workbook) return
    excelService.downloadWorkbook(workbook)
    toast.success(`Downloaded ${workbook.file_name}`)
  }

  if (isLoading || !workbook) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="h-64 animate-pulse rounded bg-slate-100" />
        </CardContent>
      </Card>
    )
  }

  const errorCellSet = new Set(
    validation?.errors.map((e) => `${e.row_id}::${e.column}`) ?? [],
  )

  return (
    <div className="space-y-4">
      {/* Toolbar Card */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle className="text-base">{workbook.file_name}</CardTitle>
              <CardDescription>
                Uploaded by {workbook.uploaded_by} · {formatDateTime(workbook.uploaded_at)} ·{' '}
                {formatBytes(workbook.size_bytes)}
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls"
                className="hidden"
                onChange={handleFileUpload}
              />
              <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                <Upload className="h-3.5 w-3.5" />
                Upload .xlsx/.xls
              </Button>
              <Button variant="outline" size="sm" onClick={() => setNewSheetOpen(true)}>
                <FilePlus2 className="h-3.5 w-3.5" />
                New Worksheet
              </Button>
              <Button variant="outline" size="sm" onClick={handleValidate}>
                <ShieldCheck className="h-3.5 w-3.5" />
                Validate
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => saveMutation.mutate(workbook)}
                disabled={saveMutation.isPending}
              >
                <Save className="h-3.5 w-3.5" />
                {saveMutation.isPending ? 'Saving...' : 'Save'}
              </Button>
              <Button size="sm" onClick={handleDownload}>
                <Download className="h-3.5 w-3.5" />
                Download
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Worksheet Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {workbook.worksheets.map((ws) => (
                <button
                  key={ws.id}
                  type="button"
                  onClick={() => {
                    setWorkbook({ ...workbook, active_sheet_id: ws.id })
                    setValidation(null)
                  }}
                  className={cn(
                    'rounded-md border px-3 py-1.5 text-xs font-medium transition-colors',
                    ws.id === workbook.active_sheet_id
                      ? 'border-primary bg-blue-50 text-primary'
                      : 'border-border bg-white text-secondary hover:bg-slate-50',
                  )}
                >
                  {ws.name} ({ws.rows.length})
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" onClick={handleAddRow}>
                <Plus className="h-3.5 w-3.5" />
                Add Row
              </Button>
              <Button variant="outline" size="sm" onClick={() => setNewColOpen(true)}>
                <Columns className="h-3.5 w-3.5" />
                Add Column
              </Button>
              <Button variant="outline" size="sm" onClick={handleAddFiveColumns}>
                <Columns className="h-3.5 w-3.5" />
                Add 5 Columns
              </Button>
              <Button variant="secondary" size="sm" onClick={handleGenerateSampleRecords}>
                <Sparkles className="h-3.5 w-3.5" />
                Generate 10 Sample Records
              </Button>
            </div>
          </div>

          {/* Validation Summary */}
          {validation && (
            <div
              className={cn(
                'rounded-md border p-3 text-xs',
                validation.is_valid
                  ? 'border-green-200 bg-green-50 text-success'
                  : 'border-amber-200 bg-amber-50 text-amber-900',
              )}
            >
              <div className="flex items-center gap-2 font-semibold">
                {validation.is_valid ? (
                  <CheckCircle2 className="h-4 w-4 text-success" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-warning" />
                )}
                <span>
                  {validation.is_valid
                    ? `Validation Passed: ${validation.valid_rows}/${validation.total_rows} rows are valid.`
                    : `Validation Issues: ${validation.error_count} error(s) found (${validation.valid_rows}/${validation.total_rows} rows valid).`}
                </span>
              </div>
              {validation.errors.length > 0 && (
                <ul className="mt-2 list-disc space-y-0.5 pl-5">
                  {validation.errors.slice(0, 5).map((err, i) => (
                    <li key={i}>
                      Row {err.row_index} ({err.column}): {err.message}
                    </li>
                  ))}
                  {validation.errors.length > 5 && (
                    <li>...and {validation.errors.length - 5} more issue(s).</li>
                  )}
                </ul>
              )}
            </div>
          )}

          {/* Spreadsheet Grid */}
          {!activeSheet || activeSheet.rows.length === 0 ? (
            <EmptyState
              title="Worksheet is empty"
              description="Add a row manually or generate 10 sample records to start editing."
              action={
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={handleAddRow}>
                    Add Row
                  </Button>
                  <Button size="sm" onClick={handleGenerateSampleRecords}>
                    Generate 10 Sample Records
                  </Button>
                </div>
              }
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-border bg-slate-50">
                    <th className="w-10 border-r border-border px-2.5 py-2 text-center font-semibold text-secondary">
                      #
                    </th>
                    {activeSheet.columns.map((col) => (
                      <th
                        key={col}
                        className="min-w-[140px] border-r border-border px-3 py-2 font-semibold text-secondary whitespace-nowrap"
                      >
                        {col}
                      </th>
                    ))}
                    <th className="w-12 px-2 py-2 text-center font-semibold text-secondary">
                      Del
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border bg-white">
                  {activeSheet.rows.map((row, idx) => (
                    <tr key={row.id} className="hover:bg-slate-50/70">
                      <td className="border-r border-border bg-slate-50/40 px-2.5 py-1.5 text-center text-secondary">
                        {idx + 1}
                      </td>
                      {activeSheet.columns.map((col) => {
                        const hasError = errorCellSet.has(`${row.id}::${col}`)
                        return (
                          <td
                            key={col}
                            className={cn(
                              'border-r border-border p-0',
                              hasError && 'bg-red-50',
                            )}
                          >
                            <input
                              type="text"
                              value={String(row.cells[col] ?? '')}
                              onChange={(e) => handleCellChange(row.id, col, e.target.value)}
                              className={cn(
                                'w-full bg-transparent px-2.5 py-2 text-xs text-foreground focus:bg-blue-50/50 focus:outline-none',
                                hasError && 'ring-1 ring-inset ring-error',
                              )}
                            />
                          </td>
                        )
                      })}
                      <td className="px-2 py-1 text-center">
                        <button
                          type="button"
                          onClick={() => handleDeleteRow(row.id)}
                          className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-error"
                          title="Delete row"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* New Worksheet Dialog */}
      <Dialog open={newSheetOpen} onOpenChange={setNewSheetOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Create New Worksheet</DialogTitle>
            <DialogDescription>Add a blank worksheet tab to the current workbook.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateWorksheet} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="sheet-name">Worksheet Name</Label>
              <Input
                id="sheet-name"
                placeholder="e.g., Sales_Register_Dec"
                value={newSheetName}
                onChange={(e) => setNewSheetName(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setNewSheetOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Create Worksheet</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Column Dialog */}
      <Dialog open={newColOpen} onOpenChange={setNewColOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Add Column</DialogTitle>
            <DialogDescription>Append a new column to "{activeSheet?.name}".</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddColumn} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="col-name">Column Header</Label>
              <Input
                id="col-name"
                placeholder="e.g., Cost Center"
                value={newColName}
                onChange={(e) => setNewColName(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setNewColOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">Add Column</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
