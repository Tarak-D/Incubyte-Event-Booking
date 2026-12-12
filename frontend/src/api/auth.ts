import api from './client'
import type { AccountRole } from './session'

export interface RegisterRequest {
  name: string
  email: string
  password: string
}

export interface RegisteredUser {
  id: string
  name: string
  email: string
  role: AccountRole
  created_at: string
}

export type CurrentUser = RegisteredUser

export interface LoginResponse {
  access_token: string
  token_type: 'bearer'
  role: AccountRole
}

export async function registerCustomer(payload: RegisterRequest): Promise<RegisteredUser> {
  const response = await api.post<RegisteredUser>('/api/auth/register', payload)
  return response.data
}

export async function loginUser(email: string, password: string): Promise<LoginResponse> {
  const response = await api.post<LoginResponse>('/api/auth/login', { email, password })
  return response.data
}

export async function getCurrentUser(): Promise<CurrentUser> {
  const response = await api.get<CurrentUser>('/api/auth/me')
  return response.data
}
