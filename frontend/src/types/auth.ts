export type RoleName = 'Super Admin' | 'Admin' | 'Standard User'

export type UserStatus = 'active' | 'inactive'

export interface User {
  id: string
  full_name: string
  email: string
  username: string
  role: RoleName
  status: UserStatus
  department: string
  last_login: string | null
  created_at: string
  updated_at: string
}

export interface LoginPayload {
  identifier: string
  password: string
  remember_me: boolean
}

export interface RegisterPayload {
  full_name: string
  email: string
  username: string
  password: string
  confirm_password: string
}

export interface AuthSession {
  user: User
  access_token: string
  expires_at: string
  session_expired: boolean
}
