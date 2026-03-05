export default {
    transform: {},
    testEnvironment: 'node',
    setupFiles: ['./jest.setup.js'],
    testMatch: ['**/tests/**/*.test.js'],
    collectCoverageFrom: ['src/**/*.js', '!src/server.js', '!src/worker.js'],
    coverageDirectory: 'coverage',
    verbose: true,
};
