import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { toast } from 'react-toastify'
import { z } from 'zod'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { useAuth } from '@/hooks/useAuth'
import { formatDateTime } from '@/lib/utils'

const passwordSchema = z
  .object({
    current_password: z.string().min(4, 'Current password is required'),
    new_password: z.string().min(8, 'New password must be at least 8 characters'),
    confirm_password: z.string().min(8, 'Confirm your new password'),
  })
  .refine((d) => d.new_password === d.confirm_password, {
    message: 'Passwords do not match',
    path: ['confirm_password'],
  })

type PasswordForm = z.infer<typeof passwordSchema>

export function SettingsPage() {
  const { user } = useAuth()
  const [notifyRunFailed, setNotifyRunFailed] = useState(true)
  const [notifyTallySummary, setNotifyTallySummary] = useState(true)
  const [notifyLogoutWarning, setNotifyLogoutWarning] = useState(true)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PasswordForm>({
    resolver: zodResolver(passwordSchema),
  })

  const onChangePassword = async () => {
    await new Promise((r) => setTimeout(r, 250))
    toast.success('Password updated (mock).')
    reset()
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Manage your profile, security credentials, and notification preferences."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Profile Details</CardTitle>
                <CardDescription>Your workspace identity and role assignment</CardDescription>
              </div>
              {user && <StatusBadge status={user.status} />}
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="grid grid-cols-3 gap-2 border-b border-border pb-2">
              <span className="text-xs font-medium text-secondary">Full Name</span>
              <span className="col-span-2 font-medium text-foreground">{user?.full_name}</span>
            </div>
            <div className="grid grid-cols-3 gap-2 border-b border-border pb-2">
              <span className="text-xs font-medium text-secondary">Email</span>
              <span className="col-span-2 text-foreground">{user?.email}</span>
            </div>
            <div className="grid grid-cols-3 gap-2 border-b border-border pb-2">
              <span className="text-xs font-medium text-secondary">Username</span>
              <span className="col-span-2 text-foreground">{user?.username}</span>
            </div>
            <div className="grid grid-cols-3 gap-2 border-b border-border pb-2">
              <span className="text-xs font-medium text-secondary">Role</span>
              <span className="col-span-2 font-medium text-primary">{user?.role}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <span className="text-xs font-medium text-secondary">Last Login</span>
              <span className="col-span-2 text-xs text-secondary">
                {formatDateTime(user?.last_login)}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Change Password</CardTitle>
            <CardDescription>Update your account password regularly for security</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onChangePassword)} className="space-y-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="current_password">Current Password</Label>
                <Input id="current_password" type="password" {...register('current_password')} />
                {errors.current_password && (
                  <p className="text-xs text-error">{errors.current_password.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="new_password">New Password</Label>
                <Input id="new_password" type="password" {...register('new_password')} />
                {errors.new_password && (
                  <p className="text-xs text-error">{errors.new_password.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="confirm_password">Confirm New Password</Label>
                <Input id="confirm_password" type="password" {...register('confirm_password')} />
                {errors.confirm_password && (
                  <p className="text-xs text-error">{errors.confirm_password.message}</p>
                )}
              </div>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Updating...' : 'Update Password'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Notification Preferences</CardTitle>
          <CardDescription>Control alerts for agent failures, Tally imports, and session cutoffs</CardDescription>
        </CardHeader>
        <CardContent className="divide-y divide-border">
          <div className="flex items-center justify-between py-3">
            <div>
              <p className="text-sm font-medium text-foreground">Agent Failure Alerts</p>
              <p className="text-xs text-secondary">
                Notify immediately when a browser agent encounters login or MFA issues.
              </p>
            </div>
            <Switch
              checked={notifyRunFailed}
              onCheckedChange={(v) => {
                setNotifyRunFailed(v)
                toast.success('Notification preference updated.')
              }}
            />
          </div>
          <div className="flex items-center justify-between py-3">
            <div>
              <p className="text-sm font-medium text-foreground">Tally Import Completion Summary</p>
              <p className="text-xs text-secondary">
                Receive batch summary when an Auto Import to Tally finishes.
              </p>
            </div>
            <Switch
              checked={notifyTallySummary}
              onCheckedChange={(v) => {
                setNotifyTallySummary(v)
                toast.success('Notification preference updated.')
              }}
            />
          </div>
          <div className="flex items-center justify-between py-3">
            <div>
              <p className="text-sm font-medium text-foreground">7:00 PM IST Logout Reminder</p>
              <p className="text-xs text-secondary">
                Display a 15-minute warning before daily automatic session cutoff.
              </p>
            </div>
            <Switch
              checked={notifyLogoutWarning}
              onCheckedChange={(v) => {
                setNotifyLogoutWarning(v)
                toast.success('Notification preference updated.')
              }}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
