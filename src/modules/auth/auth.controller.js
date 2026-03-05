import * as authService from './auth.service.js';
import { sendSuccess } from '../../utils/response.js';
import catchAsync from '../../utils/catchAsync.js';

/**
 * Auth controller — HTTP layer.
 * Only handles req/res, delegates to service (SRP).
 */

export const register = catchAsync(async (req, res) => {
    const result = await authService.register(req.body);

    sendSuccess(res, {
        statusCode: 201,
        message: 'Registration successful',
        data: result,
    });
});

export const login = catchAsync(async (req, res) => {
    const result = await authService.login(req.body);

    sendSuccess(res, {
        message: 'Login successful',
        data: result,
    });
});

export const refresh = catchAsync(async (req, res) => {
    const { refresh_token } = req.body;
    const tokens = await authService.refresh(refresh_token);

    sendSuccess(res, {
        message: 'Token refreshed',
        data: tokens,
    });
});
