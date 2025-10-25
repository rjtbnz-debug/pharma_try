import bcrypt from 'bcryptjs'
import type { UserRecord } from '../data/users'
import { findUserByEmail, findUserById } from '../data/users'

export interface SanitizedUser {
  id: string
  email: string
  name: string
  roles: string[]
}

const sanitizeUser = (user: UserRecord): SanitizedUser => ({
  id: user.id,
  email: user.email,
  name: user.name,
  roles: [...user.roles],
})

export const validateUserCredentials = async (
  email: string,
  password: string,
): Promise<SanitizedUser | null> => {
  const user = findUserByEmail(email)

  if (!user) {
    return null
  }

  const isValidPassword = await bcrypt.compare(password, user.passwordHash)

  if (!isValidPassword) {
    return null
  }

  return sanitizeUser(user)
}

export const getUserById = (id: string): SanitizedUser | null => {
  const user = findUserById(id)

  if (!user) {
    return null
  }

  return sanitizeUser(user)
}
