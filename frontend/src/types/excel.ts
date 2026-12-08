export type ExcelCellValue = string | number | boolean | null

export interface ExcelRow {
  id: string
  cells: Record<string, ExcelCellValue>
}

export interface ExcelWorksheet {
  id: string
  name: string
  columns: string[]
  rows: ExcelRow[]
}

export interface ExcelWorkbook {
  id: string
  file_name: string
  uploaded_at: string
  uploaded_by: string
  size_bytes: number
  worksheets: ExcelWorksheet[]
  active_sheet_id: string
}

export interface ExcelValidationError {
  row_index: number
  row_id: string
  column: string
  message: string
}

export interface ExcelValidationResult {
  is_valid: boolean
  total_rows: number
  valid_rows: number
  error_count: number
  errors: ExcelValidationError[]
}
