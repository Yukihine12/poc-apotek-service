import Joi from 'joi';

export const createRetail = Joi.object({
    saleDate: Joi.date().default(() => new Date()),
    discount: Joi.number().min(0).default(0),
    tax: Joi.number().min(0).default(0),
    amountPaid: Joi.number().min(0).required(),
    paymentMethod: Joi.string().max(50).required(),
    notes: Joi.string().optional(),
    items: Joi.array().items(
        Joi.object({
            productId: Joi.number().integer().required(),
            quantity: Joi.number().integer().min(1).required(),
            sellPrice: Joi.number().min(0).required()
        })
    ).min(1).required().messages({
        'array.min': 'Minimal harus ada 1 item penjualan'
    })
});

export const createInvoice = Joi.object({
    customerId: Joi.number().integer().required().messages({
        'any.required': 'Pelanggan wajib dipilih untuk penjualan invoice'
    }),
    saleDate: Joi.date().default(() => new Date()),
    invoiceNo: Joi.string().max(50).optional(),
    discount: Joi.number().min(0).default(0),
    tax: Joi.number().min(0).default(0),
    notes: Joi.string().optional(),
    items: Joi.array().items(
        Joi.object({
            productId: Joi.number().integer().required(),
            quantity: Joi.number().integer().min(1).required(),
            sellPrice: Joi.number().min(0).required()
        })
    ).min(1).required()
});

export const payment = Joi.object({
    amount: Joi.number().min(0).required(),
    paymentDate: Joi.date().default(() => new Date()),
    paymentMethod: Joi.string().max(50).required(),
    bankName: Joi.string().max(50).optional(),
    referenceCode: Joi.string().max(100).optional(),
    notes: Joi.string().optional()
});

export const returnSale = Joi.object({
    items: Joi.array().items(
        Joi.object({
            itemId: Joi.number().integer().required(),
            quantityReturn: Joi.number().integer().min(1).required(),
            reason: Joi.string().required()
        })
    ).min(1).required()
});