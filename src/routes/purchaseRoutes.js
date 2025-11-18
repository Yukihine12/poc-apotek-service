import express from "express";
import PurchaseHandler from "../handlers/purchaseHandler.js";
import { authenticate } from "../middleware/auth.js"; // Pastikan middleware ini ada

const router = express.Router();

// --- CRUD Dasar ---
// GET /api/purchases -> Panggil .getAll
router.get("/purchases", authenticate, PurchaseHandler.getAll);

// GET /api/purchases/:id -> Panggil .getById
router.get("/purchases/:id", authenticate, PurchaseHandler.getById);

// POST /api/purchases -> Panggil .create
router.post("/purchases", authenticate, PurchaseHandler.create);

// PATCH /api/purchases/:id -> Panggil .update
router.patch("/purchases/:id", authenticate, PurchaseHandler.update);

// DELETE /api/purchases/:id -> Panggil .delete
router.delete("/purchases/:id", authenticate, PurchaseHandler.delete);


// --- Rute Transaksi Pembelian (Sesuai Handler Anda) ---

// POST /api/purchases/:id/process -> Panggil .process
router.post("/purchases/:id/process", authenticate, PurchaseHandler.process);

// POST /api/purchases/:id/pay -> Panggil .pay
router.post("/purchases/:id/pay", authenticate, PurchaseHandler.pay);

// POST /api/purchases/:id/debt -> Panggil .markAsDebt
router.post("/purchases/:id/debt", authenticate, PurchaseHandler.markAsDebt);

// POST /api/purchases/:id/receive -> Panggil .receiveGoods
router.post("/purchases/:id/receive", authenticate, PurchaseHandler.receiveGoods);

// POST /api/purchases/:id/pay-debt -> Panggil .payDebt
router.post("/purchases/:id/pay-debt", authenticate, PurchaseHandler.payDebt);

// POST /api/purchases/:id/cancel -> Panggil .cancel
router.post("/purchases/:id/cancel", authenticate, PurchaseHandler.cancel);

// GET /api/purchases/reports/recap -> Panggil .getRecap
// (Taruh di atas /:id agar tidak tertukar)
router.get("/purchases/reports/recap", authenticate, PurchaseHandler.getRecap);

// GET /api/purchases/reports/debt -> Panggil .getWithDebt
router.get("/purchases/reports/debt", authenticate, PurchaseHandler.getWithDebt);

export default router;