import PurchaseController from '../controllers/purchaseController.js';
import ResponseFormatter from '../utils/ResponseFormatter.js';

class PurchaseHandler {
    static async getAll(req, res) {
        try {
        const { purchases, pagination } = await PurchaseController.getAll(req.query);
        return ResponseFormatter.successWithPagination(
            res,
            'Purchases retrieved successfully',
            purchases,
            pagination
        );
        } catch (error) {
        return ResponseFormatter.error(res, 'Failed to retrieve purchases', error);
        }
    }

    static async getById(req, res) {
        try {
        const purchase = await PurchaseController.getById(req.params.id);
        return ResponseFormatter.success(
            res,
            'Purchase retrieved successfully',
            purchase
        );
        } catch (error) {
        if (error.message === 'Purchase not found') {
            return ResponseFormatter.notFound(res, error.message);
        }
        return ResponseFormatter.error(res, 'Failed to retrieve purchase', error);
        }
    }

    static async create(req, res) {
        try {
        const purchase = await PurchaseController.create(req.body, req.user.id);
        return ResponseFormatter.success(
            res,
            'Purchase created successfully',
            purchase,
            201
        );
        } catch (error) {
        return ResponseFormatter.error(res, 'Failed to create purchase', error);
        }
    }

    static async update(req, res) {
        try {
        const purchase = await PurchaseController.update(req.params.id, req.body);
        return ResponseFormatter.success(
            res,
            'Purchase updated successfully',
            purchase
        );
        } catch (error) {
        if (error.message === 'Purchase not found') {
            return ResponseFormatter.notFound(res, error.message);
        }
        if (error.message.includes('Only draft')) {
            return ResponseFormatter.error(res, error.message, null, 400);
        }
        return ResponseFormatter.error(res, 'Failed to update purchase', error);
        }
    }

    static async delete(req, res) {
        try {
        const result = await PurchaseController.delete(req.params.id);
        return ResponseFormatter.success(res, result.message);
        } catch (error) {
        if (error.message === 'Purchase not found') {
            return ResponseFormatter.notFound(res, error.message);
        }
        if (error.message.includes('Only draft')) {
            return ResponseFormatter.error(res, error.message, null, 400);
        }
        return ResponseFormatter.error(res, 'Failed to delete purchase', error);
        }
    }

    static async process(req, res) {
        try {
        const purchase = await PurchaseController.process(req.params.id);
        return ResponseFormatter.success(res, 'Purchase processed successfully', purchase);
        } catch (error) {
        if (error.message === 'Purchase not found') {
            return ResponseFormatter.notFound(res, error.message);
        }
        return ResponseFormatter.error(res, error.message, error, 400);
        }
    }

    static async pay(req, res) {
        try {
        const purchase = await PurchaseController.pay(
            req.params.id,
            req.body,
            req.user.id
        );
        return ResponseFormatter.success(res, 'Purchase paid successfully', purchase);
        } catch (error) {
        if (error.message === 'Purchase not found') {
            return ResponseFormatter.notFound(res, error.message);
        }
        return ResponseFormatter.error(res, error.message, error, 400);
        }
    }

    static async markAsDebt(req, res) {
        try {
        const purchase = await PurchaseController.markAsDebt(
            req.params.id,
            req.body.dueDate
        );
        return ResponseFormatter.success(
            res,
            'Purchase marked as debt successfully',
            purchase
        );
        } catch (error) {
        if (error.message === 'Purchase not found') {
            return ResponseFormatter.notFound(res, error.message);
        }
        return ResponseFormatter.error(res, error.message, error, 400);
        }
    }

    static async receiveGoods(req, res) {
        try {
        const purchase = await PurchaseController.receiveGoods(
            req.params.id,
            req.body.items,
            req.user.id
        );
        return ResponseFormatter.success(
            res,
            'Goods received successfully',
            purchase
        );
        } catch (error) {
        if (error.message === 'Purchase not found') {
            return ResponseFormatter.notFound(res, error.message);
        }
        return ResponseFormatter.error(res, error.message, error, 400);
        }
    }

    static async payDebt(req, res) {
        try {
        const result = await PurchaseController.payDebt(
            req.params.id,
            req.body,
            req.user.id
        );
        return ResponseFormatter.success(res, result.message, {
            remaining: result.remaining,
        });
        } catch (error) {
        if (error.message === 'Purchase not found') {
            return ResponseFormatter.notFound(res, error.message);
        }
        return ResponseFormatter.error(res, error.message, error, 400);
        }
    }

    static async cancel(req, res) {
        try {
        const purchase = await PurchaseController.cancel(req.params.id);
        return ResponseFormatter.success(
            res,
            'Purchase cancelled successfully',
            purchase
        );
        } catch (error) {
        if (error.message === 'Purchase not found') {
            return ResponseFormatter.notFound(res, error.message);
        }
        return ResponseFormatter.error(res, error.message, error, 400);
        }
    }

    static async getRecap(req, res) {
        try {
        const { supplierId, startDate, endDate } = req.query;

        if (!supplierId || !startDate || !endDate) {
            return ResponseFormatter.validationError(res, [
            { field: 'supplierId', message: 'Supplier ID is required' },
            { field: 'startDate', message: 'Start date is required' },
            { field: 'endDate', message: 'End date is required' },
            ]);
        }

        const recap = await PurchaseController.getRecap(supplierId, startDate, endDate);
        return ResponseFormatter.success(res, 'Purchase recap retrieved', recap);
        } catch (error) {
        return ResponseFormatter.error(res, 'Failed to get purchase recap', error);
        }
    }

    static async getWithDebt(req, res) {
        try {
        const purchases = await PurchaseController.getWithDebt();
        return ResponseFormatter.success(
            res,
            'Purchases with debt retrieved',
            purchases
        );
        } catch (error) {
        return ResponseFormatter.error(
            res,
            'Failed to retrieve purchases with debt',
            error
        );
        }
    }

    static async printInvoice(req, res) {
        try {
        const purchase = await PurchaseController.getById(req.params.id);
        // Di sini bisa integrate dengan PDF generator
        return ResponseFormatter.success(res, 'Invoice ready to print', purchase);
        } catch (error) {
        if (error.message === 'Purchase not found') {
            return ResponseFormatter.notFound(res, error.message);
        }
        return ResponseFormatter.error(res, 'Failed to print invoice', error);
        }
    }
}

export default PurchaseHandler;