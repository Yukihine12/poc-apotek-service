import prisma from "../prisma.js";

class SupplierController {
    static async getAll(filters = {}) {
        const where = {};
        if (filters.search) {
            where.OR = [
                { name: { contains: filters.search, mode: 'insensitive' } },
                { phone: { contains: filters.search, mode: 'insensitive' } },
                { code: { contains: filters.search, mode: 'insensitive' } },
            ];
        }

        return await prisma.supplier.findMany({
            where,
            orderBy: { name: 'asc' },
        });
    }

    static async getById(id) {
        const supplier = await prisma.supplier.findUnique({
            where: { id: parseInt(id) },
        });
        if (!supplier) throw new Error('Supplier not found');
        return supplier;
    }

    static async create(data) {
        // Opsional: Cek kode unik
        if (data.code) {
            const existing = await prisma.supplier.findUnique({ where: { code: data.code } });
            if (existing) throw new Error('Supplier code already exists');
        }
        return await prisma.supplier.create({ data });
    }

    static async update(id, data) {
        await this.getById(id);
        return await prisma.supplier.update({
            where: { id: parseInt(id) },
            data,
        });
    }

    static async delete(id) {
        await this.getById(id);
        // Cek relasi sebelum hapus (opsional)
        await prisma.supplier.delete({ where: { id: parseInt(id) } });
        return { message: 'Supplier deleted' };
    }

    static async getPurchaseHistory(id, filters = {}) {
        const { startDate, endDate } = filters;
        const where = { supplierId: parseInt(id) };

        if (startDate && endDate) {
            where.purchaseDate = { // Pastikan field ini ada di tabel Purchase nanti
                gte: new Date(startDate),
                lte: new Date(endDate),
            };
        }

        // Note: Tabel Purchase harus ada dulu
        // return await prisma.purchase.findMany({ ... });
        return []; // Placeholder sampai modul Purchase siap
    }
}
export default SupplierController;