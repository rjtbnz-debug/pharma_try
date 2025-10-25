import { Router } from 'express'
import authRouter from './auth.routes'
import modulesRouter from './modules.routes'

const router = Router()

router.use('/auth', authRouter)
router.use('/modules', modulesRouter)

export default router
