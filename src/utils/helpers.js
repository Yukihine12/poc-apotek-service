import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const helpers = {
    // Password hashing
    hashPassword: async (password) => {
        return await bcrypt.hash(password, 10);
    },

    comparePassword: async (password, hashedPassword) => {
        return await bcrypt.compare(password, hashedPassword);
    },

    // JWT
    generateToken: (payload) => {
        return jwt.sign(payload, env.JWT_SECRET, {
            expiresIn: env.JWT_EXPIRES_IN
        });
    },

    verifyToken: (token) => {
        return jwt.verify(token, env.JWT_SECRET);
    },

    // Generate PO Number
    generatePONumber: () => {
        const date = new Date();
        const year = date.getFullYear().toString().slice(-2);
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
        return `PO${year}${month}${random}`;
    },

    // Generate Invoice Number
    generateInvoiceNumber: () => {
        const date = new Date();
        const year = date.getFullYear().toString().slice(-2);
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
        return `INV${year}${month}${random}`;
    },

    // Generate Code (untuk category, brand, dll)
    generateCode: (prefix = '', length = 4) => {
        const number = Math.floor(Math.random() * Math.pow(10, length))
            .toString()
            .padStart(length, '0');
        return `${prefix}${number}`;
    },

    // Pagination helper
    getPagination: (page = 1, pageSize = 10) => {
        const validPage = Math.max(1, parseInt(page));
        const validPageSize = Math.min(
            Math.max(1, parseInt(pageSize)), 
            env.MAX_PAGE_SIZE
        );
        
        return {
            page: validPage,
            pageSize: validPageSize,
            skip: (validPage - 1) * validPageSize,
            take: validPageSize
        };
    },

    // Format currency
    formatCurrency: (amount) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(amount);
    },

    // Calculate percentage
    calculatePercentage: (value, total) => {
        if (total === 0) return 0;
        return ((value / total) * 100).toFixed(2);
    },

    // Format date Indonesia
    formatDateID: (date) => {
        return new Intl.DateTimeFormat('id-ID', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        }).format(new Date(date));
    }
};