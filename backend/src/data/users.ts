import bcrypt from 'bcryptjs'

export type Role = 'admin' | 'inventory_manager' | 'operations' | 'finance' | 'analytics'

export interface UserRecord {
  id: string
  email: string
  name: string
  roles: Role[]
  passwordHash: string
}

const seededAdminPassword = bcrypt.hashSync('AdminPass123!', 10)

export const users: UserRecord[] = [
  {
    id: 'admin-1',
    email: 'admin@pharma-try.com',
    name: 'Super Admin',
    roles: ['admin', 'inventory_manager', 'operations', 'analytics'],
    passwordHash: seededAdminPassword,
  },
]

export const findUserByEmail = (email: string): UserRecord | null => {
  const normalized = email.trim().toLowerCase()
  return users.find((user) => user.email.toLowerCase() === normalized) ?? null
}

export const findUserById = (id: string): UserRecord | null => {
  return users.find((user) => user.id === id) ?? null
}
