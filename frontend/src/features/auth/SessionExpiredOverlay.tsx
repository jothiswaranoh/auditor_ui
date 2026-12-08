import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Clock, Lock } from 'lucide-react'
import { toast } from 'react-toastify'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/hooks/useAuth'

export function SessionExpiredOverlay() {
  const { user, login, logout } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('Password@123')
  const [submitting, setSubmitting] = useState(false)

  const handleReauth = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    setSubmitting(true)
    try {
      await login({ identifier: user.email, password, remember_me: true })
      toast.success('Session restored.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Re-authentication failed.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleReturnLogin = async () => {
    await logout()
    navigate({ to: '/login' })
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <Card className="w-full max-w-md border-amber-200">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-amber-50 text-warning">
            <Clock className="h-5 w-5" />
          </div>
          <CardTitle>Session Expired</CardTitle>
          <CardDescription>
            Your session ended due to the configured 7:00 PM IST automatic logout policy or inactivity.
            Re-authenticate to resume as <span className="font-medium text-foreground">{user?.email}</span>.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleReauth} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="reauth-password">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <Input
                  id="reauth-password"
                  type="password"
                  className="pl-9"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button type="submit" className="flex-1" disabled={submitting}>
                {submitting ? 'Verifying...' : 'Re-authenticate'}
              </Button>
              <Button type="button" variant="outline" onClick={handleReturnLogin}>
                Switch Account
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
