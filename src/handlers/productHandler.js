import ProductController from '../controllers/productController.js';
import ResponseFormatter from '../utils/ResponseFormatter.js';

class ProductHandler {
    static async getProducts(req, res) {
        try {
            const { products, pagination } = await ProductController.getAll(req.query);
            res.status(200).json({ data: products, pagination: pagination });
        } catch (error) {
            res.status(500).json({ msg: error.message });
        }
    }

    static async getProductById(req, res) {
        try {
            const product = await ProductController.getById(req.params.id);
            res.status(200).json(product);
        } catch (error) {
            res.status(404).json({ msg: error.message });
        }
    }

    static async createProduct(req, res) {
        try {
            const product = await ProductController.create(req.body);
            res.status(201).json({ msg: "Produk Berhasil Disimpan", data: product });
        } catch (error) {
            res.status(400).json({ msg: error.message });
        }
    }

    static async updateProduct(req, res) {
        try {
            const product = await ProductController.update(req.params.id, req.body);
            res.status(200).json({ msg: "Produk Berhasil Diupdate", data: product });
        } catch (error) {
            res.status(400).json({ msg: error.message });
        }
    }

    static async deleteProduct(req, res) {
        try {
            const response = await ProductController.delete(req.params.id);
            res.status(200).json(response);
        } catch (error) {
            res.status(400).json({ msg: error.message });
        }
    }

    static async searchProducts(req, res) {
        try {
            const keyword = req.query.q;
            if (!keyword) {
                return res.status(400).json({ msg: "Search keyword 'q' is required" });
            }
            const products = await ProductController.search(keyword);
            res.status(200).json(products);
        } catch (error) {
            res.status(500).json({ msg: error.message });
        }
    }

    static async getLowStockProducts(req, res) {
        try {
            const products = await ProductController.getLowStock();
            res.status(200).json(products);
        } catch (error) {
            res.status(500).json({ msg: error.message });
        }
    }

    static async getExpiredProducts(req, res) {
        try {
            const products = await ProductController.getExpired(req.query.days);
            res.status(200).json(products);
        } catch (error) {
            res.status(500).json({ msg: error.message });
        }
    }

    static async getProductMovements(req, res) {
        try {
            const { movements, pagination } = await ProductController.getStockMovements(req.params.id, req.query);
            res.status(200).json({ data: movements, pagination: pagination });
        } catch (error) {
            res.status(500).json({ msg: error.message });
        }
    }
}

export default ProductHandler;