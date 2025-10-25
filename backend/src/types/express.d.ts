import type { SanitizedUser } from '../services/auth.service'

declare global {
  namespace Express {
    interface Request {
      authUser?: SanitizedUser
      accessToken?: string
      accessTokenExpiresAt?: number
    }
  }
}

export {}
