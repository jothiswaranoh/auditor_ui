export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  page_size: number
  total_pages: number
}

export type SortDirection = 'asc' | 'desc'

export interface PaginationParams {
  page: number
  page_size: number
  search?: string
  sort_by?: string
  sort_dir?: SortDirection
}
