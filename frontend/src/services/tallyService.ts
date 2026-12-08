import { createId, delay } from '@/lib/utils'
import type { ExcelWorksheet } from '@/types/excel'
import type {
  TallyConnectionSettings,
  TallyFieldDefinition,
  TallyFieldMapping,
  TallyImportErrorDetail,
  TallyImportJob,
} from '@/types/tally'
import { appendAuditLog, mockDb, TALLY_FIELD_DEFINITIONS } from './mockDb'

export const tallyService = {
  getFieldDefinitions(): TallyFieldDefinition[] {
    return TALLY_FIELD_DEFINITIONS
  },

  async getConnectionSettings(): Promise<TallyConnectionSettings> {
    await delay(150)
    return { ...mockDb.tallyConnection }
  },

  async saveConnectionSettings(
    settings: Pick<TallyConnectionSettings, 'host' | 'port' | 'company_name' | 'use_ssl'>,
  ): Promise<TallyConnectionSettings> {
    await delay(250)
    mockDb.tallyConnection = {
      ...mockDb.tallyConnection,
      ...settings,
    }
    return { ...mockDb.tallyConnection }
  },

  async testConnection(
    settings: Pick<TallyConnectionSettings, 'host' | 'port' | 'company_name' | 'use_ssl'>,
  ): Promise<TallyConnectionSettings> {
    await delay(450)
    const isValidHost = settings.host.trim().length > 0 && settings.port > 0 && settings.company_name.trim().length > 0
    if (!isValidHost) {
      throw new Error('Please provide a valid Tally host, port, and company name.')
    }
    const simulatedSuccess = settings.port !== 9999
    mockDb.tallyConnection = {
      ...settings,
      last_tested_at: new Date().toISOString(),
      connection_status: simulatedSuccess ? 'connected' : 'disconnected',
    }
    if (!simulatedSuccess) {
      throw new Error(`Unable to reach Tally XML Server at ${settings.host}:${settings.port}.`)
    }
    return { ...mockDb.tallyConnection }
  },

  async listImportHistory(): Promise<TallyImportJob[]> {
    await delay(220)
    return [...mockDb.importJobs]
  },

  async runAutoImport(params: {
    file_name: string
    worksheet: ExcelWorksheet
    mappings: TallyFieldMapping[]
    connection: TallyConnectionSettings
    triggered_by?: string
  }): Promise<TallyImportJob> {
    await delay(800)

    const { file_name, worksheet, mappings, connection, triggered_by = 'Arjun Mehta' } = params
    const fieldToColumn = new Map<string, string>()
    mappings.forEach((m) => {
      if (m.tally_field) {
        fieldToColumn.set(m.tally_field, m.excel_column)
      }
    })

    const errors: TallyImportErrorDetail[] = []
    let successCount = 0

    worksheet.rows.forEach((row, idx) => {
      const rowNum = idx + 1
      const invCol = fieldToColumn.get('invoice_no')
      const voucherRef = invCol ? String(row.cells[invCol] ?? `ROW-${rowNum}`) : `ROW-${rowNum}`

      const partyCol = fieldToColumn.get('party_name')
      const partyVal = partyCol ? String(row.cells[partyCol] ?? '').trim() : ''

      const amtCol = fieldToColumn.get('amount')
      const amtVal = amtCol ? Number(row.cells[amtCol]) : NaN

      const dateCol = fieldToColumn.get('voucher_date')
      const dateVal = dateCol ? String(row.cells[dateCol] ?? '').trim() : ''

      if (!partyVal) {
        errors.push({
          row_number: rowNum,
          voucher_ref: voucherRef,
          field: 'party_name',
          error_message: 'Missing Party Ledger Name in mapped Excel column.',
        })
      } else if (Number.isNaN(amtVal) || amtVal <= 0) {
        errors.push({
          row_number: rowNum,
          voucher_ref: voucherRef,
          field: 'amount',
          error_message: 'Net Amount must be a positive number.',
        })
      } else if (!dateVal) {
        errors.push({
          row_number: rowNum,
          voucher_ref: voucherRef,
          field: 'voucher_date',
          error_message: 'Voucher Date is blank.',
        })
      } else {
        successCount += 1
      }
    })

    const total = worksheet.rows.length
    const failedCount = total - successCount
    let status: TallyImportJob['status'] = 'completed'
    if (total === 0 || (successCount === 0 && failedCount > 0)) {
      status = 'failed'
    } else if (failedCount > 0) {
      status = 'partially_completed'
    }

    const job: TallyImportJob = {
      id: createId('imp'),
      file_name,
      sheet_name: worksheet.name,
      company_name: connection.company_name,
      status,
      total_records: total,
      successful_records: successCount,
      failed_records: failedCount,
      import_date: new Date().toISOString(),
      duration_seconds: Math.max(3, Math.round(total * 0.6)),
      triggered_by,
      mappings,
      errors,
    }

    mockDb.importJobs.unshift(job)
    appendAuditLog({
      actor_name: triggered_by,
      actor_email: 'arjun.mehta@audior.in',
      actor_role: 'Super Admin',
      action: status === 'completed' ? 'TALLY_IMPORT_COMPLETED' : status === 'partially_completed' ? 'TALLY_IMPORT_PARTIAL' : 'TALLY_IMPORT_FAILED',
      module: 'Tally Import',
      target: `${file_name} (${worksheet.name})`,
      status: status === 'completed' ? 'success' : status === 'partially_completed' ? 'warning' : 'failure',
      ip_address: '103.21.124.88',
      details: `${successCount}/${total} records imported into "${connection.company_name}".`,
    })

    return job
  },
}
