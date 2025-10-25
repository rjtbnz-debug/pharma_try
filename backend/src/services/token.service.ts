import { randomUUID } from 'crypto'
import jwt, { JwtPayload } from 'jsonwebtoken'
import { env, isProduction } from '../config/env'
import type { SanitizedUser } from './auth.service'

type AccessTokenPayload = JwtPayload & {
  sub: string
  roles: string[]
  name: string
  type: 'access'
}

type RefreshTokenPayload = JwtPayload & {
  sub: string
  jti: string
  type: 'refresh'
}

type StoredRefreshToken = {
  tokenId: string
  userId: string
  expiresAt: number
  rememberMe: boolean
}

const refreshTokenStore = new Map<string, StoredRefreshToken>()
const userRefreshTokenMap = new Map<string, Set<string>>()

const rememberMeTtlSeconds = () => env.REFRESH_TOKEN_REMEMBER_TTL_SECONDS
const standardTtlSeconds = () => env.REFRESH_TOKEN_TTL_SECONDS

const storeRefreshToken = (record: StoredRefreshToken) => {
  refreshTokenStore.set(record.tokenId, record)
  const existing = userRefreshTokenMap.get(record.userId)
  if (existing) {
    existing.add(record.tokenId)
  } else {
    userRefreshTokenMap.set(record.userId, new Set([record.tokenId]))
  }
}

const deleteRefreshToken = (tokenId: string) => {
  const record = refreshTokenStore.get(tokenId)
  if (!record) {
    return
  }

  refreshTokenStore.delete(tokenId)

  const userTokens = userRefreshTokenMap.get(record.userId)
  if (userTokens) {
    userTokens.delete(tokenId)
    if (userTokens.size === 0) {
      userRefreshTokenMap.delete(record.userId)
    }
  }
}

export const revokeUserRefreshTokens = (userId: string) => {
  const tokens = userRefreshTokenMap.get(userId)
  if (!tokens) {
    return
  }

  for (const tokenId of tokens) {
    refreshTokenStore.delete(tokenId)
  }

  userRefreshTokenMap.delete(userId)
}

const resolveRefreshTtl = (rememberMe: boolean) => (rememberMe ? rememberMeTtlSeconds() : standardTtlSeconds())

export const issueTokenPair = (
  user: SanitizedUser,
  rememberMe: boolean,
  options?: { previousTokenId?: string },
) => {
  if (options?.previousTokenId) {
    deleteRefreshToken(options.previousTokenId)
  }

  const tokenId = randomUUID()
  const nowSeconds = Math.floor(Date.now() / 1000)
  const accessExpiresAtSeconds = nowSeconds + env.ACCESS_TOKEN_TTL_SECONDS
  const refreshTtlSeconds = resolveRefreshTtl(rememberMe)
  const refreshExpiresAt = Date.now() + refreshTtlSeconds * 1000

  const accessToken = jwt.sign(
    {
      sub: user.id,
      roles: user.roles,
      name: user.name,
      type: 'access',
    },
    env.ACCESS_TOKEN_SECRET,
    {
      expiresIn: env.ACCESS_TOKEN_TTL_SECONDS,
      issuer: 'pharma-try',
      audience: 'pharma-try-admin',
    },
  )

  const refreshToken = jwt.sign(
    {
      sub: user.id,
      jti: tokenId,
      type: 'refresh',
    },
    env.REFRESH_TOKEN_SECRET,
    {
      expiresIn: refreshTtlSeconds,
      issuer: 'pharma-try',
      audience: 'pharma-try-admin',
    },
  )

  storeRefreshToken({ tokenId, userId: user.id, expiresAt: refreshExpiresAt, rememberMe })

  return {
    accessToken,
    refreshToken,
    accessTokenExpiresAt: accessExpiresAtSeconds * 1000,
    refreshTokenExpiresAt,
    refreshTokenMaxAgeSeconds: refreshTtlSeconds,
    refreshTokenId: tokenId,
  }
}

export const verifyAccessToken = (token: string): AccessTokenPayload | null => {
  try {
    const payload = jwt.verify(token, env.ACCESS_TOKEN_SECRET, {
      issuer: 'pharma-try',
      audience: 'pharma-try-admin',
    }) as AccessTokenPayload

    if (payload.type !== 'access') {
      return null
    }

    return payload
  } catch (error) {
    return null
  }
}

export const verifyActiveRefreshToken = (
  token: string,
): { payload: RefreshTokenPayload; record: StoredRefreshToken } | null => {
  try {
    const payload = jwt.verify(token, env.REFRESH_TOKEN_SECRET, {
      issuer: 'pharma-try',
      audience: 'pharma-try-admin',
    }) as RefreshTokenPayload

    if (payload.type !== 'refresh') {
      return null
    }

    const record = refreshTokenStore.get(payload.jti)

    if (!record) {
      return null
    }

    if (record.userId !== payload.sub) {
      deleteRefreshToken(payload.jti)
      return null
    }

    if (record.expiresAt <= Date.now()) {
      deleteRefreshToken(payload.jti)
      return null
    }

    return { payload, record }
  } catch (error) {
    return null
  }
}

export const revokeRefreshToken = (tokenId: string) => {
  deleteRefreshToken(tokenId)
}

export const buildRefreshCookieOptions = (maxAgeSeconds: number) => {
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'strict' as const,
    maxAge: maxAgeSeconds * 1000,
    path: '/api/auth',
  }
}

export type AccessTokenClaims = AccessTokenPayload
export type RefreshTokenClaims = RefreshTokenPayload
export type RefreshTokenRecord = StoredRefreshToken
