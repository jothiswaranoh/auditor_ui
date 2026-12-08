import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Shield } from 'lucide-react'
import { toast } from 'react-toastify'
import { PageHeader } from '@/components/shared/PageHeader'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { cn } from '@/lib/utils'
import { adminService } from '@/services/adminService'
import type { PermissionAction, PermissionModule } from '@/types/admin'
import type { RoleName } from '@/types/auth'

const MODULES: PermissionModule[] = [
  'Website Accounts',
  'Email Monitoring',
  'Excel Management',
  'Tally Import',
  'User Management',
  'Access Management',
]

const ACTIONS: { key: PermissionAction; label: string }[] = [
  { key: 'view', label: 'View' },
  { key: 'create', label: 'Create' },
  { key: 'edit', label: 'Edit' },
  { key: 'delete', label: 'Delete' },
  { key: 'execute', label: 'Execute / Export' },
]

export function AccessManagementPage() {
  const queryClient = useQueryClient()
  const [selectedRole, setSelectedRole] = useState<RoleName>('Admin')

  const { data: matrices = [], isLoading } = useQuery({
    queryKey: ['role-matrices'],
    queryFn: () => adminService.getRoleMatrices(),
  })

  const toggleMutation = useMutation({
    mutationFn: (params: {
      role: RoleName
      module: PermissionModule
      action: PermissionAction
      allowed: boolean
    }) =>
      adminService.updateRolePermission(
        params.role,
        params.module,
        params.action,
        params.allowed,
      ),
    onSuccess: (updated) => {
      queryClient.setQueryData(['role-matrices'], updated)
      toast.success('Permission matrix updated.')
    },
  })

  const currentMatrix = matrices.find((m) => m.role === selectedRole) ?? matrices[0]

  return (
    <div className="space-y-5">
      <PageHeader
        title="Access Management"
        description="Configure role-based access control (RBAC) permissions across platform modules."
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {matrices.map((rm) => (
          <button
            key={rm.role}
            type="button"
            onClick={() => setSelectedRole(rm.role)}
            className={cn(
              'rounded-lg border bg-white p-4 text-left shadow-card transition-colors',
              selectedRole === rm.role
                ? 'border-primary ring-2 ring-primary/15'
                : 'border-border hover:bg-slate-50',
            )}
          >
            <div className="flex items-center gap-2">
              <Shield
                className={cn(
                  'h-4 w-4',
                  selectedRole === rm.role ? 'text-primary' : 'text-slate-400',
                )}
              />
              <span className="text-sm font-semibold text-foreground">{rm.role}</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-secondary">{rm.description}</p>
          </button>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{selectedRole} — Permission Matrix</CardTitle>
          <CardDescription>
            Toggle module-level capabilities for {selectedRole}. Super Admin permissions are locked for platform safety.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading || !currentMatrix ? (
            <div className="h-56 animate-pulse rounded bg-slate-100" />
          ) : (
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-slate-50">
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-secondary">
                      Module
                    </th>
                    {ACTIONS.map((a) => (
                      <th
                        key={a.key}
                        className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wide text-secondary"
                      >
                        {a.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border bg-white">
                  {MODULES.map((mod) => (
                    <tr key={mod} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-medium text-foreground">{mod}</td>
                      {ACTIONS.map((act) => {
                        const checked = currentMatrix.permissions[mod]?.[act.key] ?? false
                        const locked = currentMatrix.role === 'Super Admin'
                        return (
                          <td key={act.key} className="px-4 py-3 text-center">
                            <div className="flex justify-center">
                              <Checkbox
                                checked={checked}
                                disabled={locked || toggleMutation.isPending}
                                onCheckedChange={(val) =>
                                  toggleMutation.mutate({
                                    role: currentMatrix.role,
                                    module: mod,
                                    action: act.key,
                                    allowed: Boolean(val),
                                  })
                                }
                                aria-label={`${currentMatrix.role} ${mod} ${act.label}`}
                              />
                            </div>
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
