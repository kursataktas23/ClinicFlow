import { jest } from '@jest/globals';

const mockQuery = jest.fn();
jest.unstable_mockModule('../src/infrastructure/db/connection.js', () => ({
    query: mockQuery,
    getClient: jest.fn(),
    default: {},
}));

const { submitFeedback } = await import('../src/modules/feedback/feedback.service.js');

describe('Feedback Service', () => {
    beforeEach(() => jest.clearAllMocks());

    const metadata = { channel: 'link', ipAddress: '1.2.3.4' };

    it('should submit feedback for an active survey', async () => {
        // findActiveById → survey found
        mockQuery.mockResolvedValueOnce({
            rows: [{ id: 's1', clinic_id: 'c1', is_active: true }],
        });
        // findByIdActive → clinic found
        mockQuery.mockResolvedValueOnce({
            rows: [{ id: 'c1', is_active: true, subscription_status: 'active' }],
        });
        // create feedback
        mockQuery.mockResolvedValueOnce({
            rows: [{ id: 'f1', survey_id: 's1', rating: 5, comment: 'Great' }],
        });

        const result = await submitFeedback('s1', { rating: 5, comment: 'Great' }, metadata);

        expect(result.rating).toBe(5);
        expect(result.survey_id).toBe('s1');
    });

    it('should throw 404 if survey is inactive', async () => {
        mockQuery.mockResolvedValueOnce({ rows: [] }); // no active survey

        await expect(submitFeedback('bad', { rating: 3 }, metadata))
            .rejects.toMatchObject({ statusCode: 404 });
    });

    it('should throw 403 if clinic is not active', async () => {
        mockQuery.mockResolvedValueOnce({
            rows: [{ id: 's1', clinic_id: 'c1', is_active: true }],
        });
        mockQuery.mockResolvedValueOnce({
            rows: [{ id: 'c1', is_active: false, subscription_status: 'active' }],
        });

        await expect(submitFeedback('s1', { rating: 4 }, metadata))
            .rejects.toMatchObject({ statusCode: 403 });
    });

    it('should throw 403 if subscription is not active', async () => {
        mockQuery.mockResolvedValueOnce({
            rows: [{ id: 's1', clinic_id: 'c1', is_active: true }],
        });
        mockQuery.mockResolvedValueOnce({
            rows: [{ id: 'c1', is_active: true, subscription_status: 'inactive' }],
        });

        await expect(submitFeedback('s1', { rating: 2 }, metadata))
            .rejects.toMatchObject({ statusCode: 403 });
    });
});
