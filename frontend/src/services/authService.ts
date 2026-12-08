import { createId, delay } from '@/lib/utils'
import type { AuthSession, LoginPayload, RegisterPayload, RoleName } from '@/types/auth'
import { appendAuditLog, mockDb } from './mockDb'

const STORAGE_KEY = 'audior_auth_session'

export const authService = {
  getStoredSession(): AuthSession | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return null
      return JSON.parse(raw) as AuthSession
    } catch {
      return null
    }
  },

  saveSession(session: AuthSession | null): void {
    if (!session) {
      localStorage.removeItem(STORAGE_KEY)
    } else {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
    }
  },

  async login(payload: LoginPayload): Promise<AuthSession> {
    await delay(350)
    const identifier = payload.identifier.trim().toLowerCase()
    const matched =
      mockDb.users.find(
        (u) => u.email.toLowerCase() === identifier || u.username.toLowerCase() === identifier,
      ) ?? mockDb.users[0]

    if (matched.status === 'inactive') {
      throw new Error('Your account is deactivated. Please contact an administrator.')
    }
    if (payload.password.length < 4) {
      throw new Error('Invalid credentials. Password must be at least 4 characters.')
    }

    const session: AuthSession = {
      user: { ...matched, last_login: new Date().toISOString() },
      access_token: `mock_jwt_${createId('tok')}`,
      expires_at: new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString(),
      session_expired: false,
    }
    this.saveSession(session)

    appendAuditLog({
      actor_name: matched.full_name,
      actor_email: matched.email,
      actor_role: matched.role,
      action: 'USER_LOGIN',
      module: 'Auth',
      target: matched.username,
      status: 'success',
      ip_address: '103.21.124.88',
      details: `Signed in${payload.remember_me ? ' (remember me enabled)' : ''}.`,
    })
    return session
  },

  async register(payload: RegisterPayload): Promise<AuthSession> {
    await delay(400)
    const exists = mockDb.users.some(
      (u) =>
        u.email.toLowerCase() === payload.email.toLowerCase() ||
        u.username.toLowerCase() === payload.username.toLowerCase(),
    )
    if (exists) {
      throw new Error('An account with this email or username already exists.')
    }

    const now = new Date().toISOString()
    const newUser = {
      id: createId('usr'),
      full_name: payload.full_name.trim(),
      email: payload.email.trim(),
      username: payload.username.trim(),
      role: 'Standard User' as RoleName,
      status: 'active' as const,
      department: 'Finance Operations',
      last_login: now,
      created_at: now,
      updated_at: now,
    }
    mockDb.users.unshift(newUser)

    const session: AuthSession = {
      user: newUser,
      access_token: `mock_jwt_${createId('tok')}`,
      expires_at: new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString(),
      session_expired: false,
    }
    this.saveSession(session)

    appendAuditLog({
      actor_name: newUser.full_name,
      actor_email: newUser.email,
      actor_role: newUser.role,
      action: 'USER_REGISTERED',
      module: 'Auth',
      target: newUser.username,
      status: 'success',
      ip_address: '103.21.124.88',
      details: 'Self-registered new Standard User account.',
    })
    return session
  },

  async forgotPassword(email: string): Promise<{ message: string }> {
    await delay(300)
    return {
      message: `If an account exists for ${email}, a password reset link has been queued.`,
    }
  },

  async logout(): Promise<void> {
    await delay(150)
    const current = this.getStoredSession()
    if (current) {
      appendAuditLog({
        actor_name: current.user.full_name,
        actor_email: current.user.email,
        actor_role: current.user.role,
        action: 'USER_LOGOUT',
        module: 'Auth',
        target: current.user.username,
        status: 'success',
        ip_address: '103.21.124.88',
        details: 'User logged out cleanly.',
      })
    }
    this.saveSession(null)
  },
}
