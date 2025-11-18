import prisma from '../prisma.js';

class CategoryController {
    static async getAll() {
        return await prisma.category.findMany({
        orderBy: { name: 'asc' },
        include: {
            _count: {
            select: { products: true },
            },
        },
        });
    }

    static async getById(id) {
        const category = await prisma.category.findUnique({
        where: { id: parseInt(id) },
        include: {
            products: { take: 10 },
        },
        });
        if (!category) throw new Error('Category not found');
        return category;
    }

    static async create(data) {
        // Check duplicate
        const existing = await prisma.category.findFirst({
        where: { name: data.name },
        });
        if (existing) throw new Error('Category already exists');

        return await prisma.category.create({ data });
    }

    static async update(id, data) {
        await this.getById(id);
        return await prisma.category.update({
        where: { id: parseInt(id) },
        data,
        });
    }

    static async delete(id) {
        await this.getById(id);
        const productCount = await prisma.product.count({
        where: { categoryId: parseInt(id) },
        });
        if (productCount > 0) {
        throw new Error('Cannot delete category with products');
        }
        await prisma.category.delete({ where: { id: parseInt(id) } });
        return { message: 'Category deleted' };
    }
}

export default CategoryController;