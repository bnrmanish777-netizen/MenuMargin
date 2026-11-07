import express from 'express';
import { createSale, listSales } from '../controllers/analyticsController.js';
import { validate } from '../middleware/validate.js';
import { saleSchema } from '../utils/validationSchemas.js';
import { requireAuth, authorize } from '../middleware/auth.js';

const router = express.Router();

router.post('/', requireAuth, authorize('admin', 'manager'), validate(saleSchema), createSale);
router.get('/', requireAuth, listSales);

export default router;
