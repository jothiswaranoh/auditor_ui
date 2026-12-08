import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { AlertCircle, CheckCircle2, Circle, Loader2, Play, RotateCcw } from 'lucide-react'
import { toast } from 'react-toastify'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useAuth } from '@/hooks/useAuth'
import { cn, createId } from '@/lib/utils'
import { agentService } from '@/services/agentService'
import type { WebsiteAccount } from '@/types/accounts'
import type { AgentLogEntry, AgentStepKey } from '@/types/agent'

interface LiveAgentRunDialogProps {
  account: WebsiteAccount | null
  open: boolean
  onOpenChange: (open: boolean) => void
  forceOutcome?: 'auto' | 'success' | 'fail'
}

const PIPELINE_STEPS: { key: AgentStepKey; label: string }[] = [
  { key: 'pending', label: 'Pending' },
  { key: 'running', label: 'Running' },
  { key: 'login_successful', label: 'Login Successful' },
  { key: 'fetching_emails', label: 'Fetching Emails' },
  { key: 'completed', label: 'Completed / Failed' },
]

export function LiveAgentRunDialog({
  account,
  open,
  onOpenChange,
  forceOutcome = 'auto',
}: LiveAgentRunDialogProps) {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [currentStep, setCurrentStep] = useState<AgentStepKey>('pending')
  const [progress, setProgress] = useState(10)
  const [logs, setLogs] = useState<AgentLogEntry[]>([])
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [emailsFetched, setEmailsFetched] = useState(0)
  const [isDone, setIsDone] = useState(false)
  const [simulateFailure, setSimulateFailure] = useState(false)
  const timersRef = useRef<number[]>([])

  const clearTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t))
    timersRef.current = []
  }

  const pushLog = (level: AgentLogEntry['level'], message: string) => {
    const entry: AgentLogEntry = {
      id: createId('log'),
      timestamp: new Date().toLocaleTimeString('en-GB', { hour12: false }),
      level,
      message,
    }
    setLogs((prev) => [...prev, entry])
    return entry
  }

  const startRun = async (shouldFail: boolean) => {
    if (!account) return
    clearTimers()
    setIsDone(false)
    setErrorMessage(null)
    setEmailsFetched(0)
    setCurrentStep('pending')
    setProgress(12)

    const initialLog: AgentLogEntry = {
      id: createId('log'),
      timestamp: new Date().toLocaleTimeString('en-GB', { hour12: false }),
      level: 'info',
      message: `Queued Playwright browser agent for ${account.website_name}.`,
    }
    setLogs([initialLog])

    const runRecord = await agentService.createRunRecord(
      account.id,
      user?.full_name ?? 'Arjun Mehta',
    )
    const collectedLogs: AgentLogEntry[] = [initialLog]

    const addTimer = (ms: number, fn: () => void) => {
      const id = window.setTimeout(fn, ms)
      timersRef.current.push(id)
    }

    addTimer(650, () => {
      setCurrentStep('running')
      setProgress(32)
      collectedLogs.push(
        pushLog('info', `Launching Chromium context and navigating to ${account.login_url}`),
      )
    })

    if (shouldFail) {
      addTimer(1600, () => {
        const errText =
          account.status === 'error'
            ? 'Login rejected: MFA verification prompt detected or expired portal password.'
            : 'Simulated portal timeout: Login form selector did not respond within 30s.'
        setCurrentStep('failed')
        setProgress(48)
        setErrorMessage(errText)
        setIsDone(true)
        collectedLogs.push(pushLog('error', errText))

        agentService.finalizeRun(runRecord.id, {
          status: 'failed',
          emails_fetched: 0,
          duration_seconds: 18,
          error_message: errText,
          logs: collectedLogs,
        })
        queryClient.invalidateQueries({ queryKey: ['accounts'] })
        queryClient.invalidateQueries({ queryKey: ['agent-runs'] })
        queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] })
        toast.error(`Agent run failed for ${account.website_name}`)
      })
      return
    }

    addTimer(1450, () => {
      setCurrentStep('login_successful')
      setProgress(60)
      collectedLogs.push(
        pushLog('success', `Authenticated successfully as ${account.username}.`),
      )
    })

    addTimer(2350, () => {
      setCurrentStep('fetching_emails')
      setProgress(82)
      collectedLogs.push(pushLog('info', 'Scanning inbox for unread vendor invoices and notices...'))
    })

    addTimer(3300, () => {
      const count = Math.floor(Math.random() * 8) + 3
      setCurrentStep('completed')
      setProgress(100)
      setEmailsFetched(count)
      setIsDone(true)
      collectedLogs.push(
        pushLog('success', `Retrieved ${count} new email(s) and updated sync timestamp.`),
      )

      agentService.finalizeRun(runRecord.id, {
        status: 'completed',
        emails_fetched: count,
        duration_seconds: 24,
        error_message: null,
        logs: collectedLogs,
      })
      queryClient.invalidateQueries({ queryKey: ['accounts'] })
      queryClient.invalidateQueries({ queryKey: ['agent-runs'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard-overview'] })
      toast.success(`Agent fetched ${count} email(s) from ${account.website_name}`)
    })
  }

  useEffect(() => {
    if (open && account) {
      const defaultFail =
        forceOutcome === 'fail'
          ? true
          : forceOutcome === 'success'
            ? false
            : account.status === 'error'
      setSimulateFailure(defaultFail)
      void startRun(defaultFail)
    } else {
      clearTimers()
    }
    return () => clearTimers()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, account?.id])

  if (!account) return null

  const stepOrder: AgentStepKey[] = [
    'pending',
    'running',
    'login_successful',
    'fetching_emails',
    'completed',
  ]
  const activeIndex =
    currentStep === 'failed' ? 2 : Math.max(0, stepOrder.indexOf(currentStep))

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <div className="flex items-center justify-between gap-2 pr-6">
            <DialogTitle>Live Agent Run — {account.website_name}</DialogTitle>
            <StatusBadge
              status={
                currentStep === 'failed'
                  ? 'failed'
                  : currentStep === 'completed'
                    ? 'completed'
                    : 'running'
              }
            />
          </div>
          <DialogDescription>
            Automated Playwright login and inbox synchronization pipeline
          </DialogDescription>
        </DialogHeader>

        {/* Progress bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-secondary">Execution Progress</span>
            <span className="font-semibold text-foreground">{progress}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={cn(
                'h-full transition-all duration-300',
                currentStep === 'failed'
                  ? 'bg-error'
                  : currentStep === 'completed'
                    ? 'bg-success'
                    : 'bg-primary',
              )}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Stepper */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {PIPELINE_STEPS.map((step, idx) => {
            const isFailedTerminal = currentStep === 'failed' && idx === 4
            const isStepComplete =
              currentStep === 'completed' || (currentStep !== 'failed' && idx < activeIndex) || (currentStep === 'failed' && idx < 2)
            const isStepActive =
              !isDone && idx === activeIndex

            return (
              <div
                key={step.key}
                className={cn(
                  'flex items-center gap-2 rounded-md border px-2.5 py-2 text-xs font-medium',
                  isFailedTerminal
                    ? 'border-red-200 bg-red-50 text-error'
                    : isStepComplete
                      ? 'border-green-200 bg-green-50 text-success'
                      : isStepActive
                        ? 'border-blue-200 bg-blue-50 text-primary'
                        : 'border-border bg-slate-50 text-slate-400',
                )}
              >
                {isFailedTerminal ? (
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                ) : isStepComplete ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                ) : isStepActive ? (
                  <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
                ) : (
                  <Circle className="h-3.5 w-3.5 shrink-0" />
                )}
                <span className="truncate">
                  {idx === 4
                    ? currentStep === 'failed'
                      ? 'Failed'
                      : 'Completed'
                    : step.label}
                </span>
              </div>
            )
          })}
        </div>

        {/* Error Box */}
        {errorMessage && (
          <div className="flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 p-3 text-xs text-error">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">Run Failed</p>
              <p className="mt-0.5">{errorMessage}</p>
            </div>
          </div>
        )}

        {/* Success Banner */}
        {currentStep === 'completed' && (
          <div className="flex items-center justify-between rounded-md border border-green-200 bg-green-50 p-3 text-xs text-success">
            <span className="font-medium">
              Synchronization complete: {emailsFetched} new email(s) stored in Email Monitoring.
            </span>
          </div>
        )}

        {/* Live Logs */}
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-secondary">Execution Logs</p>
          <div className="max-h-48 overflow-y-auto rounded-md border border-border bg-slate-50 p-3 font-mono text-xs space-y-1.5">
            {logs.map((log) => (
              <div key={log.id} className="flex items-start gap-2">
                <span className="shrink-0 text-slate-400">[{log.timestamp}]</span>
                <span
                  className={cn(
                    log.level === 'error' && 'text-error font-medium',
                    log.level === 'success' && 'text-success font-medium',
                    log.level === 'warn' && 'text-warning',
                    log.level === 'info' && 'text-slate-700',
                  )}
                >
                  {log.message}
                </span>
              </div>
            ))}
          </div>
        </div>

        <DialogFooter className="sm:justify-between">
          <div className="flex items-center gap-2">
            {isDone && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => startRun(false)}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {simulateFailure ? 'Retry (Force Success)' : 'Run Again'}
              </Button>
            )}
            {isDone && !simulateFailure && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSimulateFailure(true)
                  void startRun(true)
                }}
              >
                <Play className="h-3.5 w-3.5" />
                Test Failure Case
              </Button>
            )}
          </div>
          <Button variant="default" onClick={() => onOpenChange(false)}>
            {isDone ? 'Done' : 'Run in Background'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
