import express from "express";
import StockHandler from "../handlers/stockHandler.js";
import { authenticate } from "../middleware/auth.js";

const router = express.Router();

router.get("/stock", authenticate, StockHandler.getCurrentStock);
router.get("/stock/valuation", authenticate, StockHandler.getValuation);
router.get("/stock/movement", authenticate, StockHandler.getMovements);
router.post("/stock/in", authenticate, StockHandler.stockIn);
router.post("/stock/out", authenticate, StockHandler.stockOut);
router.post("/stock/adjustment", authenticate, StockHandler.adjustment);

export default router;