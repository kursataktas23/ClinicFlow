import { jest } from '@jest/globals';

const mockQuery = jest.fn();
jest.unstable_mockModule('../src/infrastructure/db/connection.js', () => ({
    query: mockQuery,
    getClient: jest.fn(),
    default: {},
}));

const { listSurveys, createSurvey, updateSurvey, deleteSurvey } =
    await import('../src/modules/survey/survey.service.js');

describe('Survey Service', () => {
    beforeEach(() => jest.clearAllMocks());

    describe('listSurveys', () => {
        it('should return paginated surveys for a clinic', async () => {
            mockQuery
                .mockResolvedValueOnce({ rows: [{ count: '3' }] })
                .mockResolvedValueOnce({
                    rows: [
                        { id: 's1', title: 'Survey 1', is_active: true },
                        { id: 's2', title: 'Survey 2', is_active: true },
                    ],
                });

            const result = await listSurveys('clinic-1', { limit: 20, offset: 0 });

            expect(result.total).toBe(3);
            expect(result.rows).toHaveLength(2);
            expect(mockQuery.mock.calls[0][1]).toContain('clinic-1'); // tenant-scoped
        });
    });

    describe('createSurvey', () => {
        it('should create a survey for the given clinic', async () => {
            mockQuery.mockResolvedValueOnce({
                rows: [{ id: 's1', clinic_id: 'c1', title: 'New Survey', is_active: true }],
            });

            const result = await createSurvey('c1', { title: 'New Survey' });

            expect(result.title).toBe('New Survey');
            expect(result.clinic_id).toBe('c1');
        });
    });

    describe('updateSurvey', () => {
        it('should throw 404 if survey not found', async () => {
            mockQuery.mockResolvedValueOnce({ rows: [] });

            await expect(updateSurvey('bad-id', 'c1', { title: 'X' }))
                .rejects.toMatchObject({ statusCode: 404 });
        });
    });

    describe('deleteSurvey', () => {
        it('should soft delete a survey', async () => {
            mockQuery.mockResolvedValueOnce({ rowCount: 1 });

            await expect(deleteSurvey('s1', 'c1')).resolves.toBeUndefined();
        });

        it('should throw 404 if survey does not exist', async () => {
            mockQuery.mockResolvedValueOnce({ rowCount: 0 });

            await expect(deleteSurvey('bad', 'c1'))
                .rejects.toMatchObject({ statusCode: 404 });
        });
    });
});
