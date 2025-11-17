import prisma from "../prisma.js";

// 1. GET: Ambil Semua Produk
export const getProducts = async (req, res) => {
    try {
        const response = await prisma.product.findMany();
        res.status(200).json(response);
    } catch (error) {
        res.status(500).json({ msg: error.message });
    }
};

// 2. GET: Ambil Satu Produk by ID
export const getProductById = async (req, res) => {
    try {
        const response = await prisma.product.findUnique({
            where: {
                id: parseInt(req.params.id)
            }
        });
        res.status(200).json(response);
    } catch (error) {
        res.status(404).json({ msg: "Produk tidak ditemukan" });
    }
};

// 3. POST: Tambah Produk Baru
export const createProduct = async (req, res) => {
    const { sku, name, price, stock } = req.body;
    try {
        const product = await prisma.product.create({
            data: {
                sku,
                name,
                price: parseFloat(price), // Pastikan jadi angka
                stock: parseInt(stock)
            }
        });
        res.status(201).json({ msg: "Produk Berhasil Disimpan", data: product });
    } catch (error) {
        res.status(400).json({ msg: error.message });
    }
};

// 4. PATCH: Update Produk
export const updateProduct = async (req, res) => {
    const { name, price, stock } = req.body;
    try {
        const product = await prisma.product.update({
            where: {
                id: parseInt(req.params.id)
            },
            data: {
                name,
                price: parseFloat(price),
                stock: parseInt(stock)
            }
        });
        res.status(200).json({ msg: "Produk Berhasil Diupdate", data: product });
    } catch (error) {
        res.status(400).json({ msg: "Gagal Update Produk" });
    }
};

// 5. DELETE: Hapus Produk
export const deleteProduct = async (req, res) => {
    try {
        await prisma.product.delete({
            where: {
                id: parseInt(req.params.id)
            }
        });
        res.status(200).json({ msg: "Produk Dihapus" });
    } catch (error) {
        res.status(400).json({ msg: "Gagal Hapus Produk" });
    }
};