import SaleController from '../controllers/saleController.js'; // <-- PERBAIKAN PENTING
import ResponseFormatter from '../utils/ResponseFormatter.js';

class SaleHandler {
    static async getAll(req, res) {
        try {
        const sales = await SaleController.getAll(req.query);
        return ResponseFormatter.success(res, 'Sales retrieved successfully', sales);
    } catch (error) {
        return ResponseFormatter.error(res, 'Failed to retrieve sales', error);
    }
    }

  static async getAllRetail(req, res) {
    try {
      req.query.saleType = 'retail';
      const sales = await SaleController.getAll(req.query);
      return ResponseFormatter.success(res, 'Retail sales retrieved successfully', sales);
    } catch (error) {
      return ResponseFormatter.error(res, 'Failed to retrieve retail sales', error);
    }
  }

  static async getAllInvoice(req, res) {
    try {
      req.query.saleType = 'invoice';
      const sales = await SaleController.getAll(req.query);
      return ResponseFormatter.success(res, 'Invoice sales retrieved successfully', sales);
    } catch (error) {
      return ResponseFormatter.error(res, 'Failed to retrieve invoice sales', error);
    }
  }

  static async getById(req, res) {
    try {
      const sale = await SaleController.getById(req.params.id);
      return ResponseFormatter.success(res, 'Sale retrieved successfully', sale);
    } catch (error) {
      if (error.message === 'Sale not found') {
        return ResponseFormatter.notFound(res, error.message);
      }
      return ResponseFormatter.error(res, 'Failed to retrieve sale', error);
    }
  }

  static async createRetail(req, res) {
    try {
      const sale = await SaleController.createRetail(req.body, req.user.id);
      return ResponseFormatter.success(res, 'Retail sale created successfully', sale, 201);
    } catch (error) {
      return ResponseFormatter.error(res, 'Failed to create retail sale', error);
    }
  }

  static async createInvoice(req, res) {
    try {
      const sale = await SaleController.createInvoice(req.body, req.user.id);
      return ResponseFormatter.success(res, 'Invoice created successfully', sale, 201);
    } catch (error) {
      return ResponseFormatter.error(res, 'Failed to create invoice', error);
    }
  }

  static async payInvoice(req, res) {
    try {
      const sale = await SaleController.payInvoice(req.params.id, req.body);
      return ResponseFormatter.success(res, 'Invoice paid successfully', sale);
    } catch (error) {
      if (error.message === 'Sale not found') {
        return ResponseFormatter.notFound(res, error.message);
      }
      return ResponseFormatter.error(res, error.message, error, 400);
    }
  }

  static async createReturn(req, res) {
    try {
      const saleReturn = await SaleController.createReturn(req.params.id, req.body.items, req.user.id);
      return ResponseFormatter.success(res, 'Return created successfully', saleReturn, 201);
    } catch (error) {
      if (error.message === 'Sale not found') {
        return ResponseFormatter.notFound(res, error.message);
      }
      return ResponseFormatter.error(res, 'Failed to create return', error);
    }
  }

  static async getReturns(req, res) {
    try {
      const sale = await SaleController.getById(req.params.id);
      return ResponseFormatter.success(res, 'Returns retrieved successfully', sale.returns);
    } catch (error) {
      if (error.message === 'Sale not found') {
        return ResponseFormatter.notFound(res, error.message);
      }
      return ResponseFormatter.error(res, 'Failed to retrieve returns', error);
    }
  }
}

export default SaleHandler;