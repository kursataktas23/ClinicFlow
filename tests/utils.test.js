import { describe, it, expect } from '@jest/globals';
import { AppError } from '../src/utils/AppError.js';
import { parsePagination, buildMeta } from '../src/utils/pagination.js';
import { sendSuccess, sendError } from '../src/utils/response.js';

describe('AppError', () => {
    it('should create an operational error with statusCode', () => {
        const err = new AppError('Not found', 404);
        expect(err.message).toBe('Not found');
        expect(err.statusCode).toBe(404);
        expect(err.isOperational).toBe(true);
        expect(err).toBeInstanceOf(Error);
    });

    it('should include field errors', () => {
        const errors = [{ field: 'email', message: 'required' }];
        const err = new AppError('Validation failed', 400, errors);
        expect(err.errors).toEqual(errors);
    });
});

describe('Pagination', () => {
    describe('parsePagination', () => {
        it('should return defaults for empty query', () => {
            const result = parsePagination({});
            expect(result).toEqual({ page: 1, limit: 20, offset: 0 });
        });

        it('should parse page and limit', () => {
            const result = parsePagination({ page: '3', limit: '10' });
            expect(result).toEqual({ page: 3, limit: 10, offset: 20 });
        });

        it('should cap limit at MAX_LIMIT', () => {
            const result = parsePagination({ limit: '999' });
            expect(result.limit).toBe(100);
        });

        it('should handle negative values', () => {
            const result = parsePagination({ page: '-1', limit: '-5' });
            expect(result.page).toBe(1);
            expect(result.limit).toBe(1);
        });
    });

    describe('buildMeta', () => {
        it('should calculate totalPages', () => {
            const meta = buildMeta(1, 20, 55);
            expect(meta.totalPages).toBe(3);
        });

        it('should return 1 totalPages for empty results', () => {
            const meta = buildMeta(1, 20, 0);
            expect(meta.totalPages).toBe(1);
        });
    });
});

describe('Response Helpers', () => {
    const mockRes = () => {
        const res = {};
        res.status = (code) => { res._status = code; return res; };
        res.json = (body) => { res._body = body; return res; };
        return res;
    };

    it('sendSuccess should return proper format', () => {
        const res = mockRes();
        sendSuccess(res, { statusCode: 201, message: 'Created', data: { id: 1 } });
        expect(res._status).toBe(201);
        expect(res._body.success).toBe(true);
        expect(res._body.data.id).toBe(1);
    });

    it('sendError should return proper format', () => {
        const res = mockRes();
        sendError(res, { statusCode: 400, message: 'Bad', errors: [{ field: 'x' }] });
        expect(res._status).toBe(400);
        expect(res._body.success).toBe(false);
        expect(res._body.errors).toHaveLength(1);
    });
});
