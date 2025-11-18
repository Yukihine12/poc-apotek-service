import express from "express";
import ProductHandler from "../handlers/productHandler.js";
import { authenticate } from "../middleware/auth.js";

const router = express.Router();

// Laporan
router.get("/products/search", authenticate, ProductHandler.searchProducts);
router.get("/products/reports/low-stock", authenticate, ProductHandler.getLowStockProducts);
router.get("/products/reports/expired", authenticate, ProductHandler.getExpiredProducts);

// CRUD
router.get("/products", authenticate, ProductHandler.getProducts);
router.get("/products/:id", authenticate, ProductHandler.getProductById);
router.post('/products', authenticate, ProductHandler.createProduct);
router.patch("/products/:id", authenticate, ProductHandler.updateProduct);
router.delete("/products/:id", authenticate, ProductHandler.deleteProduct);

// Sub-rute
router.get("/products/:id/movements", authenticate, ProductHandler.getProductMovements);

export default router;