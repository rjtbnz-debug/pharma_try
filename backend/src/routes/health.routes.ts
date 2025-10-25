import { Router } from 'express';

import { getHealthStatusController } from '../controllers/health.controller';
import { validateRequest } from '../middleware/validateRequest';
import { healthCheckQuerySchema } from '../validation/health.validation';

const router = Router();

router.get('/', validateRequest({ query: healthCheckQuerySchema }), getHealthStatusController);

export default router;
