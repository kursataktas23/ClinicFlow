import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import config from '../../config/index.js';
import { BCRYPT_SALT_ROUNDS } from '../../config/constants.js';
import { AppError } from '../../utils/AppError.js';
import * as authRepo from './auth.repository.js';

const signAccessToken = (user) =>
    jwt.sign(
        { sub: user.id, email: user.email, role: user.role, clinic_id: user.clinic_id },
        config.jwt.secret,
        { expiresIn: config.jwt.expiresIn },
    );

const signRefreshToken = (user) =>
    jwt.sign(
        { sub: user.id },
        config.jwt.refreshSecret,
        { expiresIn: config.jwt.refreshExpiresIn },
    );

export const register = async ({ email, password, clinic_name }) => {
    const existing = await authRepo.findUserByEmail(email);
    if (existing) {
        throw new AppError('Email already registered', 409);
    }

    const hashedPassword = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

    const { user, clinic } = await authRepo.createClinicWithAdmin({
        clinicName: clinic_name,
        email,
        hashedPassword,
    });

    const tokens = {
        access_token: signAccessToken(user),
        refresh_token: signRefreshToken(user),
    };

    return { user, clinic, tokens };
};

export const login = async ({ email, password }) => {
    const user = await authRepo.findUserByEmail(email);

    if (!user) {
        throw new AppError('Invalid credentials', 401);
    }

    if (!user.is_active) {
        throw new AppError('Account is disabled', 403);
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
        throw new AppError('Invalid credentials', 401);
    }

    await authRepo.updateLastLogin(user.id);

    const tokens = {
        access_token: signAccessToken(user),
        refresh_token: signRefreshToken(user),
    };

    const { password: _pw, ...safeUser } = user;

    return { user: safeUser, tokens };
};

export const refresh = async (refreshToken) => {
    try {
        const decoded = jwt.verify(refreshToken, config.jwt.refreshSecret);
        const user = await authRepo.findUserById(decoded.sub);

        if (!user || !user.is_active) {
            throw new AppError('Invalid refresh token', 401);
        }

        return { access_token: signAccessToken(user) };
    } catch (err) {
        if (err instanceof AppError) throw err;
        throw new AppError('Invalid or expired refresh token', 401);
    }
};
