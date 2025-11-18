import CustomerController from '../controllers/customerController.js';
import ResponseFormatter from '../utils/ResponseFormatter.js';

class CustomerHandler {
    static async getAll(req, res) {
        try {
        const customers = await CustomerController.getAll(req.query);
        return ResponseFormatter.success(res, 'Customers retrieved', customers);
        } catch (error) {
        return ResponseFormatter.error(res, 'Failed to retrieve customers', error);
        }
    }

    static async getById(req, res) {
        try {
        const customer = await CustomerController.getById(req.params.id);
        return ResponseFormatter.success(res, 'Customer retrieved', customer);
        } catch (error) {
        if (error.message === 'Customer not found') {
            return ResponseFormatter.notFound(res, error.message);
        }
        return ResponseFormatter.error(res, 'Failed to retrieve customer', error);
        }
    }

    static async create(req, res) {
        try {
        const customer = await CustomerController.create(req.body);
        return ResponseFormatter.success(res, 'Customer created', customer, 201);
        } catch (error) {
        return ResponseFormatter.error(res, 'Failed to create customer', error);
        }
    }

    static async update(req, res) {
        try {
        const customer = await CustomerController.update(req.params.id, req.body);
        return ResponseFormatter.success(res, 'Customer updated', customer);
        } catch (error) {
        if (error.message === 'Customer not found') {
            return ResponseFormatter.notFound(res, error.message);
        }
        return ResponseFormatter.error(res, 'Failed to update customer', error);
        }
    }

    static async delete(req, res) {
        try {
        const result = await CustomerController.delete(req.params.id);
        return ResponseFormatter.success(res, result.message);
        } catch (error) {
        if (error.message === 'Customer not found') {
            return ResponseFormatter.notFound(res, error.message);
        }
        return ResponseFormatter.error(res, 'Failed to delete customer', error);
        }
    }
    
    static async updateStatus(req, res) {
        try {
        const customer = await CustomerController.updateStatus(req.params.id, req.body.status);
        return ResponseFormatter.success(res, 'Customer status updated', customer);
        } catch (error) {
        return ResponseFormatter.error(res, 'Failed to update status', error, 400);
        }
    }

    static async getSalesHistory(req, res) {
        try {
        const history = await CustomerController.getSalesHistory(req.params.id, req.query);
        return ResponseFormatter.success(res, 'Sales history retrieved', history);
        } catch (error) {
        return ResponseFormatter.error(res, 'Failed to get sales history', error);
        }
    }
}

export default CustomerHandler;