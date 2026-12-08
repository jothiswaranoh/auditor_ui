import { createId, delay } from '@/lib/utils'
import type { WebsiteAccount, WebsiteAccountInput } from '@/types/accounts'
import { appendAuditLog, mockDb } from './mockDb'

export const accountsService = {
  async list(search?: string): Promise<WebsiteAccount[]> {
    await delay(220)
    const query = search?.trim().toLowerCase()
    if (!query) return [...mockDb.accounts]
    return mockDb.accounts.filter(
      (a) =>
        a.website_name.toLowerCase().includes(query) ||
        a.login_url.toLowerCase().includes(query) ||
        a.username.toLowerCase().includes(query),
    )
  },

  async create(input: WebsiteAccountInput, actorName = 'Arjun Mehta'): Promise<WebsiteAccount> {
    await delay(300)
    const now = new Date().toISOString()
    const newAccount: WebsiteAccount = {
      id: createId('acc'),
      website_name: input.website_name.trim(),
      login_url: input.login_url.trim(),
      username: input.username.trim(),
      masked_password: '••••••••••••',
      description: input.description?.trim() ?? '',
      status: input.status ?? 'active',
      last_run_at: null,
      last_email_sync_at: null,
      emails_count: 0,
      created_at: now,
      updated_at: now,
      created_by: actorName,
    }
    mockDb.accounts.unshift(newAccount)
    appendAuditLog({
      actor_name: actorName,
      actor_email: 'arjun.mehta@audior.in',
      actor_role: 'Super Admin',
      action: 'ACCOUNT_CREATED',
      module: 'Website Accounts',
      target: newAccount.website_name,
      status: 'success',
      ip_address: '103.21.124.88',
      details: `Added portal account for ${newAccount.login_url}.`,
    })
    return newAccount
  },

  async update(id: string, input: WebsiteAccountInput, actorName = 'Arjun Mehta'): Promise<WebsiteAccount> {
    await delay(280)
    const idx = mockDb.accounts.findIndex((a) => a.id === id)
    if (idx === -1) throw new Error('Website account not found.')

    const updated: WebsiteAccount = {
      ...mockDb.accounts[idx],
      website_name: input.website_name.trim(),
      login_url: input.login_url.trim(),
      username: input.username.trim(),
      description: input.description?.trim() ?? '',
      status: input.status ?? mockDb.accounts[idx].status,
      updated_at: new Date().toISOString(),
    }
    mockDb.accounts[idx] = updated

    appendAuditLog({
      actor_name: actorName,
      actor_email: 'arjun.mehta@audior.in',
      actor_role: 'Super Admin',
      action: 'ACCOUNT_UPDATED',
      module: 'Website Accounts',
      target: updated.website_name,
      status: 'success',
      ip_address: '103.21.124.88',
      details: 'Updated portal configuration and credentials.',
    })
    return updated
  },

  async remove(id: string, actorName = 'Arjun Mehta'): Promise<void> {
    await delay(250)
    const target = mockDb.accounts.find((a) => a.id === id)
    mockDb.accounts = mockDb.accounts.filter((a) => a.id !== id)
    if (target) {
      appendAuditLog({
        actor_name: actorName,
        actor_email: 'arjun.mehta@audior.in',
        actor_role: 'Super Admin',
        action: 'ACCOUNT_DELETED',
        module: 'Website Accounts',
        target: target.website_name,
        status: 'warning',
        ip_address: '103.21.124.88',
        details: `Removed website account ${target.username}.`,
      })
    }
  },
}
