import type { ReactNode } from 'react'
import {
  createRootRoute,
  createRoute,
  createRouter,
  Navigate,
  Outlet,
} from '@tanstack/react-router'
import { ShieldAlert } from 'lucide-react'
import { AppShell } from '@/components/layout/AppShell'
import { Button } from '@/components/ui/button'
import { AccessManagementPage } from '@/features/admin/AccessManagementPage'
import { AuditLogsPage } from '@/features/admin/AuditLogsPage'
import { SystemSettingsPage } from '@/features/admin/SystemSettingsPage'
import { UserManagementPage } from '@/features/admin/UserManagementPage'
import { AgentHistoryPage } from '@/features/agent-history/AgentHistoryPage'
import { LoginPage } from '@/features/auth/LoginPage'
import { RegisterPage } from '@/features/auth/RegisterPage'
import { SessionExpiredOverlay } from '@/features/auth/SessionExpiredOverlay'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { EmailsPage } from '@/features/email-monitoring/EmailsPage'
import { ExcelTallyPage } from '@/features/excel-management/ExcelTallyPage'
import { SessionManagementPage } from '@/features/sessions/SessionManagementPage'
import { SettingsPage } from '@/features/settings/SettingsPage'
import { ImportHistoryPage } from '@/features/tally/ImportHistoryPage'
import { AccountsPage } from '@/features/website-accounts/AccountsPage'
import { useAuth } from '@/hooks/useAuth'

function ProtectedLayout({ children, adminOnly = false }: { children: ReactNode; adminOnly?: boolean }) {
  const { isAuthenticated, isSessionExpired, isAdmin } = useAuth()

  if (isSessionExpired) {
    return <SessionExpiredOverlay />
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" />
  }

  if (adminOnly && !isAdmin) {
    return (
      <AppShell>
        <div className="flex flex-col items-center justify-center rounded-lg border border-border bg-white px-6 py-16 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-error">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h2 className="text-base font-semibold text-foreground">Administrator Access Required</h2>
          <p className="mt-1 max-w-md text-xs text-secondary">
            Your current role (Standard User) does not have permission to view Administration pages.
            Switch to Admin or Super Admin from the user menu to inspect admin controls.
          </p>
          <Button className="mt-4" variant="outline" onClick={() => window.history.back()}>
            Go Back
          </Button>
        </div>
      </AppShell>
    )
  }

  return <AppShell>{children}</AppShell>
}

function PublicOnlyLayout({ children }: { children: ReactNode }) {
  const { isAuthenticated } = useAuth()
  if (isAuthenticated) {
    return <Navigate to="/" />
  }
  return <>{children}</>
}

const rootRoute = createRootRoute({
  component: () => <Outlet />,
})

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  component: () => (
    <PublicOnlyLayout>
      <LoginPage />
    </PublicOnlyLayout>
  ),
})

const registerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/register',
  component: () => (
    <PublicOnlyLayout>
      <RegisterPage />
    </PublicOnlyLayout>
  ),
})

const dashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: () => (
    <ProtectedLayout>
      <DashboardPage />
    </ProtectedLayout>
  ),
})

const accountsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/accounts',
  component: () => (
    <ProtectedLayout>
      <AccountsPage />
    </ProtectedLayout>
  ),
})

const emailsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/emails',
  component: () => (
    <ProtectedLayout>
      <EmailsPage />
    </ProtectedLayout>
  ),
})

const excelTallyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/excel-tally',
  component: () => (
    <ProtectedLayout>
      <ExcelTallyPage />
    </ProtectedLayout>
  ),
})

const agentHistoryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/agent-history',
  component: () => (
    <ProtectedLayout>
      <AgentHistoryPage />
    </ProtectedLayout>
  ),
})

const importHistoryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/import-history',
  component: () => (
    <ProtectedLayout>
      <ImportHistoryPage />
    </ProtectedLayout>
  ),
})

const settingsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/settings',
  component: () => (
    <ProtectedLayout>
      <SettingsPage />
    </ProtectedLayout>
  ),
})

const adminUsersRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin/users',
  component: () => (
    <ProtectedLayout adminOnly>
      <UserManagementPage />
    </ProtectedLayout>
  ),
})

const adminAccessRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin/access',
  component: () => (
    <ProtectedLayout adminOnly>
      <AccessManagementPage />
    </ProtectedLayout>
  ),
})

const adminSessionsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin/sessions',
  component: () => (
    <ProtectedLayout adminOnly>
      <SessionManagementPage />
    </ProtectedLayout>
  ),
})

const adminSystemSettingsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin/system-settings',
  component: () => (
    <ProtectedLayout adminOnly>
      <SystemSettingsPage />
    </ProtectedLayout>
  ),
})

const adminAuditLogsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/admin/audit-logs',
  component: () => (
    <ProtectedLayout adminOnly>
      <AuditLogsPage />
    </ProtectedLayout>
  ),
})

const routeTree = rootRoute.addChildren([
  loginRoute,
  registerRoute,
  dashboardRoute,
  accountsRoute,
  emailsRoute,
  excelTallyRoute,
  agentHistoryRoute,
  importHistoryRoute,
  settingsRoute,
  adminUsersRoute,
  adminAccessRoute,
  adminSessionsRoute,
  adminSystemSettingsRoute,
  adminAuditLogsRoute,
])

export const router = createRouter({ routeTree })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
