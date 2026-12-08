import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { authService } from '@/services/authService'
import type { AuthSession, LoginPayload, RegisterPayload, RoleName, User } from '@/types/auth'

interface AuthContextValue {
  session: AuthSession | null
  user: User | null
  isAuthenticated: boolean
  isSessionExpired: boolean
  isAdmin: boolean
  login: (payload: LoginPayload) => Promise<AuthSession>
  register: (payload: RegisterPayload) => Promise<AuthSession>
  logout: () => Promise<void>
  switchDemoRole: (role: RoleName) => void
  triggerSessionExpired: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(() => authService.getStoredSession())

  const login = useCallback(async (payload: LoginPayload) => {
    const next = await authService.login(payload)
    setSession(next)
    return next
  }, [])

  const register = useCallback(async (payload: RegisterPayload) => {
    const next = await authService.register(payload)
    setSession(next)
    return next
  }, [])

  const logout = useCallback(async () => {
    await authService.logout()
    setSession(null)
  }, [])

  const switchDemoRole = useCallback((role: RoleName) => {
    setSession((prev) => {
      if (!prev) return prev
      const updated: AuthSession = {
        ...prev,
        user: { ...prev.user, role },
      }
      authService.saveSession(updated)
      return updated
    })
  }, [])

  const triggerSessionExpired = useCallback(() => {
    setSession((prev) => {
      if (!prev) return prev
      const expired: AuthSession = {
        ...prev,
        session_expired: true,
      }
      authService.saveSession(expired)
      return expired
    })
  }, [])

  const isSessionExpired = Boolean(session?.session_expired)
  const isAuthenticated = Boolean(session && !session.session_expired)
  const user = session?.user ?? null
  const isAdmin = Boolean(user && (user.role === 'Super Admin' || user.role === 'Admin'))

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        isAuthenticated,
        isSessionExpired,
        isAdmin,
        login,
        register,
        logout,
        switchDemoRole,
        triggerSessionExpired,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return ctx
}
