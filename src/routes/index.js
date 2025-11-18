import express from "express";
import authRoutes from "./authRoutes.js";
import productRoutes from "./productRoutes.js";
import categoryRoutes from "./categoryRoutes.js";
import brandRoutes from "./brandRoutes.js";
import purchaseRoutes from "./purchaseRoutes.js";
import saleRoutes from "./saleRoutes.js";
import stockRoutes from "./stockRoutes.js";
import customerRoutes from "./customerRoutes.js";
import supplierRoutes from "./supplierRoutes.js";

const router = express.Router();

// Gabungkan semua router di sini
router.use(authRoutes);
router.use(productRoutes);
router.use(categoryRoutes);
router.use(brandRoutes);
router.use(purchaseRoutes);
router.use(saleRoutes);
router.use(stockRoutes);
router.use(customerRoutes);
router.use(supplierRoutes);

export default router;