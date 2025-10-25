import { NextFunction, Request, Response } from 'express'
import { env } from '../config/env'
import { HttpError } from '../middleware/errorHandler'
import { getUserById, validateUserCredentials, type SanitizedUser } from '../services/auth.service'
import {
  buildRefreshCookieOptions,
  issueTokenPair,
  verifyActiveRefreshToken,
  revokeRefreshToken,
} from '../services/token.service'

const REFRESH_COOKIE_NAME = env.REFRESH_COOKIE_NAME

const attachAuthCookie = (res: Response, refreshToken: string, maxAgeSeconds: number) => {
  const cookieOptions = buildRefreshCookieOptions(maxAgeSeconds)
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, cookieOptions)
}

const clearAuthCookie = (res: Response) => {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/api/auth',
  })
}

const buildAuthPayload = (
  user: SanitizedUser,
  tokens: {
    accessToken: string
    accessTokenExpiresAt: number
    refreshTokenExpiresAt: number
  },
) => ({
  success: true,
  data: {
    user,
    accessToken: tokens.accessToken,
    accessTokenExpiresAt: tokens.accessTokenExpiresAt,
    refreshTokenExpiresAt: tokens.refreshTokenExpiresAt,
  },
})

export const loginController = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password, rememberMe = false } = req.body as {
      email: string
      password: string
      rememberMe?: boolean
    }

    const user = await validateUserCredentials(email, password)

    if (!user) {
      throw new HttpError(401, 'Invalid email or password')
    }

    const tokens = issueTokenPair(user, rememberMe)

    attachAuthCookie(res, tokens.refreshToken, tokens.refreshTokenMaxAgeSeconds)

    return res.json(buildAuthPayload(user, tokens))
  } catch (error) {
    return next(error)
  }
}

export const refreshController = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.cookies?.[REFRESH_COOKIE_NAME]

    if (!token) {
      throw new HttpError(401, 'Refresh token missing')
    }

    const verified = verifyActiveRefreshToken(token)

    if (!verified) {
      clearAuthCookie(res)
      throw new HttpError(401, 'Invalid or expired refresh token')
    }

    const { payload, record } = verified

    const user = getUserById(payload.sub)

    if (!user) {
      clearAuthCookie(res)
      throw new HttpError(401, 'User not found')
    }

    const tokens = issueTokenPair(user, record.rememberMe, {
      previousTokenId: record.tokenId,
    })

    attachAuthCookie(res, tokens.refreshToken, tokens.refreshTokenMaxAgeSeconds)

    return res.json(buildAuthPayload(user, tokens))
  } catch (error) {
    return next(error)
  }
}

export const meController = (req: Request, res: Response) => {
  const authUser = req.authUser

  if (!authUser) {
    return res.status(401).json({ success: false, message: 'Authentication required' })
  }

  return res.json({
    success: true,
    data: {
      user: authUser,
      accessTokenExpiresAt: req.accessTokenExpiresAt ?? null,
    },
  })
}

const revokeRefreshCookieTokenIfPresent = (token: string | undefined) => {
  if (!token) {
    return
  }

  const verified = verifyActiveRefreshToken(token)
  if (verified) {
    revokeRefreshToken(verified.record.tokenId)
  }
}

export const logoutController = (req: Request, res: Response) => {
  const token = req.cookies?.[REFRESH_COOKIE_NAME]

  if (token) {
    revokeRefreshCookieTokenIfPresent(token)
  }

  clearAuthCookie(res)

  return res.json({ success: true, message: 'Signed out successfully' })
}
