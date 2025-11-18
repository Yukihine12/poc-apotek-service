// File: src/routes/saleRoutes.js
import express from "express";
import SaleHandler from "../handlers/saleHandler.js";
import { authenticate } from "../middleware/auth.js"; // Pastikan middleware ini ada

const router = express.Router();
// 1. Laporan / List Penjualan
router.get("/sales", authenticate, SaleHandler.getAll);             // GET /api/sales
router.get("/sales/retail", authenticate, SaleHandler.getAllRetail); // GET /api/sales/retail
router.get("/sales/invoice", authenticate, SaleHandler.getAllInvoice); // GET /api/sales/invoice

// 2. Buat Transaksi Baru
router.post("/sales/retail", authenticate, SaleHandler.createRetail);   // POST /api/sales/retail
router.post("/sales/invoice", authenticate, SaleHandler.createInvoice); // POST /api/sales/invoice

// 3. Detail Penjualan
router.get("/sales/:id", authenticate, SaleHandler.getById); // GET /api/sales/1

// 4. Aksi pada Penjualan Tertentu
router.post("/sales/:id/pay", authenticate, SaleHandler.payInvoice); // POST /api/sales/1/pay (Bayar Invoice)
router.post("/sales/:id/return", authenticate, SaleHandler.createReturn); // POST /api/sales/1/return (Retur Barang)
router.get("/sales/:id/returns", authenticate, SaleHandler.getReturns); // GET /api/sales/1/returns (Lihat Daftar Retur)

export default router;