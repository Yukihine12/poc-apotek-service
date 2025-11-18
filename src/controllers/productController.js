import prisma from "../prisma.js";

// Hanya logika, tidak ada req/res
export const getAllProductsLogic = async () => {
    return await prisma.product.findMany();
};

// Hanya logika, butuh id
export const getProductByIdLogic = async (id) => {
    return await prisma.product.findUnique({
        where: {
            id: parseInt(id)
        }
    });
};

// Hanya logika, butuh data dari body
export const createProductLogic = async (productData) => {
    const { sku, name, price, stock } = productData;
    return await prisma.product.create({
        data: {
            sku,
            name,
            price: parseFloat(price),
            stock: parseInt(stock)
        }
    });
};

// Hanya logika, butuh id dan data
export const updateProductLogic = async (id, productData) => {
    const { name, price, stock } = productData;
    return await prisma.product.update({
        where: {
            id: parseInt(id)
        },
        data: {
            name,
            price: parseFloat(price),
            stock: parseInt(stock)
        }
    });
};

// Hanya logika, butuh id
export const deleteProductLogic = async (id) => {
    return await prisma.product.delete({
        where: {
            id: parseInt(id)
        }
    });
};