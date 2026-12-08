import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Clock, Save } from 'lucide-react'
import { toast } from 'react-toastify'
import { PageHeader } from '@/components/shared/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { adminService } from '@/services/adminService'
import type { SystemSettings } from '@/types/admin'

export function SystemSettingsPage() {
  const queryClient = useQueryClient()
  const { data, isLoading } = useQuery({
    queryKey: ['system-settings'],
    queryFn: () => adminService.getSystemSettings(),
  })

  const [form, setForm] = useState<SystemSettings | null>(null)

  useEffect(() => {
    if (data && !form) setForm(data)
  }, [data, form])

  const saveMutation = useMutation({
    mutationFn: (next: SystemSettings) => adminService.updateSystemSettings(next),
    onSuccess: (saved) => {
      setForm(saved)
      queryClient.setQueryData(['system-settings'], saved)
      toast.success('System settings saved.')
    },
    onError: () => toast.error('Failed to save system settings.'),
  })

  if (isLoading || !form) {
    return <div className="h-64 animate-pulse rounded-lg bg-slate-100" />
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Settings"
        description="Configure backend-enforced daily logout cutoff, worker concurrency, and Tally defaults."
        actions={
          <Button onClick={() => saveMutation.mutate(form)} disabled={saveMutation.isPending}>
            <Save className="h-4 w-4" />
            {saveMutation.isPending ? 'Saving...' : 'Save System Settings'}
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-primary" />
              <CardTitle>Automatic Session Cutoff Policy</CardTitle>
            </div>
            <CardDescription>
              Enforced server-side against PostgreSQL user sessions. Users must re-authenticate after cutoff.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between rounded-md border border-border px-3 py-2.5">
              <div>
                <p className="text-sm font-medium text-foreground">Enforce Daily Auto-Logout</p>
                <p className="text-xs text-secondary">
                  Automatically expire all active sessions at the configured cutoff time
                </p>
              </div>
              <Switch
                checked={form.enforce_daily_logout}
                onCheckedChange={(v) => setForm({ ...form, enforce_daily_logout: v })}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="logout-time">Automatic Logout Time (24h)</Label>
                <Input
                  id="logout-time"
                  type="time"
                  value={form.auto_logout_time}
                  onChange={(e) => setForm({ ...form, auto_logout_time: e.target.value })}
                />
                <p className="text-[11px] text-secondary">Default: 19:00 (7:00 PM)</p>
              </div>

              <div className="space-y-1.5">
                <Label>Timezone</Label>
                <Select
                  value={form.timezone}
                  onValueChange={(v) => setForm({ ...form, timezone: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Asia/Kolkata">Asia/Kolkata (IST)</SelectItem>
                    <SelectItem value="UTC">UTC</SelectItem>
                    <SelectItem value="Asia/Dubai">Asia/Dubai (GST)</SelectItem>
                    <SelectItem value="Europe/London">Europe/London (GMT/BST)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="idle-timeout">Idle Session Timeout (minutes)</Label>
              <Input
                id="idle-timeout"
                type="number"
                min={5}
                max={480}
                value={form.idle_timeout_minutes}
                onChange={(e) =>
                  setForm({ ...form, idle_timeout_minutes: Number(e.target.value) || 45 })
                }
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Automation & Integration Defaults</CardTitle>
            <CardDescription>
              Playwright worker concurrency, audit log retention, and default Tally XML gateway
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="max-agents">Max Concurrent Browser Agents</Label>
                <Input
                  id="max-agents"
                  type="number"
                  min={1}
                  max={20}
                  value={form.max_concurrent_agents}
                  onChange={(e) =>
                    setForm({ ...form, max_concurrent_agents: Number(e.target.value) || 3 })
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="retention">Audit Log Retention (days)</Label>
                <Input
                  id="retention"
                  type="number"
                  min={30}
                  max={3650}
                  value={form.retention_days}
                  onChange={(e) =>
                    setForm({ ...form, retention_days: Number(e.target.value) || 180 })
                  }
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="def-tally-host">Default Tally Host</Label>
                <Input
                  id="def-tally-host"
                  value={form.default_tally_host}
                  onChange={(e) => setForm({ ...form, default_tally_host: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="def-tally-port">Default Tally Port</Label>
                <Input
                  id="def-tally-port"
                  type="number"
                  value={form.default_tally_port}
                  onChange={(e) =>
                    setForm({ ...form, default_tally_port: Number(e.target.value) || 9000 })
                  }
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
