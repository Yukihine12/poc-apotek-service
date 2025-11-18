import prisma from '../prisma.js';

class BrandController {
    static async getAll() {
        return await prisma.brand.findMany({
        orderBy: { name: 'asc' },
        include: {
            _count: { select: { products: true } },
        },
        });
    }

    static async getById(id) {
        const brand = await prisma.brand.findUnique({
        where: { id: parseInt(id) },
        });
        if (!brand) throw new Error('Brand not found');
        return brand;
    }

    static async create(data) {
        const existing = await prisma.brand.findFirst({
        where: { name: data.name },
        });
        if (existing) throw new Error('Brand already exists');
        return await prisma.brand.create({ data });
    }

    static async update(id, data) {
        await this.getById(id);
        return await prisma.brand.update({
        where: { id: parseInt(id) },
        data,
        });
    }

    static async delete(id) {
        await this.getById(id);
        const productCount = await prisma.product.count({
        where: { brandId: parseInt(id) },
        });
        if (productCount > 0) {
        throw new Error('Cannot delete brand with products');
        }
        await prisma.brand.delete({ where: { id: parseInt(id) } });
        return { message: 'Brand deleted' };
    }
}
export default BrandController;