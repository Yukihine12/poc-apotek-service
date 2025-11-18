import CategoryController from '../controllers/categoryController.js'; // <-- PERBAIKAN PENTING
import ResponseFormatter from '../utils/ResponseFormatter.js';

class CategoryHandler {
  static async getAll(req, res) {
    try {
      const categories = await CategoryController.getAll();
      return ResponseFormatter.success(res, 'Categories retrieved successfully', categories);
    } catch (error) {
      return ResponseFormatter.error(res, 'Failed to retrieve categories', error);
    }
  }

  static async getById(req, res) {
    try {
      const category = await CategoryController.getById(req.params.id);
      return ResponseFormatter.success(res, 'Category retrieved successfully', category);
    } catch (error) {
      if (error.message === 'Category not found') {
        return ResponseFormatter.notFound(res, error.message);
      }
      return ResponseFormatter.error(res, 'Failed to retrieve category', error);
    }
  }

  static async create(req, res) {
    try {
      const category = await CategoryController.create(req.body);
      return ResponseFormatter.success(res, 'Category created successfully', category, 201);
    } catch (error) {
      if (error.message.includes('already exists')) {
        return ResponseFormatter.conflict(res, error.message);
      }
      return ResponseFormatter.error(res, 'Failed to create category', error);
    }
  }

  static async update(req, res) {
    try {
      const category = await CategoryController.update(req.params.id, req.body);
      return ResponseFormatter.success(res, 'Category updated successfully', category);
    } catch (error) {
      if (error.message === 'Category not found') {
        return ResponseFormatter.notFound(res, error.message);
      }
      return ResponseFormatter.error(res, 'Failed to update category', error);
    }
  }

  static async delete(req, res) {
    try {
      const result = await CategoryController.delete(req.params.id);
      return ResponseFormatter.success(res, result.message);
    } catch (error) {
      if (error.message === 'Category not found') {
        return ResponseFormatter.notFound(res, error.message);
      }
      if (error.message.includes('Cannot delete')) {
        return ResponseFormatter.error(res, error.message, null, 400);
      }
      return ResponseFormatter.error(res, 'Failed to delete category', error);
    }
  }
}

export default CategoryHandler;