import * as XLSX from 'xlsx'
import { createId, delay } from '@/lib/utils'
import type {
  ExcelRow,
  ExcelValidationError,
  ExcelValidationResult,
  ExcelWorkbook,
  ExcelWorksheet,
} from '@/types/excel'
import { appendAuditLog, mockDb } from './mockDb'

const SAMPLE_VENDORS = [
  ['Bharat Forge Industries', 'Raw Material Purchases', '27AAACB1234F1Z2', 'Forged shaft batch'],
  ['Delhivery Logistics Ltd', 'Freight & Forwarding', '07AAACD9012M1Z8', 'Express parcel manifest'],
  ['Tata Power Distribution', 'Electricity & Utilities', '27AAACT0981L1Z4', 'Monthly plant power'],
  ['Freshworks India Pvt Ltd', 'Software Subscriptions', '33AAACF5510P1Z1', 'Support desk license'],
  ['Kirloskar Pneumatic Co', 'Plant Maintenance', '27AAACK7712H1Z6', 'Compressor spares'],
]

export const excelService = {
  async getWorkbook(): Promise<ExcelWorkbook> {
    await delay(200)
    return structuredClone(mockDb.workbook)
  },

  async saveWorkbook(workbook: ExcelWorkbook, actorName = 'Arjun Mehta'): Promise<ExcelWorkbook> {
    await delay(250)
    mockDb.workbook = structuredClone(workbook)
    appendAuditLog({
      actor_name: actorName,
      actor_email: 'arjun.mehta@audior.in',
      actor_role: 'Super Admin',
      action: 'EXCEL_WORKBOOK_SAVED',
      module: 'Excel Management',
      target: workbook.file_name,
      status: 'success',
      ip_address: '103.21.124.88',
      details: `Saved workbook with ${workbook.worksheets.length} worksheet(s).`,
    })
    return structuredClone(mockDb.workbook)
  },

  async parseUploadedFile(file: File, uploadedBy = 'Arjun Mehta'): Promise<ExcelWorkbook> {
    const buffer = await file.arrayBuffer()
    const wb = XLSX.read(buffer, { type: 'array' })
    if (!wb.SheetNames.length) {
      throw new Error('The uploaded workbook contains no worksheets.')
    }

    const worksheets: ExcelWorksheet[] = wb.SheetNames.map((sheetName) => {
      const sheet = wb.Sheets[sheetName]
      const rawMatrix = XLSX.utils.sheet_to_json<(string | number | boolean | null)[]>(sheet, {
        header: 1,
        defval: '',
      })

      const headerRow = rawMatrix[0] ?? []
      const columns = headerRow.length
        ? headerRow.map((cell, i) => (String(cell).trim() ? String(cell).trim() : `Column_${i + 1}`))
        : ['Txn Date', 'Type', 'Vendor Name', 'Expense Head', 'Taxable Amt']

      const dataRows = rawMatrix.slice(1).filter((r) => r.some((c) => String(c ?? '').trim() !== ''))
      const rows: ExcelRow[] = dataRows.map((arr) => {
        const cells: Record<string, string | number | boolean | null> = {}
        columns.forEach((col, idx) => {
          cells[col] = arr[idx] ?? ''
        })
        return { id: createId('row'), cells }
      })

      return {
        id: createId('sh'),
        name: sheetName,
        columns,
        rows,
      }
    })

    const workbook: ExcelWorkbook = {
      id: createId('wb'),
      file_name: file.name,
      uploaded_at: new Date().toISOString(),
      uploaded_by: uploadedBy,
      size_bytes: file.size,
      worksheets,
      active_sheet_id: worksheets[0].id,
    }

    mockDb.workbook = structuredClone(workbook)
    appendAuditLog({
      actor_name: uploadedBy,
      actor_email: 'arjun.mehta@audior.in',
      actor_role: 'Super Admin',
      action: 'EXCEL_FILE_UPLOADED',
      module: 'Excel Management',
      target: file.name,
      status: 'success',
      ip_address: '103.21.124.88',
      details: `Parsed ${worksheets.length} worksheet(s) from ${file.name}.`,
    })
    return structuredClone(workbook)
  },

  validateWorksheet(sheet: ExcelWorksheet): ExcelValidationResult {
    const errors: ExcelValidationError[] = []

    sheet.rows.forEach((row, index) => {
      const rowNum = index + 1
      const nonEmptyValues = sheet.columns.filter(
        (col) => String(row.cells[col] ?? '').trim() !== '',
      )
      if (nonEmptyValues.length === 0) {
        errors.push({
          row_index: rowNum,
          row_id: row.id,
          column: sheet.columns[0] ?? 'Row',
          message: 'Row is completely empty.',
        })
        return
      }

      sheet.columns.forEach((col) => {
        const lower = col.toLowerCase()
        const rawVal = row.cells[col]
        const strVal = String(rawVal ?? '').trim()

        if ((lower.includes('vendor') || lower.includes('party') || lower.includes('ledger') || lower.includes('head')) && !strVal) {
          errors.push({
            row_index: rowNum,
            row_id: row.id,
            column: col,
            message: `${col} cannot be empty.`,
          })
        }

        if ((lower.includes('amt') || lower.includes('amount')) && strVal !== '') {
          const num = Number(strVal)
          if (Number.isNaN(num) || num < 0) {
            errors.push({
              row_index: rowNum,
              row_id: row.id,
              column: col,
              message: `${col} must be a valid non-negative number.`,
            })
          }
        }

        if (lower.includes('gstin') && strVal !== '' && strVal.length !== 15) {
          errors.push({
            row_index: rowNum,
            row_id: row.id,
            column: col,
            message: 'GSTIN should be 15 characters.',
          })
        }
      })
    })

    const invalidRowIds = new Set(errors.map((e) => e.row_id))
    return {
      is_valid: errors.length === 0 && sheet.rows.length > 0,
      total_rows: sheet.rows.length,
      valid_rows: sheet.rows.length - invalidRowIds.size,
      error_count: errors.length,
      errors,
    }
  },

  generateSampleRows(columns: string[], count = 10): ExcelRow[] {
    return Array.from({ length: count }, (_, i) => {
      const sample = SAMPLE_VENDORS[i % SAMPLE_VENDORS.length]
      const amount = (i + 1) * 12500 + 2400
      const gst = Math.round(amount * 0.18)
      const day = String(Math.max(1, 5 - (i % 5))).padStart(2, '0')
      const cells: Record<string, string | number | boolean | null> = {}

      columns.forEach((col) => {
        const lower = col.toLowerCase()
        if (lower.includes('date')) cells[col] = `2026-12-${day}`
        else if (lower.includes('type')) cells[col] = 'Purchase'
        else if (lower.includes('vendor') || lower.includes('party')) cells[col] = sample[0]
        else if (lower.includes('head') || lower.includes('ledger')) cells[col] = sample[1]
        else if (lower.includes('bill') || lower.includes('inv')) cells[col] = `INV-2026-${1900 + i}`
        else if (lower.includes('gstin')) cells[col] = sample[2]
        else if (lower.includes('gst') || lower.includes('tax')) cells[col] = gst
        else if (lower.includes('amt') || lower.includes('amount')) cells[col] = amount
        else if (lower.includes('remark') || lower.includes('narration')) cells[col] = sample[3]
        else cells[col] = `Sample ${i + 1}`
      })

      return { id: createId('row'), cells }
    })
  },

  downloadWorkbook(workbook: ExcelWorkbook): void {
    const outWb = XLSX.utils.book_new()
    workbook.worksheets.forEach((ws) => {
      const aoa: (string | number | boolean | null)[][] = [
        ws.columns,
        ...ws.rows.map((r) => ws.columns.map((c) => r.cells[c] ?? '')),
      ]
      const sheet = XLSX.utils.aoa_to_sheet(aoa)
      XLSX.utils.book_append_sheet(outWb, sheet, ws.name.slice(0, 31))
    })
    XLSX.writeFile(outWb, workbook.file_name || 'audior_export.xlsx')
  },
}
