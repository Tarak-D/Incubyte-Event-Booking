export type AccountRole = 'CUSTOMER' | 'ADMIN'

export interface AuthSession {
  accessToken: string
  role: AccountRole
}

const sessionKey = 'eventra.auth.session'
const expiredNoticeKey = 'eventra.auth.session-expired'

export function getSession(): AuthSession | null {
  const serialized = window.sessionStorage.getItem(sessionKey)
  if (!serialized) return null

  try {
    const parsed: unknown = JSON.parse(serialized)
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'accessToken' in parsed &&
      typeof parsed.accessToken === 'string' &&
      'role' in parsed &&
      (parsed.role === 'CUSTOMER' || parsed.role === 'ADMIN')
    ) {
      return { accessToken: parsed.accessToken, role: parsed.role }
    }
  } catch {
    window.sessionStorage.removeItem(sessionKey)
  }

  window.sessionStorage.removeItem(sessionKey)
  return null
}

export function saveSession(session: AuthSession) {
  window.sessionStorage.setItem(sessionKey, JSON.stringify(session))
  window.sessionStorage.removeItem(expiredNoticeKey)
}

export function clearSession() {
  window.sessionStorage.removeItem(sessionKey)
}

export function markSessionExpired() {
  window.sessionStorage.setItem(expiredNoticeKey, 'true')
}

export function hasSessionExpiredNotice(): boolean {
  return window.sessionStorage.getItem(expiredNoticeKey) === 'true'
}

export function clearSessionExpiredNotice() {
  window.sessionStorage.removeItem(expiredNoticeKey)
}

export const sessionExpiredEvent = 'eventra:session-expired'
