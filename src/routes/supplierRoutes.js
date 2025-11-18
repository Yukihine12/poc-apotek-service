// src/routes/supplierRoutes.js
import express from 'express';
import SupplierHandler from '../handlers/supplierHandler.js';
import { authenticate } from '../middleware/auth.js'; // Pastikan middleware ini ada

const router = express.Router();
// GET /api/suppliers -> Panggil .getAll
router.get('/suppliers', authenticate, SupplierHandler.getAll);

// POST /api/suppliers -> Panggil .create
router.post('/suppliers', authenticate, SupplierHandler.create);

// GET /api/suppliers/:id -> Panggil .getById
router.get('/suppliers/:id', authenticate, SupplierHandler.getById);

// PATCH /api/suppliers/:id -> Panggil .update
router.patch('/suppliers/:id', authenticate, SupplierHandler.update);

// DELETE /api/suppliers/:id -> Panggil .delete
router.delete('/suppliers/:id', authenticate, SupplierHandler.delete);

// GET /api/suppliers/:id/history -> Panggil .getPurchaseHistory
router.get('/suppliers/:id/history', authenticate, SupplierHandler.getPurchaseHistory);

export default router;