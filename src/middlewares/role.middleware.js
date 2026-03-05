import { AppError } from '../utils/AppError.js';

const roleMiddleware = (allowedRoles) => (req, _res, next) => {
    if (!req.user) {
        return next(new AppError('Authentication required', 401));
    }

    if (!allowedRoles.includes(req.user.role)) {
        return next(new AppError('Insufficient permissions', 403));
    }

    next();
};

export default roleMiddleware;
