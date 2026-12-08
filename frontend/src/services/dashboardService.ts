import { delay } from '@/lib/utils'
import type { AgentRun } from '@/types/agent'
import type { DashboardSummary } from '@/types/dashboard'
import type { EmailRecord } from '@/types/emails'
import type { TallyImportJob } from '@/types/tally'
import { mockDb } from './mockDb'

export interface DashboardOverview {
  summary: DashboardSummary
  recent_agent_runs: AgentRun[]
  recent_emails: EmailRecord[]
  recent_imports: TallyImportJob[]
}

export const dashboardService = {
  async getOverview(): Promise<DashboardOverview> {
    await delay(240)
    const accounts = mockDb.accounts
    const runs = mockDb.agentRuns
    const emails = mockDb.emails
    const imports = mockDb.importJobs

    const summary: DashboardSummary = {
      total_accounts: accounts.length,
      active_accounts: accounts.filter((a) => a.status === 'active').length,
      total_emails_retrieved:
        accounts.reduce((acc, a) => acc + a.emails_count, 0) + Math.max(0, emails.length - 14),
      agent_runs: runs.length,
      successful_runs: runs.filter((r) => r.status === 'completed').length,
      failed_runs: runs.filter((r) => r.status === 'failed').length,
    }

    return {
      summary,
      recent_agent_runs: runs.slice(0, 5),
      recent_emails: emails.slice(0, 5),
      recent_imports: imports.slice(0, 4),
    }
  },
}
