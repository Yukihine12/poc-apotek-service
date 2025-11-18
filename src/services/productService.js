import { ProductRepository } from '../repositories/productRepository.js';
import { CategoryRepository } from '../repositories/categoryRepository.js';
import { BrandRepository } from '../repositories/brandRepository.js';
import { NotFoundError, ConflictError, BadRequestError } from '../utils/errors.js';
import { helpers } from '../utils/helpers.js';
import prisma from '../config/database.js';

export class ProductService {
    constructor() {
        this.productRepo = new ProductRepository();
        this.categoryRepo = new CategoryRepository();
        this.brandRepo = new BrandRepository();
    }

    async getProducts(filters) {
        const { page, pageSize, skip, take } = helpers.getPagination(
            filters.page,
            filters.pageSize
        );

        const { products, total } = await this.productRepo.findAll({
            skip,
            take,
            search: filters.search,
            categoryId: filters.categoryId,
            brandId: filters.brandId,
            lowStock: filters.lowStock
        });

        return {
            products,
            pagination: { page, pageSize, total }
        };
    }

    async getProductById(id) {
        const product = await this.productRepo.findById(id);
        
        if (!product) {
            throw new NotFoundError('Product');
        }

        // Calculate stock status
        product.stockStatus = this.getStockStatus(product);

        return product;
    }

    async getProductBySku(sku) {
        const product = await this.productRepo.findBySku(sku);
        
        if (!product) {
            throw new NotFoundError('Product');
        }

        return product;
    }

    async getProductByBarcode(barcode) {
        const product = await this.productRepo.findByBarcode(barcode);
        
        if (!product) {
            throw new NotFoundError('Product');
        }

        return product;
    }

    async createProduct(data) {
        // Validate category if provided
        if (data.categoryId) {
            const category = await this.categoryRepo.findById(data.categoryId);
            if (!category) {
                throw new NotFoundError('Category');
            }
        }

        // Validate brand if provided
        if (data.brandId) {
            const brand = await this.brandRepo.findById(data.brandId);
            if (!brand) {
                throw new NotFoundError('Brand');
            }
        }

        // Check SKU uniqueness
        const existingSku = await this.productRepo.findBySku(data.sku);
        if (existingSku) {
            throw new ConflictError('SKU sudah digunakan');
        }

        // Check Barcode uniqueness if provided
        if (data.barcode) {
            const existingBarcode = await this.productRepo.findByBarcode(data.barcode);
            if (existingBarcode) {
                throw new ConflictError('Barcode sudah digunakan');
            }
        }

        // Validate sell price >= buy price
        if (parseFloat(data.sellPrice) < parseFloat(data.buyPrice)) {
            throw new BadRequestError('Harga jual tidak boleh lebih kecil dari harga beli');
        }

        // Create product with initial stock movement if stock > 0
        return await prisma.$transaction(async (tx) => {
            const product = await tx.product.create({
                data,
                include: {
                    category: true,
                    brand: true
                }
            });

            // Create initial stock movement if stock > 0
            if (data.stock > 0) {
                await tx.stockMovement.create({
                    data: {
                        productId: product.id,
                        movementType: 'in',
                        quantity: data.stock,
                        stockBefore: 0,
                        stockAfter: data.stock,
                        reference: 'Initial Stock',
                        notes: 'Stok awal produk',
                        userId: data.userId || 1
                    }
                });
            }

            return product;
        });
    }

    async updateProduct(id, data) {
        const existingProduct = await this.productRepo.findById(id);
        
        if (!existingProduct) {
            throw new NotFoundError('Product');
        }

        // Validate category if changed
        if (data.categoryId && data.categoryId !== existingProduct.categoryId) {
            const category = await this.categoryRepo.findById(data.categoryId);
            if (!category) {
                throw new NotFoundError('Category');
            }
        }

        // Validate brand if changed
        if (data.brandId && data.brandId !== existingProduct.brandId) {
            const brand = await this.brandRepo.findById(data.brandId);
            if (!brand) {
                throw new NotFoundError('Brand');
            }
        }

        // Check SKU uniqueness if changed
        if (data.sku && data.sku !== existingProduct.sku) {
            const skuExists = await this.productRepo.findBySku(data.sku);
            if (skuExists) {
                throw new ConflictError('SKU sudah digunakan');
            }
        }

        // Check Barcode uniqueness if changed
        if (data.barcode && data.barcode !== existingProduct.barcode) {
            const barcodeExists = await this.productRepo.findByBarcode(data.barcode);
            if (barcodeExists) {
                throw new ConflictError('Barcode sudah digunakan');
            }
        }

        // Validate price if changed
        const buyPrice = data.buyPrice || existingProduct.buyPrice;
        const sellPrice = data.sellPrice || existingProduct.sellPrice;
        
        if (parseFloat(sellPrice) < parseFloat(buyPrice)) {
            throw new BadRequestError('Harga jual tidak boleh lebih kecil dari harga beli');
        }

        return await this.productRepo.update(id, data);
    }

    async deleteProduct(id) {
        const product = await this.productRepo.findById(id);
        
        if (!product) {
            throw new NotFoundError('Product');
        }

        // Check if product has transactions
        const hasTransactions = await prisma.purchaseItem.findFirst({
            where: { productId: parseInt(id) }
        });

        if (hasTransactions) {
            throw new BadRequestError(
                'Tidak dapat menghapus produk yang sudah memiliki transaksi'
            );
        }

        return await this.productRepo.delete(id);
    }

    async getLowStockProducts() {
        const products = await this.productRepo.findLowStock();
        
        return products.map(product => ({
            ...product,
            stockStatus: 'low',
            stockPercentage: helpers.calculatePercentage(
                product.stock, 
                product.minStock
            )
        }));
    }

    async getExpiredProducts(daysAhead = 30) {
        const products = await this.productRepo.findExpired(daysAhead);
        
        return products.map(product => {
            const daysUntilExpired = Math.ceil(
                (new Date(product.expiredAt) - new Date()) / (1000 * 60 * 60 * 24)
            );
            
            return {
                ...product,
                daysUntilExpired,
                expiryStatus: daysUntilExpired <= 0 
                    ? 'expired' 
                    : daysUntilExpired <= 7 
                        ? 'critical' 
                        : 'warning'
            };
        });
    }

    getStockStatus(product) {
        if (product.stock === 0) return 'out_of_stock';
        if (product.stock <= product.minStock) return 'low_stock';
        return 'in_stock';
    }

    async adjustStock(id, quantity, reason, userId) {
        const product = await this.productRepo.findById(id);
        
        if (!product) {
            throw new NotFoundError('Product');
        }

        const newStock = product.stock + quantity;

        if (newStock < 0) {
            throw new BadRequestError('Stok tidak mencukupi');
        }

        return await prisma.$transaction(async (tx) => {
            const updatedProduct = await tx.product.update({
                where: { id: parseInt(id) },
                data: { stock: newStock }
            });

            await tx.stockMovement.create({
                data: {
                    productId: parseInt(id),
                    movementType: 'adjustment',
                    quantity: Math.abs(quantity),
                    stockBefore: product.stock,
                    stockAfter: newStock,
                    reference: 'Stock Adjustment',
                    notes: reason,
                    userId
                }
            });

            return updatedProduct;
        });
    }
}