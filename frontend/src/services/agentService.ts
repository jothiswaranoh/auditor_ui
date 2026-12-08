import { createId, delay } from '@/lib/utils'
import type { AgentRun } from '@/types/agent'
import { appendAuditLog, mockDb } from './mockDb'

export const agentService = {
  async listRuns(statusFilter?: string): Promise<AgentRun[]> {
    await delay(220)
    if (!statusFilter || statusFilter === 'all') {
      return [...mockDb.agentRuns]
    }
    return mockDb.agentRuns.filter((r) => r.status === statusFilter)
  },

  async createRunRecord(accountId: string, triggeredBy = 'Arjun Mehta'): Promise<AgentRun> {
    await delay(150)
    const account = mockDb.accounts.find((a) => a.id === accountId)
    if (!account) throw new Error('Account not found.')

    const now = new Date().toISOString()
    const run: AgentRun = {
      id: createId('run'),
      account_id: account.id,
      account_name: account.website_name,
      website_url: account.login_url,
      status: 'pending',
      current_step: 'pending',
      progress: 10,
      emails_fetched: 0,
      duration_seconds: null,
      started_at: now,
      completed_at: null,
      error_message: null,
      triggered_by: triggeredBy,
      logs: [
        {
          id: createId('log'),
          timestamp: new Date().toLocaleTimeString('en-GB', { hour12: false }),
          level: 'info',
          message: `Queued Playwright agent run for ${account.website_name}.`,
        },
      ],
    }
    mockDb.agentRuns.unshift(run)
    return run
  },

  finalizeRun(
    runId: string,
    outcome: {
      status: 'completed' | 'failed'
      emails_fetched: number
      duration_seconds: number
      error_message: string | null
      logs: AgentRun['logs']
    },
  ): AgentRun | undefined {
    const idx = mockDb.agentRuns.findIndex((r) => r.id === runId)
    if (idx === -1) return undefined
    const existing = mockDb.agentRuns[idx]
    const now = new Date().toISOString()
    const updated: AgentRun = {
      ...existing,
      status: outcome.status,
      current_step: outcome.status === 'completed' ? 'completed' : 'failed',
      progress: outcome.status === 'completed' ? 100 : 55,
      emails_fetched: outcome.emails_fetched,
      duration_seconds: outcome.duration_seconds,
      completed_at: now,
      error_message: outcome.error_message,
      logs: outcome.logs,
    }
    mockDb.agentRuns[idx] = updated

    const accIdx = mockDb.accounts.findIndex((a) => a.id === existing.account_id)
    if (accIdx !== -1) {
      mockDb.accounts[accIdx] = {
        ...mockDb.accounts[accIdx],
        last_run_at: now,
        last_email_sync_at: outcome.status === 'completed' ? now : mockDb.accounts[accIdx].last_email_sync_at,
        emails_count: mockDb.accounts[accIdx].emails_count + outcome.emails_fetched,
        status: outcome.status === 'failed' ? 'error' : 'active',
        updated_at: now,
      }
    }

    appendAuditLog({
      actor_name: existing.triggered_by,
      actor_email: 'arjun.mehta@audior.in',
      actor_role: 'Super Admin',
      action: outcome.status === 'completed' ? 'AGENT_RUN_COMPLETED' : 'AGENT_RUN_FAILED',
      module: 'Website Accounts',
      target: existing.account_name,
      status: outcome.status === 'completed' ? 'success' : 'failure',
      ip_address: '103.21.124.88',
      details:
        outcome.status === 'completed'
          ? `Retrieved ${outcome.emails_fetched} emails in ${outcome.duration_seconds}s.`
          : outcome.error_message ?? 'Agent run failed.',
    })
    return updated
  },
}
