import { delay } from '@/lib/utils'
import type { PaginatedResponse } from '@/types/common'
import type { EmailQueryParams, EmailRecord } from '@/types/emails'
import { mockDb } from './mockDb'

export const emailsService = {
  async list(params: EmailQueryParams): Promise<PaginatedResponse<EmailRecord>> {
    await delay(240)
    let filtered = [...mockDb.emails]

    if (params.search?.trim()) {
      const q = params.search.trim().toLowerCase()
      filtered = filtered.filter(
        (e) =>
          e.subject.toLowerCase().includes(q) ||
          e.sender_name.toLowerCase().includes(q) ||
          e.sender_email.toLowerCase().includes(q) ||
          e.account_name.toLowerCase().includes(q),
      )
    }

    if (params.account_id && params.account_id !== 'all') {
      filtered = filtered.filter((e) => e.account_id === params.account_id)
    }

    if (params.sender?.trim()) {
      const s = params.sender.trim().toLowerCase()
      filtered = filtered.filter(
        (e) => e.sender_name.toLowerCase().includes(s) || e.sender_email.toLowerCase().includes(s),
      )
    }

    if (params.status && params.status !== 'all') {
      filtered = filtered.filter((e) => e.status === params.status)
    }

    if (params.date_from) {
      const fromTs = new Date(params.date_from).getTime()
      if (!Number.isNaN(fromTs)) {
        filtered = filtered.filter((e) => new Date(e.received_at).getTime() >= fromTs)
      }
    }

    if (params.date_to) {
      const toDate = new Date(params.date_to)
      toDate.setHours(23, 59, 59, 999)
      if (!Number.isNaN(toDate.getTime())) {
        filtered = filtered.filter((e) => new Date(e.received_at).getTime() <= toDate.getTime())
      }
    }

    const sortBy = params.sort_by ?? 'received_at'
    const sortDir = params.sort_dir ?? 'desc'
    filtered.sort((a, b) => {
      const valA = a[sortBy]
      const valB = b[sortBy]
      const cmp = String(valA).localeCompare(String(valB))
      return sortDir === 'asc' ? cmp : -cmp
    })

    const total = filtered.length
    const pageSize = params.page_size || 10
    const totalPages = Math.max(1, Math.ceil(total / pageSize))
    const page = Math.min(Math.max(1, params.page), totalPages)
    const start = (page - 1) * pageSize
    const items = filtered.slice(start, start + pageSize)

    return {
      items,
      total,
      page,
      page_size: pageSize,
      total_pages: totalPages,
    }
  },

  async markAsRead(emailId: string): Promise<EmailRecord> {
    await delay(150)
    const idx = mockDb.emails.findIndex((e) => e.id === emailId)
    if (idx === -1) throw new Error('Email not found.')
    if (mockDb.emails[idx].status === 'unread') {
      mockDb.emails[idx] = { ...mockDb.emails[idx], status: 'read' }
    }
    return mockDb.emails[idx]
  },

  async markManyAsRead(emailIds: string[]): Promise<void> {
    await delay(180)
    const idSet = new Set(emailIds)
    mockDb.emails = mockDb.emails.map((e) =>
      idSet.has(e.id) && e.status === 'unread' ? { ...e, status: 'read' } : e,
    )
  },

  async getAllForExport(params: Omit<EmailQueryParams, 'page' | 'page_size'>): Promise<EmailRecord[]> {
    const res = await this.list({ ...params, page: 1, page_size: 1000 })
    return res.items
  },
}
