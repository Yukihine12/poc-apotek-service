import * as productLogic from "../controllers/productController.js";

// 1. GET: Ambil Semua Produk
export const getProducts = async (req, res) => {
    try {
        const response = await productLogic.getAllProductsLogic();
        res.status(200).json(response);
    } catch (error) {
        res.status(500).json({ msg: error.message });
    }
};

// 2. GET: Ambil Satu Produk by ID
export const getProductById = async (req, res) => {
    try {
        const response = await productLogic.getProductByIdLogic(req.params.id);
        
        // Penting: Cek jika produknya null (tidak ketemu)
        if (!response) {
            return res.status(404).json({ msg: "Produk tidak ditemukan" });
        }
        
        res.status(200).json(response);
    } catch (error) {
        // Error 500 ini untuk jika ID tidak valid, atau database error
        res.status(500).json({ msg: error.message });
    }
};

// 3. POST: Tambah Produk Baru
export const createProduct = async (req, res) => {
    try {
        const product = await productLogic.createProductLogic(req.body);
        res.status(201).json({ msg: "Produk Berhasil Disimpan", data: product });
    } catch (error) {
        res.status(400).json({ msg: error.message });
    }
};

// 4. PATCH: Update Produk
export const updateProduct = async (req, res) => {
    try {
        const product = await productLogic.updateProductLogic(req.params.id, req.body);
        res.status(200).json({ msg: "Produk Berhasil Diupdate", data: product });
    } catch (error) {
        // Error 400 jika gagal (misal: ID tidak ada, atau data tidak valid)
        res.status(400).json({ msg: "Gagal Update Produk", error: error.message });
    }
};

// 5. DELETE: Hapus Produk
export const deleteProduct = async (req, res) => {
    try {
        await productLogic.deleteProductLogic(req.params.id);
        res.status(200).json({ msg: "Produk Dihapus" });
    } catch (error) {
        // Error 400 jika gagal (misal: ID tidak ada)
        res.status(400).json({ msg: "Gagal Hapus Produk", error: error.message });
    }
};