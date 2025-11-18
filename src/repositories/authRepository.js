import prisma from '../config/database.js';

export class AuthRepository {
    async findUserByUsername(username) {
        return await prisma.user.findUnique({
            where: { username },
            include: { role: true }
        });
    }

    async findUserById(id) {
        return await prisma.user.findUnique({
            where: { id: parseInt(id) },
            include: { role: true }
        });
    }

    async createUser(data) {
        return await prisma.user.create({
            data,
            include: { role: true }
        });
    }

    async updateUser(id, data) {
        return await prisma.user.update({
            where: { id: parseInt(id) },
            data,
            include: { role: true }
        });
    }

    async deleteUser(id) {
        return await prisma.user.delete({
            where: { id: parseInt(id) }
        });
    }

    async getAllUsers() {
        return await prisma.user.findMany({
            include: { role: true },
            orderBy: { createdAt: 'desc' }
        });
    }

    // Roles
    async getAllRoles() {
        return await prisma.role.findMany({
            include: {
                _count: {
                    select: { users: true }
                }
            },
            orderBy: { name: 'asc' }
        });
    }

    async findRoleById(id) {
        return await prisma.role.findUnique({
            where: { id: parseInt(id) },
            include: {
                users: {
                    select: { id: true, username: true, fullName: true }
                }
            }
        });
    }

    async createRole(data) {
        return await prisma.role.create({ data });
    }

    async updateRole(id, data) {
        return await prisma.role.update({
            where: { id: parseInt(id) },
            data
        });
    }

    async deleteRole(id) {
        return await prisma.role.delete({
            where: { id: parseInt(id) }
        });
    }
}