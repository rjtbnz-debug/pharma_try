import { Router } from 'express'
import { loginController, logoutController, meController, refreshController } from '../controllers/auth.controller'
import { authenticate } from '../middleware/authenticate'
import { validateRequest } from '../middleware/validateRequest'
import { loginSchema } from '../validation/auth.validation'

const router = Router()

router.post('/login', validateRequest({ body: loginSchema }), loginController)
router.post('/refresh', refreshController)
router.get('/me', authenticate, meController)
router.post('/logout', logoutController)

export default router
