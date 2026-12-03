// Mirrors admin/src/lib/user.ts. Keep the role list and validation rules in step with the backend.
export const roles = ['ADMIN', 'OPERATOR', 'DRIVER', 'USER'] as const
export type Role = typeof roles[number]

export const userStatuses = ['ACTIVE', 'DISABLED'] as const
export type UserStatus = typeof userStatuses[number]

export function isUserStatus(value: unknown): value is UserStatus {
  return userStatuses.some((status) => status === value)
}

export const roleLabels: Record<Role, string> = {
  ADMIN: 'Administrator',
  OPERATOR: 'Operator',
  DRIVER: 'Șofer',
  USER: 'Utilizator',
}

/** Roles this app is built for. Other accounts can sign in but see an explanation instead of the app. */
export const appRoles: readonly Role[] = roles

export function isRole(value: unknown): value is Role {
  return roles.some((role) => role === value)
}

export interface User {
  id: string
  email: string
  role: Role
  displayName: string
  phone: string | null
  status: UserStatus
  createdAt: string
  lastLoginAt: string | null
}

export interface Credentials {
  email: string
  password: string
}

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase()
}

export function getEmailError(email: string): string | undefined {
  if (!email) return 'Introdu adresa de e-mail.'
  if (email.length > 254) return 'Adresa de e-mail poate avea cel mult 254 de caractere.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Introdu o adresă de e-mail validă.'
}

export function getPasswordError(password: string): string | undefined {
  const length = Array.from(password).length
  if (length < 12 || length > 128) return 'Parola trebuie să aibă între 12 și 128 de caractere.'
}
