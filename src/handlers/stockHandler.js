import StockController from '../controllers/stockController.js'; // <-- PERBAIKAN PENTING
import ResponseFormatter from '../utils/ResponseFormatter.js';

class StockHandler {
  static async getCurrentStock(req, res) {
    try {
      const stock = await StockController.getCurrentStock(req.query);
      return ResponseFormatter.success(res, 'Current stock retrieved successfully', stock);
    } catch (error) {
      return ResponseFormatter.error(res, 'Failed to retrieve stock', error);
    }
  }

  static async getValuation(req, res) {
    try {
      const valuation = await StockController.getValuation();
      return ResponseFormatter.success(res, 'Stock valuation retrieved successfully', valuation);
    } catch (error) {
      return ResponseFormatter.error(res, 'Failed to retrieve valuation', error);
    }
  }

  static async stockIn(req, res) {
    try {
      const movements = await StockController.stockIn(req.body, req.user.id);
      return ResponseFormatter.success(res, 'Stock in recorded successfully', movements, 201);
    } catch (error) {
      return ResponseFormatter.error(res, 'Failed to record stock in', error);
    }
  }

  static async stockOut(req, res) {
    try {
      const movements = await StockController.stockOut(req.body, req.user.id);
      return ResponseFormatter.success(res, 'Stock out recorded successfully', movements, 201);
    } catch (error) {
      return ResponseFormatter.error(res, error.message, error, 400);
    }
  }

  static async adjustment(req, res) {
    try {
      const { productId, newStock, notes } = req.body;

      if (!productId || newStock === undefined) {
        return ResponseFormatter.validationError(res, [
          { field: 'productId', message: 'Product ID is required' },
          { field: 'newStock', message: 'New stock is required' },
        ]);
      }

      const product = await StockController.adjustment(productId, newStock, req.user.id, notes);
      return ResponseFormatter.success(res, 'Stock adjusted successfully', product);
    } catch (error) {
      return ResponseFormatter.error(res, 'Failed to adjust stock', error);
    }
  }

  static async getMovements(req, res) {
    try {
      // Implementation untuk get all movements
      return ResponseFormatter.success(res, 'Movements retrieved', []);
    } catch (error) {
      return ResponseFormatter.error(res, 'Failed to retrieve movements', error);
    }
  }
}

export default StockHandler;