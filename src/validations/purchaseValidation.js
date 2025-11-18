import Joi from 'joi';

export const create = Joi.object({
    supplierId: Joi.number().integer().required().messages({
        'any.required': 'Supplier wajib dipilih'
    }),
    purchaseDate: Joi.date().default(() => new Date()),
    dueDate: Joi.date().optional(),
    poNumber: Joi.string().max(50).optional(),
    otherCost: Joi.number().min(0).default(0),
    notes: Joi.string().optional(),
    items: Joi.array().items(
        Joi.object({
            productId: Joi.number().integer().required(),
            quantity: Joi.number().integer().min(1).required(),
            buyPrice: Joi.number().min(0).required()
        })
    ).min(1).required().messages({
        'array.min': 'Minimal harus ada 1 item pembelian'
    })
});

export const receive = Joi.object({
    items: Joi.array().items(
        Joi.object({
            itemId: Joi.number().integer().required(),
            quantityReceived: Joi.number().integer().min(0).required()
        })
    ).required()
});

export const payment = Joi.object({
    amount: Joi.number().min(0).required(),
    paymentDate: Joi.date().default(() => new Date()),
    paymentMethod: Joi.string().max(50).required(),
    bankName: Joi.string().max(50).optional(),
    referenceCode: Joi.string().max(100).optional(),
    notes: Joi.string().optional()
});