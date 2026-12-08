export type AgentStepKey =
  | 'pending'
  | 'running'
  | 'login_successful'
  | 'fetching_emails'
  | 'completed'
  | 'failed'

export type AgentRunStatus = 'pending' | 'running' | 'completed' | 'failed'

export interface AgentLogEntry {
  id: string
  timestamp: string
  level: 'info' | 'success' | 'warn' | 'error'
  message: string
}

export interface AgentRun {
  id: string
  account_id: string
  account_name: string
  website_url: string
  status: AgentRunStatus
  current_step: AgentStepKey
  progress: number
  emails_fetched: number
  duration_seconds: number | null
  started_at: string
  completed_at: string | null
  error_message: string | null
  triggered_by: string
  logs: AgentLogEntry[]
}
