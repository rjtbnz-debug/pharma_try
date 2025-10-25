import { NextFunction, Request, Response } from 'express'
import { getUserById } from '../services/auth.service'
import { verifyAccessToken } from '../services/token.service'

const extractTokenFromHeader = (req: Request): string | null => {
  const authHeader = req.headers.authorization
  if (!authHeader) {
    return null
  }

  const [scheme, token] = authHeader.split(' ')

  if (scheme?.toLowerCase() !== 'bearer' || !token) {
    return null
  }

  return token
}

export const authenticate = async (req: Request, res: Response, next: NextFunction) => {
  const token = extractTokenFromHeader(req)

  if (!token) {
    return res.status(401).json({ success: false, message: 'Authentication required' })
  }

  const payload = verifyAccessToken(token)

  if (!payload) {
    return res.status(401).json({ success: false, message: 'Invalid or expired token' })
  }

  const user = getUserById(payload.sub)

  if (!user) {
    return res.status(401).json({ success: false, message: 'User not found' })
  }

  req.authUser = user
  req.accessToken = token
  req.accessTokenExpiresAt = payload.exp ? payload.exp * 1000 : undefined

  return next()
}
