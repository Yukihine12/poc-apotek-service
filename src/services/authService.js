import { AuthRepository } from '../repositories/authRepository.js';
import { NotFoundError, UnauthorizedError, ConflictError, BadRequestError } from '../utils/errors.js';
import { helpers } from '../utils/helpers.js';

export class AuthService {
    constructor() {
        this.authRepo = new AuthRepository();
    }

    async login(username, password) {
        const user = await this.authRepo.findUserByUsername(username);

        if (!user) {
            throw new UnauthorizedError('Username atau password salah');
        }

        if (!user.isActive) {
            throw new UnauthorizedError('User tidak aktif');
        }

        const isPasswordValid = await helpers.comparePassword(password, user.password);

        if (!isPasswordValid) {
            throw new UnauthorizedError('Username atau password salah');
        }

        const token = helpers.generateToken({
            id: user.id,
            username: user.username,
            roleId: user.roleId
        });

        return {
            user: {
                id: user.id,
                username: user.username,
                fullName: user.fullName,
                role: user.role
            },
            token
        };
    }

    async register(data) {
        const existingUser = await this.authRepo.findUserByUsername(data.username);

        if (existingUser) {
            throw new ConflictError('Username sudah digunakan');
        }

        const hashedPassword = await helpers.hashPassword(data.password);

        const user = await this.authRepo.createUser({
            ...data,
            password: hashedPassword
        });

        return {
            id: user.id,
            username: user.username,
            fullName: user.fullName,
            role: user.role
        };
    }

    async getProfile(userId) {
        const user = await this.authRepo.findUserById(userId);

        if (!user) {
            throw new NotFoundError('User');
        }

        return {
            id: user.id,
            username: user.username,
            fullName: user.fullName,
            role: user.role,
            isActive: user.isActive
        };
    }

    async updateProfile(userId, data) {
        const user = await this.authRepo.findUserById(userId);

        if (!user) {
            throw new NotFoundError('User');
        }

        // Check username uniqueness if changed
        if (data.username && data.username !== user.username) {
            const existingUser = await this.authRepo.findUserByUsername(data.username);
            if (existingUser) {
                throw new ConflictError('Username sudah digunakan');
            }
        }

        const updatedUser = await this.authRepo.updateUser(userId, data);

        return {
            id: updatedUser.id,
            username: updatedUser.username,
            fullName: updatedUser.fullName,
            role: updatedUser.role
        };
    }

    async changePassword(userId, oldPassword, newPassword) {
        const user = await this.authRepo.findUserById(userId);

        if (!user) {
            throw new NotFoundError('User');
        }

        const isPasswordValid = await helpers.comparePassword(oldPassword, user.password);

        if (!isPasswordValid) {
            throw new BadRequestError('Password lama salah');
        }

        const hashedPassword = await helpers.hashPassword(newPassword);

        await this.authRepo.updateUser(userId, {
            password: hashedPassword
        });

        return { message: 'Password berhasil diubah' };
    }

    // User Management (Admin Only)
    async getAllUsers() {
        return await this.authRepo.getAllUsers();
    }

    async getUserById(id) {
        const user = await this.authRepo.findUserById(id);

        if (!user) {
            throw new NotFoundError('User');
        }

        return user;
    }

    async createUser(data) {
        const existingUser = await this.authRepo.findUserByUsername(data.username);

        if (existingUser) {
            throw new ConflictError('Username sudah digunakan');
        }

        const hashedPassword = await helpers.hashPassword(data.password);

        return await this.authRepo.createUser({
            ...data,
            password: hashedPassword
        });
    }

    async updateUser(id, data) {
        const user = await this.authRepo.findUserById(id);

        if (!user) {
            throw new NotFoundError('User');
        }

        if (data.username && data.username !== user.username) {
            const existingUser = await this.authRepo.findUserByUsername(data.username);
            if (existingUser) {
                throw new ConflictError('Username sudah digunakan');
            }
        }

        if (data.password) {
            data.password = await helpers.hashPassword(data.password);
        }

        return await this.authRepo.updateUser(id, data);
    }

    async deleteUser(id) {
        const user = await this.authRepo.findUserById(id);

        if (!user) {
            throw new NotFoundError('User');
        }

        if (user.username === 'admin') {
            throw new BadRequestError('Tidak dapat menghapus user admin default');
        }

        return await this.authRepo.deleteUser(id);
    }

    // Role Management
    async getRoles() {
        return await this.authRepo.getAllRoles();
    }

    async getRoleById(id) {
        const role = await this.authRepo.findRoleById(id);

        if (!role) {
            throw new NotFoundError('Role');
        }

        return role;
    }

    async createRole(data) {
        if (!data.code) {
            data.code = helpers.generateCode('', 4);
        }

        return await this.authRepo.createRole(data);
    }

    async updateRole(id, data) {
        const role = await this.authRepo.findRoleById(id);

        if (!role) {
            throw new NotFoundError('Role');
        }

        return await this.authRepo.updateRole(id, data);
    }

    async deleteRole(id) {
        const role = await this.authRepo.findRoleById(id);

        if (!role) {
            throw new NotFoundError('Role');
        }

        if (role.name === 'admin') {
            throw new BadRequestError('Tidak dapat menghapus role admin');
        }

        return await this.authRepo.deleteRole(id);
    }
}