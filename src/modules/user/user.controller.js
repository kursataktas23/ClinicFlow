import * as userService from './user.service.js';
import { sendSuccess } from '../../utils/response.js';
import { parsePagination, buildMeta } from '../../utils/pagination.js';
import catchAsync from '../../utils/catchAsync.js';

export const listUsers = catchAsync(async (req, res) => {
    const { page, limit, offset } = parsePagination(req.query);
    const { role, search } = req.query;

    const { rows, total } = await userService.listUsers(req.user, { limit, offset, role, search });

    sendSuccess(res, {
        data: rows,
        meta: buildMeta(page, limit, total),
    });
});

export const createUser = catchAsync(async (req, res) => {
    const user = await userService.createUser(req.user, req.body);

    sendSuccess(res, {
        statusCode: 201,
        message: 'User created',
        data: user,
    });
});
