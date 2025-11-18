// src/handlers/brandHandler.js
import BrandController from '../controllers/brandController.js';
import ResponseFormatter from '../utils/ResponseFormatter.js';

class BrandHandler {
    static async getAll(req, res) {
        try {
        const brands = await BrandController.getAll();
        return ResponseFormatter.success(res, 'Brands retrieved successfully', brands);
        } catch (error) {
        return ResponseFormatter.error(res, 'Failed to retrieve brands', error);
        }
    }

    static async getById(req, res) {
        try {
        const brand = await BrandController.getById(req.params.id);
        return ResponseFormatter.success(res, 'Brand retrieved successfully', brand);
        } catch (error) {
        if (error.message === 'Brand not found') {
            return ResponseFormatter.notFound(res, error.message);
        }
        return ResponseFormatter.error(res, 'Failed to retrieve brand', error);
        }
    }

    static async create(req, res) {
        try {
        const brand = await BrandController.create(req.body);
        return ResponseFormatter.success(res, 'Brand created successfully', brand, 201);
        } catch (error) {
        if (error.message.includes('already exists')) {
            return ResponseFormatter.conflict(res, error.message);
        }
        return ResponseFormatter.error(res, 'Failed to create brand', error);
        }
    }

    static async update(req, res) {
        try {
        const brand = await BrandController.update(req.params.id, req.body);
        return ResponseFormatter.success(res, 'Brand updated successfully', brand);
        } catch (error) {
        if (error.message === 'Brand not found') {
            return ResponseFormatter.notFound(res, error.message);
        }
        return ResponseFormatter.error(res, 'Failed to update brand', error);
        }
    }

    static async delete(req, res) {
        try {
        const result = await BrandController.delete(req.params.id);
        return ResponseFormatter.success(res, result.message);
        } catch (error) {
        if (error.message === 'Brand not found') {
            return ResponseFormatter.notFound(res, error.message);
        }
        if (error.message.includes('Cannot delete')) {
            return ResponseFormatter.error(res, error.message, null, 400);
        }
        return ResponseFormatter.error(res, 'Failed to delete brand', error);
        }
    }
}

export default BrandHandler;