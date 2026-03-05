import jwt from 'jsonwebtoken';
import config from '../config/index.js';
import { AppError } from '../utils/AppError.js';
import { findUserById } from '../modules/auth/auth.repository.js';

const authMiddleware = async (req, _res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            throw new AppError('Authentication required', 401);
        }

        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, config.jwt.secret);

        const user = await findUserById(decoded.sub);
        if (!user) {
            throw new AppError('User no longer exists', 401);
        }

        if (!user.is_active) {
            throw new AppError('Account is disabled', 403);
        }

        req.user = user;
        next();
    } catch (err) {
        if (err instanceof AppError) return next(err);
        next(new AppError('Invalid or expired token', 401));
    }
};

export default authMiddleware;
