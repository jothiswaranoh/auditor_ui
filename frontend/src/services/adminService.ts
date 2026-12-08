import { createId, delay } from '@/lib/utils'
import type {
  AuditLogEntry,
  AuditLogQueryParams,
  PermissionAction,
  PermissionModule,
  RolePermissionMatrix,
  SystemSettings,
  UserSessionRecord,
} from '@/types/admin'
import type { RoleName, User, UserStatus } from '@/types/auth'
import type { PaginatedResponse } from '@/types/common'
import { appendAuditLog, mockDb } from './mockDb'

export interface UserFormInput {
  full_name: string
  email: string
  username: string
  role: RoleName
  department: string
  status: UserStatus
}

export const adminService = {
  async listUsers(search?: string): Promise<User[]> {
    await delay(200)
    const q = search?.trim().toLowerCase()
    if (!q) return [...mockDb.users]
    return mockDb.users.filter(
      (u) =>
        u.full_name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        u.department.toLowerCase().includes(q),
    )
  },

  async createUser(input: UserFormInput): Promise<User> {
    await delay(260)
    const exists = mockDb.users.some(
      (u) => u.email.toLowerCase() === input.email.toLowerCase() || u.username.toLowerCase() === input.username.toLowerCase(),
    )
    if (exists) throw new Error('A user with this email or username already exists.')

    const now = new Date().toISOString()
    const user: User = {
      id: createId('usr'),
      full_name: input.full_name.trim(),
      email: input.email.trim(),
      username: input.username.trim(),
      role: input.role,
      department: input.department.trim(),
      status: input.status,
      last_login: null,
      created_at: now,
      updated_at: now,
    }
    mockDb.users.unshift(user)
    appendAuditLog({
      actor_name: 'Arjun Mehta',
      actor_email: 'arjun.mehta@audior.in',
      actor_role: 'Super Admin',
      action: 'USER_CREATED',
      module: 'User Management',
      target: user.email,
      status: 'success',
      ip_address: '103.21.124.88',
      details: `Created ${user.role} user in ${user.department}.`,
    })
    return user
  },

  async updateUser(id: string, input: UserFormInput): Promise<User> {
    await delay(240)
    const idx = mockDb.users.findIndex((u) => u.id === id)
    if (idx === -1) throw new Error('User not found.')
    const updated: User = {
      ...mockDb.users[idx],
      ...input,
      updated_at: new Date().toISOString(),
    }
    mockDb.users[idx] = updated
    appendAuditLog({
      actor_name: 'Arjun Mehta',
      actor_email: 'arjun.mehta@audior.in',
      actor_role: 'Super Admin',
      action: 'USER_UPDATED',
      module: 'User Management',
      target: updated.email,
      status: 'success',
      ip_address: '103.21.124.88',
      details: `Updated role (${updated.role}) and status (${updated.status}).`,
    })
    return updated
  },

  async toggleUserStatus(id: string): Promise<User> {
    await delay(200)
    const idx = mockDb.users.findIndex((u) => u.id === id)
    if (idx === -1) throw new Error('User not found.')
    const nextStatus: UserStatus = mockDb.users[idx].status === 'active' ? 'inactive' : 'active'
    mockDb.users[idx] = {
      ...mockDb.users[idx],
      status: nextStatus,
      updated_at: new Date().toISOString(),
    }
    return mockDb.users[idx]
  },

  async deleteUser(id: string): Promise<void> {
    await delay(220)
    const target = mockDb.users.find((u) => u.id === id)
    mockDb.users = mockDb.users.filter((u) => u.id !== id)
    if (target) {
      appendAuditLog({
        actor_name: 'Arjun Mehta',
        actor_email: 'arjun.mehta@audior.in',
        actor_role: 'Super Admin',
        action: 'USER_DELETED',
        module: 'User Management',
        target: target.email,
        status: 'warning',
        ip_address: '103.21.124.88',
        details: `Deleted user account ${target.full_name}.`,
      })
    }
  },

  async getRoleMatrices(): Promise<RolePermissionMatrix[]> {
    await delay(180)
    return structuredClone(mockDb.roleMatrices)
  },

  async updateRolePermission(
    role: RoleName,
    module: PermissionModule,
    action: PermissionAction,
    allowed: boolean,
  ): Promise<RolePermissionMatrix[]> {
    await delay(150)
    mockDb.roleMatrices = mockDb.roleMatrices.map((rm) => {
      if (rm.role !== role) return rm
      return {
        ...rm,
        permissions: {
          ...rm.permissions,
          [module]: {
            ...rm.permissions[module],
            [action]: allowed,
          },
        },
      }
    })
    appendAuditLog({
      actor_name: 'Arjun Mehta',
      actor_email: 'arjun.mehta@audior.in',
      actor_role: 'Super Admin',
      action: 'RBAC_PERMISSION_UPDATED',
      module: 'Access Management',
      target: `${role} -> ${module} (${action})`,
      status: 'success',
      ip_address: '103.21.124.88',
      details: `Set "${action}" permission to ${allowed ? 'ALLOWED' : 'DENIED'}.`,
    })
    return structuredClone(mockDb.roleMatrices)
  },

  async listSessions(): Promise<UserSessionRecord[]> {
    await delay(200)
    return [...mockDb.sessions]
  },

  async terminateSession(sessionId: string): Promise<UserSessionRecord> {
    await delay(220)
    const idx = mockDb.sessions.findIndex((s) => s.id === sessionId)
    if (idx === -1) throw new Error('Session not found.')
    mockDb.sessions[idx] = {
      ...mockDb.sessions[idx],
      status: 'terminated',
      last_activity_at: new Date().toISOString(),
    }
    appendAuditLog({
      actor_name: 'Arjun Mehta',
      actor_email: 'arjun.mehta@audior.in',
      actor_role: 'Super Admin',
      action: 'SESSION_TERMINATED',
      module: 'Session Management',
      target: `${mockDb.sessions[idx].user_name} (${sessionId})`,
      status: 'warning',
      ip_address: '103.21.124.88',
      details: 'Administrator manually terminated active user session.',
    })
    return mockDb.sessions[idx]
  },

  async getSystemSettings(): Promise<SystemSettings> {
    await delay(160)
    return { ...mockDb.systemSettings }
  },

  async updateSystemSettings(settings: SystemSettings): Promise<SystemSettings> {
    await delay(240)
    mockDb.systemSettings = { ...settings }
    appendAuditLog({
      actor_name: 'Arjun Mehta',
      actor_email: 'arjun.mehta@audior.in',
      actor_role: 'Super Admin',
      action: 'SYSTEM_SETTINGS_UPDATED',
      module: 'System Settings',
      target: `Auto-logout ${settings.auto_logout_time} (${settings.timezone})`,
      status: 'success',
      ip_address: '103.21.124.88',
      details: 'Updated global session cutoff and automation worker policy.',
    })
    return { ...mockDb.systemSettings }
  },

  async listAuditLogs(params: AuditLogQueryParams): Promise<PaginatedResponse<AuditLogEntry>> {
    await delay(200)
    let filtered = [...mockDb.auditLogs]
    if (params.search?.trim()) {
      const q = params.search.trim().toLowerCase()
      filtered = filtered.filter(
        (l) =>
          l.actor_name.toLowerCase().includes(q) ||
          l.action.toLowerCase().includes(q) ||
          l.target.toLowerCase().includes(q) ||
          l.details.toLowerCase().includes(q),
      )
    }
    if (params.module && params.module !== 'all') {
      filtered = filtered.filter((l) => l.module === params.module)
    }
    if (params.status && params.status !== 'all') {
      filtered = filtered.filter((l) => l.status === params.status)
    }

    const total = filtered.length
    const pageSize = params.page_size || 10
    const totalPages = Math.max(1, Math.ceil(total / pageSize))
    const page = Math.min(Math.max(1, params.page), totalPages)
    const start = (page - 1) * pageSize
    return {
      items: filtered.slice(start, start + pageSize),
      total,
      page,
      page_size: pageSize,
      total_pages: totalPages,
    }
  },
}
