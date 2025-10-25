import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import { env } from './config/env'
import router from './routes'
import { errorHandler, notFoundHandler } from './middleware/errorHandler'

const app = express()

const allowedOrigins = env.FRONTEND_URL.split(',')
  .map((origin) => origin.trim())
  .filter((origin) => origin.length > 0)

app.use(helmet())
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes('*')) {
        return callback(null, true)
      }

      if (allowedOrigins.includes(origin)) {
        return callback(null, true)
      }

      return callback(new Error('Not allowed by CORS'))
    },
    credentials: true,
  }),
)
app.use(express.json())
app.use(cookieParser())

app.get('/api/health', (_req, res) => {
  res.json({ success: true, message: 'API is healthy' })
})

app.use('/api', router)

app.use(notFoundHandler)
app.use(errorHandler)

export { app }
