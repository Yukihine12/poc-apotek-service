import express from "express";
import { 
    getProducts, 
    getProductById, 
    createProduct, 
    updateProduct, 
    deleteProduct 
} from "../controllers/productController.js";

const router = express.Router();

router.get('/products', getProducts);          // Lihat semua
router.get('/products/:id', getProductById);   // Lihat satu
router.post('/products', createProduct);       // Tambah
router.patch('/products/:id', updateProduct);  // Edit
router.delete('/products/:id', deleteProduct); // Hapus

export default router;