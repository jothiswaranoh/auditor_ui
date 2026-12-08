export type TallyFieldKey =
  | 'voucher_date'
  | 'voucher_type'
  | 'party_name'
  | 'ledger_name'
  | 'invoice_no'
  | 'amount'
  | 'tax_amount'
  | 'gstin'
  | 'narration'
  | 'reference'

export interface TallyFieldDefinition {
  key: TallyFieldKey
  label: string
  required: boolean
  description: string
}

export interface TallyFieldMapping {
  excel_column: string
  tally_field: TallyFieldKey | ''
}

export type TallyImportStatus =
  | 'ready_to_import'
  | 'validating'
  | 'importing'
  | 'completed'
  | 'partially_completed'
  | 'failed'

export interface TallyConnectionSettings {
  host: string
  port: number
  company_name: string
  use_ssl: boolean
  last_tested_at: string | null
  connection_status: 'connected' | 'disconnected' | 'untested'
}

export interface TallyImportErrorDetail {
  row_number: number
  voucher_ref: string
  field: string
  error_message: string
}

export interface TallyImportJob {
  id: string
  file_name: string
  sheet_name: string
  company_name: string
  status: TallyImportStatus
  total_records: number
  successful_records: number
  failed_records: number
  import_date: string
  duration_seconds: number
  triggered_by: string
  mappings: TallyFieldMapping[]
  errors: TallyImportErrorDetail[]
}
