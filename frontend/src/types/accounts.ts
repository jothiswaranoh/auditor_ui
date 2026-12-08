export type AccountStatus = 'active' | 'inactive' | 'error'

export interface WebsiteAccount {
  id: string
  website_name: string
  login_url: string
  username: string
  masked_password: string
  description: string
  status: AccountStatus
  last_run_at: string | null
  last_email_sync_at: string | null
  emails_count: number
  created_at: string
  updated_at: string
  created_by: string
}

export interface WebsiteAccountInput {
  website_name: string
  login_url: string
  username: string
  password?: string
  description?: string
  status?: AccountStatus
}
