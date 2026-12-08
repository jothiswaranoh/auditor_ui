import { useState, type ReactNode } from 'react'
import { Link, useNavigate, useRouterState } from '@tanstack/react-router'
import {
  // Activity,
  Bot,
  ChevronDown,
  Clock,
  // FileSpreadsheet,
  Globe,
  // History,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MonitorSmartphone,
  ScrollText,
  Settings,
  Shield,
  Sliders,
  Users,
  X,
} from 'lucide-react'
import { toast } from 'react-toastify'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAuth } from '@/hooks/useAuth'
import { cn } from '@/lib/utils'
import type { RoleName } from '@/types/auth'

interface NavItem {
  label: string
  to: string
  icon: typeof LayoutDashboard
}

const CORE_NAV: NavItem[] = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard },
  { label: 'Website Accounts', to: '/accounts', icon: Globe },
  { label: 'Email Monitoring', to: '/emails', icon: Mail },
  // { label: 'Excel & Tally', to: '/excel-tally', icon: FileSpreadsheet },
  // { label: 'Agent History', to: '/agent-history', icon: Activity },
  // { label: 'Import History', to: '/import-history', icon: History },
  // { label: 'Settings', to: '/settings', icon: Settings },
]

const ADMIN_NAV: NavItem[] = [
  { label: 'User Management', to: '/admin/users', icon: Users },
  { label: 'Access Management', to: '/admin/access', icon: Shield },
  { label: 'Session Management', to: '/admin/sessions', icon: MonitorSmartphone },
  { label: 'System Settings', to: '/admin/system-settings', icon: Sliders },
  { label: 'Audit Logs', to: '/admin/audit-logs', icon: ScrollText },
]

export function AppShell({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { user, isAdmin, logout, switchDemoRole, triggerSessionExpired } = useAuth()
  const navigate = useNavigate()
  const pathname = useRouterState({ select: (s) => s.location.pathname })

  const handleLogout = async () => {
    await logout()
    toast.info('You have been logged out.')
    navigate({ to: '/login' })
  }

  const handleRoleSwitch = (role: RoleName) => {
    switchDemoRole(role)
    toast.success(`Switched demo role to ${role}`)
    if (role === 'Standard User' && pathname.startsWith('/admin')) {
      navigate({ to: '/' })
    }
  }

  const renderNavLinks = (items: NavItem[]) =>
    items.map((item) => {
      const Icon = item.icon
      const isActive =
        item.to === '/' ? pathname === '/' : pathname === item.to || pathname.startsWith(`${item.to}/`)

      return (
        <Link
          key={item.to}
          to={item.to}
          onClick={() => setMobileOpen(false)}
          className={cn(
            'flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors',
            isActive
              ? 'bg-blue-50 text-primary'
              : 'text-slate-600 hover:bg-slate-100 hover:text-foreground',
          )}
        >
          <Icon className={cn('h-4 w-4 shrink-0', isActive ? 'text-primary' : 'text-slate-400')} />
          <span>{item.label}</span>
        </Link>
      )
    })

  const sidebarContent = (
    <div className="flex h-full flex-col bg-surface border-r border-border">
      <div className="flex h-16 items-center gap-2.5 border-b border-border px-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white shadow-sm">
          <Bot className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-foreground">Audior Automation</p>
          <p className="truncate text-[11px] text-secondary">Email & Tally Platform</p>
        </div>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        <div>
          <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Workspace
          </p>
          <div className="space-y-0.5">{renderNavLinks(CORE_NAV)}</div>
        </div>

        {isAdmin && (
          <div>
            <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Administration
            </p>
            <div className="space-y-0.5">{renderNavLinks(ADMIN_NAV)}</div>
          </div>
        )}
      </nav>

      <div className="border-t border-border p-3">
        <div className="rounded-md bg-slate-50 px-3 py-2.5 text-xs text-secondary">
          <div className="flex items-center gap-1.5 font-medium text-slate-700">
            <Clock className="h-3.5 w-3.5 text-primary" />
            <span>Auto-Logout Policy</span>
          </div>
          <p className="mt-0.5 text-[11px]">Daily cutoff at 7:00 PM IST (Asia/Kolkata)</p>
        </div>
      </div>
    </div>
  )

  const initials =
    user?.full_name
      .split(' ')
      .map((p) => p[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() ?? 'AA'

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {sidebarContent}
      </aside>

      {/* Mobile/Tablet Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 w-64 max-w-[80vw]">
            {sidebarContent}
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 rounded-md p-1 text-slate-500 hover:bg-slate-100"
              aria-label="Close navigation"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </Button>
            <div className="hidden sm:flex items-center gap-2 text-xs text-secondary">
              <span className="inline-flex h-2 w-2 rounded-full bg-success" />
              <span>Environment: Enterprise Mock Workspace</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-2.5 rounded-md border border-border bg-white px-2.5 py-1.5 text-left transition-colors hover:bg-slate-50"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                    {initials}
                  </span>
                  <div className="hidden sm:block leading-tight">
                    <p className="text-xs font-semibold text-foreground">{user?.full_name}</p>
                    <p className="text-[11px] text-secondary">{user?.role}</p>
                  </div>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <p className="text-xs font-semibold text-foreground">{user?.full_name}</p>
                  <p className="text-[11px] font-normal text-secondary">{user?.email}</p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuLabel className="text-[11px] uppercase tracking-wider text-slate-400">
                  Demo Role Switcher
                </DropdownMenuLabel>
                {(['Super Admin', 'Admin', 'Standard User'] as RoleName[]).map((role) => (
                  <DropdownMenuItem key={role} onClick={() => handleRoleSwitch(role)}>
                    <Shield className="h-3.5 w-3.5 text-slate-400" />
                    <span className="flex-1">{role}</span>
                    {user?.role === role && (
                      <span className="text-[11px] font-semibold text-primary">Active</span>
                    )}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate({ to: '/settings' })}>
                  <Settings className="h-3.5 w-3.5 text-slate-400" />
                  <span>Account Settings</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    triggerSessionExpired()
                    toast.warning('Session expired state triggered (demo).')
                  }}
                >
                  <Clock className="h-3.5 w-3.5 text-warning" />
                  <span>Simulate Session Expired</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="text-error focus:text-error">
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>
    </div>
  )
}
