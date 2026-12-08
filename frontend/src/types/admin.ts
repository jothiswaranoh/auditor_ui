import type { RoleName } from './auth'

export type PermissionModule =
  | 'Website Accounts'
  | 'Email Monitoring'
  | 'Excel Management'
  | 'Tally Import'
  | 'User Management'
  | 'Access Management'

export type PermissionAction = 'view' | 'create' | 'edit' | 'delete' | 'execute'

export interface RolePermissionMatrix {
  role: RoleName
  description: string
  permissions: Record<PermissionModule, Record<PermissionAction, boolean>>
}

export type SessionStatus = 'active' | 'expired' | 'terminated'

export interface UserSessionRecord {
  id: string
  user_id: string
  user_name: string
  user_email: string
  role: RoleName
  ip_address: string
  device: string
  browser: string
  login_at: string
  last_activity_at: string
  status: SessionStatus
}

export interface SystemSettings {
  auto_logout_time: string
  timezone: string
  enforce_daily_logout: boolean
  idle_timeout_minutes: number
  max_concurrent_agents: number
  retention_days: number
  default_tally_host: string
  default_tally_port: number
}

export interface AuditLogEntry {
  id: string
  timestamp: string
  actor_name: string
  actor_email: string
  actor_role: RoleName
  action: string
  module: string
  target: string
  status: 'success' | 'failure' | 'warning'
  ip_address: string
  details: string
}

export interface AuditLogQueryParams {
  page: number
  page_size: number
  search?: string
  module?: string
  status?: 'all' | 'success' | 'failure' | 'warning'
}
