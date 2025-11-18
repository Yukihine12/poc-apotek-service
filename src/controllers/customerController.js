import prisma from "../prisma.js";

class CustomerController {
    static async getAll(filters = {}) {
        const where = {};
        if (filters.search) {
        where.OR = [
            { name: { contains: filters.search, mode: 'insensitive' } },
            { phone: { contains: filters.search, mode: 'insensitive' } },
            { email: { contains: filters.search, mode: 'insensitive' } },
        ];
        }
        if (filters.status) where.status = filters.status;

        return await prisma.customer.findMany({
        where,
        orderBy: { name: 'asc' },
        });
    }

    static async getById(id) {
        const customer = await prisma.customer.findUnique({
        where: { id: parseInt(id) },
        });
        if (!customer) throw new Error('Customer not found');
        return customer;
    }

    static async create(data) {
        // Generate code
        const count = await prisma.customer.count();
        data.code = `CUST${String(count + 1).padStart(4, '0')}`;
        return await prisma.customer.create({ data });
    }

    static async update(id, data) {
        await this.getById(id);
        return await prisma.customer.update({
        where: { id: parseInt(id) },
        data,
        });
    }

    static async delete(id) {
        await this.getById(id);
        await prisma.customer.delete({ where: { id: parseInt(id) } });
        return { message: 'Customer deleted' };
    }

    static async updateStatus(id, status) {
        await this.getById(id);
        return await prisma.customer.update({
        where: { id: parseInt(id) },
        data: { status },
        });
    }

    static async getSalesHistory(id, filters = {}) {
        const { startDate, endDate } = filters;
        const where = { customerId: parseInt(id) };

        if (startDate && endDate) {
        where.saleDate = {
            gte: new Date(startDate),
            lte: new Date(endDate),
        };
        }

        return await prisma.sale.findMany({
        where,
        orderBy: { saleDate: 'desc' },
        include: { items: { include: { product: true } } },
        });
    }
}

export default CustomerController;
