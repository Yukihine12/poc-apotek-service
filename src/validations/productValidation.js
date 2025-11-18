import Joi from 'joi';

export const create = Joi.object({
    sku: Joi.string().max(50).required().messages({
        'string.empty': 'SKU wajib diisi',
        'any.required': 'SKU wajib diisi'
    }),
    barcode: Joi.string().max(50).required().messages({
        'string.empty': 'Barcode wajib diisi',
        'any.required': 'Barcode wajib diisi'
    }),
    name: Joi.string().max(150).required().messages({
        'string.empty': 'Nama produk wajib diisi',
        'any.required': 'Nama produk wajib diisi'
    }),
    buyPrice: Joi.number().min(0).required(),
    sellPrice: Joi.number().min(0).required(),
    stock: Joi.number().integer().min(0).default(0),
    minStock: Joi.number().integer().min(0).default(1),
    unit: Joi.string().max(20).optional(),
    location: Joi.string().max(100).optional(),
    expiredAt: Joi.date().optional(),
    size: Joi.string().max(50).optional(),
    color: Joi.string().max(50).optional(),
    description: Joi.string().optional(),
    categoryId: Joi.number().integer().optional(),
    brandId: Joi.number().integer().optional()
});

export const update = Joi.object({
    sku: Joi.string().max(50).optional(),
    barcode: Joi.string().max(50).optional(),
    name: Joi.string().max(150).optional(),
    buyPrice: Joi.number().min(0).optional(),
    sellPrice: Joi.number().min(0).optional(),
    stock: Joi.number().integer().min(0).optional(),
    minStock: Joi.number().integer().min(0).optional(),
    unit: Joi.string().max(20).optional(),
    location: Joi.string().max(100).optional(),
    expiredAt: Joi.date().optional().allow(null),
    size: Joi.string().max(50).optional().allow(null),
    color: Joi.string().max(50).optional().allow(null),
    description: Joi.string().optional().allow(null),
    categoryId: Joi.number().integer().optional().allow(null),
    brandId: Joi.number().integer().optional().allow(null)
});