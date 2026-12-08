export type EmailStatus = 'unread' | 'read' | 'processed' | 'failed'

export interface EmailAttachment {
  id: string
  filename: string
  size_kb: number
  mime_type: string
}

export interface EmailRecord {
  id: string
  account_id: string
  account_name: string
  sender_name: string
  sender_email: string
  subject: string
  body_preview: string
  body_full: string
  received_at: string
  status: EmailStatus
  has_attachments: boolean
  attachments: EmailAttachment[]
  synced_at: string
}

export interface EmailQueryParams {
  page: number
  page_size: number
  search?: string
  account_id?: string
  sender?: string
  date_from?: string
  date_to?: string
  status?: EmailStatus | 'all'
  sort_by?: 'account_name' | 'sender_name' | 'subject' | 'received_at' | 'status'
  sort_dir?: 'asc' | 'desc'
}
