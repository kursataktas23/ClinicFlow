import { jest } from '@jest/globals';

// ─── Mock all external dependencies ───
const mockQuery = jest.fn();
const mockGetClient = jest.fn();
jest.unstable_mockModule('../src/infrastructure/db/connection.js', () => ({
    query: mockQuery,
    getClient: mockGetClient,
    default: {},
}));

const mockHash = jest.fn();
const mockCompare = jest.fn();
jest.unstable_mockModule('bcrypt', () => ({
    default: { hash: mockHash, compare: mockCompare },
}));

const mockSign = jest.fn();
const mockVerify = jest.fn();
jest.unstable_mockModule('jsonwebtoken', () => ({
    default: { sign: mockSign, verify: mockVerify },
}));

// Import after mocking
const { register, login, refresh } = await import('../src/modules/auth/auth.service.js');

describe('Auth Service', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        mockSign.mockReturnValue('mock-token');
    });

    describe('register', () => {
        it('should create a clinic and admin user', async () => {
            // User does not exist
            mockQuery.mockResolvedValueOnce({ rows: [] });

            // Transaction mock
            const mockClient = {
                query: jest.fn()
                    .mockResolvedValueOnce() // BEGIN
                    .mockResolvedValueOnce({ rows: [{ id: 'clinic-1', name: 'Test' }] }) // INSERT clinic
                    .mockResolvedValueOnce({ rows: [{ id: 'user-1', email: 'a@b.com', role: 'clinic_admin', clinic_id: 'clinic-1' }] }) // INSERT user
                    .mockResolvedValueOnce(), // COMMIT
                release: jest.fn(),
            };
            mockGetClient.mockResolvedValue(mockClient);
            mockHash.mockResolvedValue('hashed-password');

            const result = await register({
                email: 'a@b.com',
                password: 'TestPass123!',
                clinic_name: 'Test',
            });

            expect(result.user.email).toBe('a@b.com');
            expect(result.clinic.name).toBe('Test');
            expect(result.tokens.access_token).toBe('mock-token');
            expect(mockHash).toHaveBeenCalledWith('TestPass123!', 12);
        });

        it('should throw 409 if email already exists', async () => {
            mockQuery.mockResolvedValueOnce({ rows: [{ id: 'existing' }] });

            await expect(register({
                email: 'existing@b.com',
                password: 'TestPass123!',
                clinic_name: 'Test',
            })).rejects.toMatchObject({ statusCode: 409 });
        });
    });

    describe('login', () => {
        it('should return tokens on valid credentials', async () => {
            mockQuery.mockResolvedValueOnce({
                rows: [{
                    id: 'user-1', email: 'a@b.com', password: 'hashed',
                    role: 'clinic_admin', clinic_id: 'c-1', is_active: true,
                }],
            });
            mockCompare.mockResolvedValue(true);
            mockQuery.mockResolvedValueOnce({ rows: [] }); // updateLastLogin

            const result = await login({ email: 'a@b.com', password: 'pass' });

            expect(result.tokens.access_token).toBe('mock-token');
            expect(result.user.password).toBeUndefined();
        });

        it('should throw 401 on invalid email', async () => {
            mockQuery.mockResolvedValueOnce({ rows: [] });

            await expect(login({ email: 'x@b.com', password: 'pass' }))
                .rejects.toMatchObject({ statusCode: 401, message: 'Invalid credentials' });
        });

        it('should throw 401 on wrong password', async () => {
            mockQuery.mockResolvedValueOnce({
                rows: [{ id: 'u1', email: 'a@b.com', password: 'hashed', is_active: true }],
            });
            mockCompare.mockResolvedValue(false);

            await expect(login({ email: 'a@b.com', password: 'wrong' }))
                .rejects.toMatchObject({ statusCode: 401, message: 'Invalid credentials' });
        });

        it('should throw 403 if account is disabled', async () => {
            mockQuery.mockResolvedValueOnce({
                rows: [{ id: 'u1', email: 'a@b.com', password: 'h', is_active: false }],
            });

            await expect(login({ email: 'a@b.com', password: 'pass' }))
                .rejects.toMatchObject({ statusCode: 403 });
        });
    });

    describe('refresh', () => {
        it('should return new access token', async () => {
            mockVerify.mockReturnValue({ sub: 'user-1' });
            mockQuery.mockResolvedValueOnce({
                rows: [{ id: 'user-1', email: 'a@b.com', role: 'clinic_admin', clinic_id: 'c1', is_active: true }],
            });

            const result = await refresh('valid-refresh-token');

            expect(result.access_token).toBe('mock-token');
        });

        it('should throw 401 on invalid refresh token', async () => {
            mockVerify.mockImplementation(() => { throw new Error('invalid'); });

            await expect(refresh('bad-token'))
                .rejects.toMatchObject({ statusCode: 401 });
        });
    });
});
