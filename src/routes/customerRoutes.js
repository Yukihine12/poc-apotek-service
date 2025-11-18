import express from 'express';
import CustomerHandler from '../handlers/customerHandler.js';
import { authenticate } from '../middleware/auth.js'; 

const router = express.Router();
router.get('/customers', authenticate, CustomerHandler.getAll);
router.post('/customers', authenticate, CustomerHandler.create);

router.patch('/customers/:id/status', authenticate, CustomerHandler.updateStatus);
router.get('/customers/:id/history', authenticate, CustomerHandler.getSalesHistory);

router.get('/customers/:id', authenticate, CustomerHandler.getById);
router.patch('/customers/:id', authenticate, CustomerHandler.update);
router.delete('/customers/:id', authenticate, CustomerHandler.delete);

export default router;