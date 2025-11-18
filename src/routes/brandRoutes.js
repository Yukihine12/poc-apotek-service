import express from 'express';
import BrandHandler from '../handlers/brandHandler.js';
import { authenticate } from "../middleware/auth.js";

const router = express.Router();

// Rute ini menggunakan static method dari class BrandHandler
// Endpoint: /api/brands
router.get('/brands', authenticate, BrandHandler.getAll);
router.post('/brands', authenticate, BrandHandler.create);

// Endpoint: /api/brands/:id
router.get('/brands/:id', authenticate, BrandHandler.getById);
router.patch('/brands/:id', authenticate, BrandHandler.update);
router.delete('/brands/:id', authenticate, BrandHandler.delete);

export default router;