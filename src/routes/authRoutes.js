import express from "express";
// 1. Impor SELURUH class sebagai 'AuthHandler'
import AuthHandler from "../handlers/authHandler.js";
// import { authenticate } from '../middleware/auth.js'; // (Nanti tambahkan ini jika perlu)

const router = express.Router();

// 2. Panggil static method dari class tersebut
router.post("/auth/login", AuthHandler.login);
router.post("/auth/refresh", AuthHandler.refresh);
router.post("/auth/reset-password", AuthHandler.resetPassword);

// Rute yang butuh otentikasi
// router.get("/auth/me", authMiddleware, AuthHandler.getCurrentUser);
// router.post("/auth/change-password", authMiddleware, AuthHandler.changePassword);

export default router;