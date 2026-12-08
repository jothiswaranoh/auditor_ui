import { useEffect, useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Database,
  Play,
  RefreshCw,
  Settings2,
  Upload,
} from 'lucide-react'
import { toast } from 'react-toastify'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { useAuth } from '@/hooks/useAuth'
import { cn, formatDateTime } from '@/lib/utils'
import { excelService } from '@/services/excelService'
import { tallyService } from '@/services/tallyService'
import type { ExcelWorkbook } from '@/types/excel'
import type {
  TallyConnectionSettings,
  TallyFieldKey,
  TallyFieldMapping,
  TallyImportJob,
  TallyImportStatus,
} from '@/types/tally'

type PipelineStep = 1 | 2 | 3 | 4

const STEP_LABELS: { step: PipelineStep; title: string; subtitle: string }[] = [
  { step: 1, title: '1. Upload & Select', subtitle: 'Choose Excel sheet' },
  { step: 2, title: '2. Map & Validate', subtitle: 'Map columns to Tally' },
  { step: 3, title: '3. Preview & Review', subtitle: 'Inspect mapped records' },
  { step: 4, title: '4. Import Results', subtitle: 'Tally XML execution' },
]

function suggestTallyField(col: string): TallyFieldKey | '' {
  const c = col.toLowerCase()
  if (c.includes('date')) return 'voucher_date'
  if (c.includes('type')) return 'voucher_type'
  if (c.includes('vendor') || c.includes('party')) return 'party_name'
  if (c.includes('head') || c.includes('ledger')) return 'ledger_name'
  if (c.includes('bill') || c.includes('inv')) return 'invoice_no'
  if (c.includes('gstin')) return 'gstin'
  if (c.includes('gst') || c.includes('tax')) return 'tax_amount'
  if (c.includes('amt') || c.includes('amount')) return 'amount'
  if (c.includes('remark') || c.includes('narration')) return 'narration'
  if (c.includes('ref')) return 'reference'
  return ''
}

export function AutoTallyWorkflow() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const uploadRef = useRef<HTMLInputElement | null>(null)
  const fieldDefs = tallyService.getFieldDefinitions()

  const { data: workbookData } = useQuery({
    queryKey: ['excel-workbook'],
    queryFn: () => excelService.getWorkbook(),
  })

  const { data: connData } = useQuery({
    queryKey: ['tally-connection'],
    queryFn: () => tallyService.getConnectionSettings(),
  })

  const [workbook, setWorkbook] = useState<ExcelWorkbook | null>(null)
  const [selectedSheetId, setSelectedSheetId] = useState<string>('')
  const [mappings, setMappings] = useState<TallyFieldMapping[]>([])
  const [step, setStep] = useState<PipelineStep>(1)
  const [importStatus, setImportStatus] = useState<TallyImportStatus>('ready_to_import')
  const [importResult, setImportResult] = useState<TallyImportJob | null>(null)
  const [conn, setConn] = useState<TallyConnectionSettings>({
    host: '127.0.0.1',
    port: 9000,
    company_name: 'Audior Enterprises Pvt. Ltd. (FY 2026-27)',
    use_ssl: false,
    last_tested_at: null,
    connection_status: 'untested',
  })

  useEffect(() => {
    if (workbookData) {
      setWorkbook(workbookData)
      setSelectedSheetId((prev) => prev || workbookData.active_sheet_id)
    }
  }, [workbookData])

  useEffect(() => {
    if (connData) setConn(connData)
  }, [connData])

  const selectedSheet = useMemo(
    () => workbook?.worksheets.find((s) => s.id === selectedSheetId) ?? workbook?.worksheets[0],
    [workbook, selectedSheetId],
  )

  useEffect(() => {
    if (selectedSheet) {
      setMappings(
        selectedSheet.columns.map((col) => ({
          excel_column: col,
          tally_field: suggestTallyField(col),
        })),
      )
    }
  }, [selectedSheet])

  const testConnMutation = useMutation({
    mutationFn: () => tallyService.testConnection(conn),
    onSuccess: (updated) => {
      setConn(updated)
      queryClient.setQueryData(['tally-connection'], updated)
      toast.success(`Connected to Tally company "${updated.company_name}".`)
    },
    onError: (err) => {
      setConn((prev) => ({ ...prev, connection_status: 'disconnected' }))
      toast.error(err instanceof Error ? err.message : 'Tally connection failed.')
    },
  })

  const saveConnMutation = useMutation({
    mutationFn: () => tallyService.saveConnectionSettings(conn),
    onSuccess: (updated) => {
      setConn(updated)
      toast.success('Tally connection settings saved.')
    },
  })

  const handleUploadExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const parsed = await excelService.parseUploadedFile(file, user?.full_name ?? 'Arjun Mehta')
      setWorkbook(parsed)
      setSelectedSheetId(parsed.active_sheet_id)
      setImportResult(null)
      setImportStatus('ready_to_import')
      setStep(2)
      queryClient.setQueryData(['excel-workbook'], parsed)
      toast.success(`Loaded "${file.name}" for Tally import.`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not parse file.')
    } finally {
      e.target.value = ''
    }
  }

  const requiredMapped = useMemo(() => {
    const mappedFields = new Set(mappings.map((m) => m.tally_field).filter(Boolean))
    const missing = fieldDefs.filter((f) => f.required && !mappedFields.has(f.key))
    return { ok: missing.length === 0, missing }
  }, [mappings, fieldDefs])

  const handleValidateAndPreview = () => {
    setImportStatus('validating')
    setTimeout(() => {
      if (!requiredMapped.ok) {
        setImportStatus('ready_to_import')
        toast.error(
          `Map required Tally fields first: ${requiredMapped.missing.map((m) => m.label).join(', ')}`,
        )
        return
      }
      setImportStatus('ready_to_import')
      setStep(3)
      toast.success('Field mapping validated. Review records before importing.')
    }, 350)
  }

  const handleRunAutoImport = async () => {
    if (!workbook || !selectedSheet) return
    setImportStatus('importing')
    try {
      const job = await tallyService.runAutoImport({
        file_name: workbook.file_name,
        worksheet: selectedSheet,
        mappings,
        connection: conn,
        triggered_by: user?.full_name ?? 'Arjun Mehta',
      })
      setImportResult(job)
      setImportStatus(job.status)
      setStep(4)
      queryClient.invalidateQueries({ queryKey: ['import-history'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] })

      if (job.status === 'completed') {
        toast.success(`Imported ${job.successful_records} records into Tally.`)
      } else if (job.status === 'partially_completed') {
        toast.warning(
          `Partially completed: ${job.successful_records} succeeded, ${job.failed_records} failed.`,
        )
      } else {
        toast.error('Tally import failed. Check error details.')
      }
    } catch (err) {
      setImportStatus('failed')
      toast.error(err instanceof Error ? err.message : 'Import failed.')
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
      {/* Main Pipeline */}
      <div className="space-y-4 xl:col-span-2">
        {/* Stepper Header */}
        <Card>
          <CardContent className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-secondary">Pipeline Status:</span>
                <StatusBadge status={importStatus} />
              </div>
              <span className="text-xs text-secondary">
                Active File: <strong className="text-foreground">{workbook?.file_name ?? '—'}</strong>
              </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {STEP_LABELS.map((item) => {
                const isActive = step === item.step
                const isDone = step > item.step
                return (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => {
                      if (item.step <= 3 || importResult) setStep(item.step)
                    }}
                    className={cn(
                      'rounded-md border p-2.5 text-left transition-colors',
                      isActive
                        ? 'border-primary bg-blue-50/70'
                        : isDone
                          ? 'border-green-200 bg-green-50/50'
                          : 'border-border bg-white',
                    )}
                  >
                    <p
                      className={cn(
                        'text-xs font-semibold',
                        isActive ? 'text-primary' : isDone ? 'text-success' : 'text-foreground',
                      )}
                    >
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-secondary">{item.subtitle}</p>
                  </button>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Step 1: Upload / Select Sheet */}
        {step === 1 && (
          <Card>
            <CardHeader>
              <CardTitle>Step 1: Select Workbook & Worksheet</CardTitle>
              <CardDescription>
                Upload a new Excel file or use the active workbook from Manual Excel Management.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-slate-50/70 p-6 text-center">
                <Upload className="mb-2 h-7 w-7 text-primary" />
                <p className="text-sm font-medium text-foreground">
                  Upload .xlsx or .xls file for Tally import
                </p>
                <p className="mt-1 text-xs text-secondary">
                  Columns do not need to match Tally names — you will map them in Step 2.
                </p>
                <input
                  ref={uploadRef}
                  type="file"
                  accept=".xlsx,.xls"
                  className="hidden"
                  onChange={handleUploadExcel}
                />
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={() => uploadRef.current?.click()}
                >
                  Choose Excel File
                </Button>
              </div>

              {workbook && (
                <div className="space-y-2">
                  <Label>Or Select Worksheet from Current Workbook ({workbook.file_name})</Label>
                  <Select value={selectedSheet?.id} onValueChange={setSelectedSheetId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select worksheet" />
                    </SelectTrigger>
                    <SelectContent>
                      {workbook.worksheets.map((ws) => (
                        <SelectItem key={ws.id} value={ws.id}>
                          {ws.name} ({ws.rows.length} rows, {ws.columns.length} columns)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="flex justify-end">
                <Button onClick={() => setStep(2)} disabled={!selectedSheet}>
                  Continue to Field Mapping
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 2: Configurable Field Mapping */}
        {step === 2 && selectedSheet && (
          <Card>
            <CardHeader>
              <CardTitle>Step 2: Configure Excel → Tally Field Mapping</CardTitle>
              <CardDescription>
                Map columns from <strong>{selectedSheet.name}</strong> to Tally voucher fields.
                Required fields: Voucher Date, Voucher Type, Party Ledger Name, Expense / Sales Ledger, Net Amount.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="overflow-hidden rounded-lg border border-border">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-border bg-slate-50">
                    <tr>
                      <th className="px-4 py-2.5 font-semibold text-secondary">Excel Column</th>
                      <th className="px-4 py-2.5 font-semibold text-secondary">Sample Value</th>
                      <th className="px-4 py-2.5 font-semibold text-secondary">Mapped Tally Field</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border bg-white">
                    {mappings.map((mapping, idx) => {
                      const sampleVal = selectedSheet.rows[0]?.cells[mapping.excel_column] ?? '—'
                      return (
                        <tr key={mapping.excel_column}>
                          <td className="px-4 py-2.5 font-medium text-foreground">
                            {mapping.excel_column}
                          </td>
                          <td className="px-4 py-2.5 text-secondary max-w-[180px] truncate">
                            {String(sampleVal || '—')}
                          </td>
                          <td className="px-4 py-2">
                            <Select
                              value={mapping.tally_field || '__ignore__'}
                              onValueChange={(val) => {
                                const next = [...mappings]
                                next[idx] = {
                                  ...next[idx],
                                  tally_field: val === '__ignore__' ? '' : (val as TallyFieldKey),
                                }
                                setMappings(next)
                              }}
                            >
                              <SelectTrigger className="h-8 text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="__ignore__">— Do Not Map —</SelectItem>
                                {fieldDefs.map((f) => (
                                  <SelectItem key={f.key} value={f.key}>
                                    {f.label} {f.required ? '*' : ''}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {!requiredMapped.ok && (
                <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                  <span>
                    Missing required Tally mappings:{' '}
                    <strong>{requiredMapped.missing.map((m) => m.label).join(', ')}</strong>
                  </span>
                </div>
              )}

              <div className="flex justify-between">
                <Button variant="outline" onClick={() => setStep(1)}>
                  Back
                </Button>
                <Button
                  onClick={handleValidateAndPreview}
                  disabled={importStatus === 'validating'}
                >
                  {importStatus === 'validating' ? 'Validating...' : 'Validate & Preview'}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 3: Preview & Auto Import */}
        {step === 3 && selectedSheet && (
          <Card>
            <CardHeader>
              <CardTitle>Step 3: Review Mapped Records & Import to Tally</CardTitle>
              <CardDescription>
                Previewing {selectedSheet.rows.length} record(s) mapped for company{' '}
                <strong>{conn.company_name}</strong> ({conn.host}:{conn.port}).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-border bg-slate-50">
                    <tr>
                      <th className="px-3 py-2 font-semibold text-secondary">#</th>
                      {mappings
                        .filter((m) => m.tally_field)
                        .map((m) => (
                          <th
                            key={m.excel_column}
                            className="px-3 py-2 font-semibold text-secondary whitespace-nowrap"
                          >
                            {fieldDefs.find((f) => f.key === m.tally_field)?.label ?? m.tally_field}
                          </th>
                        ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border bg-white">
                    {selectedSheet.rows.map((row, idx) => (
                      <tr key={row.id}>
                        <td className="px-3 py-2 text-secondary">{idx + 1}</td>
                        {mappings
                          .filter((m) => m.tally_field)
                          .map((m) => {
                            const val = String(row.cells[m.excel_column] ?? '')
                            const isBlank = !val.trim()
                            return (
                              <td
                                key={m.excel_column}
                                className={cn(
                                  'px-3 py-2 whitespace-nowrap',
                                  isBlank && m.tally_field === 'party_name'
                                    ? 'bg-red-50 text-error font-medium'
                                    : 'text-foreground',
                                )}
                              >
                                {isBlank ? '— (blank)' : val}
                              </td>
                            )
                          })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-between">
                <Button variant="outline" onClick={() => setStep(2)}>
                  Back to Mapping
                </Button>
                <Button
                  variant="success"
                  onClick={handleRunAutoImport}
                  disabled={importStatus === 'importing'}
                >
                  <Play className="h-4 w-4" />
                  {importStatus === 'importing' ? 'Importing to Tally...' : 'Auto Import to Tally'}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 4: Results */}
        {step === 4 && importResult && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Step 4: Tally Import Results</CardTitle>
                  <CardDescription>
                    Job {importResult.id} · Completed {formatDateTime(importResult.import_date)}
                  </CardDescription>
                </div>
                <StatusBadge status={importResult.status} />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-lg border border-border bg-slate-50 p-3">
                  <p className="text-xs text-secondary">Total Records</p>
                  <p className="mt-1 text-xl font-semibold text-foreground">
                    {importResult.total_records}
                  </p>
                </div>
                <div className="rounded-lg border border-green-200 bg-green-50 p-3">
                  <p className="text-xs text-success">Successful</p>
                  <p className="mt-1 text-xl font-semibold text-success">
                    {importResult.successful_records}
                  </p>
                </div>
                <div className="rounded-lg border border-red-200 bg-red-50 p-3">
                  <p className="text-xs text-error">Failed</p>
                  <p className="mt-1 text-xl font-semibold text-error">
                    {importResult.failed_records}
                  </p>
                </div>
              </div>

              {importResult.errors.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-error">Row Error Details</p>
                  <div className="overflow-hidden rounded-lg border border-red-200">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-red-200 bg-red-50">
                        <tr>
                          <th className="px-3 py-2 font-semibold text-error">Row</th>
                          <th className="px-3 py-2 font-semibold text-error">Ref</th>
                          <th className="px-3 py-2 font-semibold text-error">Field</th>
                          <th className="px-3 py-2 font-semibold text-error">Error Message</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-red-100 bg-white">
                        {importResult.errors.map((err, i) => (
                          <tr key={i}>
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
                <div className="flex items-center gap-2 rounded-md border border-green-200 bg-green-50 p-3 text-xs text-success">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>All records were imported into Tally Prime without errors.</span>
                </div>
              )}

              <div className="flex justify-between">
                <Button variant="outline" onClick={() => setStep(1)}>
                  Start Another Import
                </Button>
                <Button variant="outline" onClick={() => setStep(2)}>
                  Fix Mapping & Re-run
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Tally Connection Settings Sidebar Card */}
      <div>
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-primary" />
                <CardTitle>Tally Connection</CardTitle>
              </div>
              <StatusBadge status={conn.connection_status} />
            </div>
            <CardDescription>Configure TallyPrime / Tally.ERP 9 XML Gateway</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="tally-host">Tally Host</Label>
              <Input
                id="tally-host"
                value={conn.host}
                onChange={(e) => setConn((p) => ({ ...p, host: e.target.value }))}
                placeholder="127.0.0.1"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tally-port">Port (use 9999 to simulate failure)</Label>
              <Input
                id="tally-port"
                type="number"
                value={conn.port}
                onChange={(e) => setConn((p) => ({ ...p, port: Number(e.target.value) || 0 }))}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tally-company">Target Company Name</Label>
              <Input
                id="tally-company"
                value={conn.company_name}
                onChange={(e) => setConn((p) => ({ ...p, company_name: e.target.value }))}
              />
            </div>

            <div className="flex items-center justify-between rounded-md border border-border px-3 py-2">
              <span className="text-xs font-medium text-foreground">Use HTTPS / SSL Tunnel</span>
              <Switch
                checked={conn.use_ssl}
                onCheckedChange={(checked) => setConn((p) => ({ ...p, use_ssl: checked }))}
              />
            </div>

            {conn.last_tested_at && (
              <p className="text-[11px] text-secondary">
                Last tested: {formatDateTime(conn.last_tested_at)}
              </p>
            )}

            <div className="flex flex-col gap-2">
              <Button
                variant="outline"
                onClick={() => testConnMutation.mutate()}
                disabled={testConnMutation.isPending}
              >
                <RefreshCw
                  className={cn('h-3.5 w-3.5', testConnMutation.isPending && 'animate-spin')}
                />
                {testConnMutation.isPending ? 'Testing Connection...' : 'Test Connection'}
              </Button>
              <Button
                onClick={() => saveConnMutation.mutate()}
                disabled={saveConnMutation.isPending}
              >
                <Settings2 className="h-3.5 w-3.5" />
                {saveConnMutation.isPending ? 'Saving...' : 'Save Settings'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
