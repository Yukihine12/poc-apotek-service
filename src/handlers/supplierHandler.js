import SupplierController from '../controllers/supplierController.js';
import ResponseFormatter from '../utils/ResponseFormatter.js';

class SupplierHandler {
    static async getAll(req, res) {
        try {
        const suppliers = await SupplierController.getAll(req.query);
        return ResponseFormatter.success(res, 'Suppliers retrieved', suppliers);
        } catch (error) {
        return ResponseFormatter.error(res, 'Failed to retrieve suppliers', error);
        }
    }

    static async getById(req, res) {
        try {
        const supplier = await SupplierController.getById(req.params.id);
        return ResponseFormatter.success(res, 'Supplier retrieved', supplier);
        } catch (error) {
        if (error.message === 'Supplier not found') {
            return ResponseFormatter.notFound(res, error.message);
        }
        return ResponseFormatter.error(res, 'Failed to retrieve supplier', error);
        }
    }

    static async create(req, res) {
        try {
        const supplier = await SupplierController.create(req.body);
        return ResponseFormatter.success(res, 'Supplier created', supplier, 201);
        } catch (error) {
        return ResponseFormatter.error(res, 'Failed to create supplier', error);
        }
    }

    static async update(req, res) {
        try {
        const supplier = await SupplierController.update(req.params.id, req.body);
        return ResponseFormatter.success(res, 'Supplier updated', supplier);
        } catch (error) {
        if (error.message === 'Supplier not found') {
            return ResponseFormatter.notFound(res, error.message);
        }
        return ResponseFormatter.error(res, 'Failed to update supplier', error);
        }
    }

    static async delete(req, res) {
        try {
        const result = await SupplierController.delete(req.params.id);
        return ResponseFormatter.success(res, result.message);
        } catch (error) {
        if (error.message === 'Supplier not found') {
            return ResponseFormatter.notFound(res, error.message);
        }
        return ResponseFormatter.error(res, 'Failed to delete supplier', error);
        }
    }

    static async getPurchaseHistory(req, res) {
        try {
        const history = await SupplierController.getPurchaseHistory(req.params.id, req.query);
        return ResponseFormatter.success(res, 'Purchase history retrieved', history);
        } catch (error) {
        return ResponseFormatter.error(res, 'Failed to get purchase history', error);
        }
    }
}

export default SupplierHandler;