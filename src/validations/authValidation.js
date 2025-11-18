import Joi from 'joi';

export const login = Joi.object({
    username: Joi.string().required().messages({
        'string.empty': 'Username wajib diisi',
        'any.required': 'Username wajib diisi'
    }),
    password: Joi.string().min(6).required().messages({
        'string.empty': 'Password wajib diisi',
        'string.min': 'Password minimal 6 karakter',
        'any.required': 'Password wajib diisi'
    })
});

export const register = Joi.object({
    username: Joi.string().min(3).max(50).required(),
    password: Joi.string().min(6).max(255).required(),
    fullName: Joi.string().max(100).optional(),
    roleId: Joi.number().integer().optional()
});