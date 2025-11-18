import express from "express";
import CategoryHandler from "../handlers/categoryHandler.js";

const router = express.Router();

// Panggil fungsi DARI DALAM koper (CategoryHandler.namaFungsi)
router.get("/categories", CategoryHandler.getAll); 
router.get("/categories/:id", CategoryHandler.getById); 
router.post("/categories", CategoryHandler.create); 
router.patch("/categories/:id", CategoryHandler.update); 
router.delete("/categories/:id", CategoryHandler.delete); 

export default router;