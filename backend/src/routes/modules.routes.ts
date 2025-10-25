import { Router } from 'express'
import { authenticate } from '../middleware/authenticate'
import { listModulesForRoles } from '../data/modules'

const router = Router()

router.get('/', authenticate, (req, res) => {
  const roles = req.authUser?.roles ?? []
  const modules = listModulesForRoles(roles as string[])

  res.json({
    success: true,
    data: modules,
  })
})

export default router
