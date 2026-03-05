/**
 * Test helpers — shared setup for integration tests.
 * Provides mock factories and DB helpers.
 */

/**
 * Generate a mock user payload with defaults.
 */
export const mockUser = (overrides = {}) => ({
    email: `test-${Date.now()}@clinic.com`,
    password: 'TestPass123!',
    clinic_name: 'Test Clinic',
    ...overrides,
});

/**
 * Generate a mock JWT payload.
 */
export const mockJwtPayload = (overrides = {}) => ({
    sub: 'test-user-uuid',
    email: 'admin@test.com',
    role: 'clinic_admin',
    clinic_id: 'test-clinic-uuid',
    ...overrides,
});

/**
 * Create a fake request object for unit testing controllers/services.
 */
export const mockReq = (overrides = {}) => ({
    body: {},
    params: {},
    query: {},
    headers: {},
    user: null,
    ip: '127.0.0.1',
    ...overrides,
});

/**
 * Create a fake response object for unit testing controllers.
 */
export const mockRes = () => {
    const res = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    res.end = jest.fn().mockReturnValue(res);
    return res;
};

export const mockNext = jest.fn();
