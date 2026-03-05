import { jest } from '@jest/globals';

const mockQuery = jest.fn();
jest.unstable_mockModule('../src/infrastructure/db/connection.js', () => ({
    query: mockQuery,
    getClient: jest.fn(),
    default: {},
}));

const mockStripe = {
    customers: { create: jest.fn() },
    checkout: { sessions: { create: jest.fn() } },
    webhooks: { constructEvent: jest.fn() },
};
jest.unstable_mockModule('../src/infrastructure/stripe/stripe.config.js', () => ({
    default: mockStripe,
}));

const { createCheckoutSession, handleWebhook } =
    await import('../src/modules/billing/billing.service.js');

describe('Billing Service', () => {
    beforeEach(() => jest.clearAllMocks());

    describe('createCheckoutSession', () => {
        it('should create a checkout session and return URL', async () => {
            // findByIdActive → clinic with existing stripe customer
            mockQuery.mockResolvedValueOnce({
                rows: [{ id: 'c1', stripe_customer_id: 'cus_123', is_active: true }],
            });

            mockStripe.checkout.sessions.create.mockResolvedValue({
                id: 'cs_123',
                url: 'https://checkout.stripe.com/...',
            });

            // createPayment
            mockQuery.mockResolvedValueOnce({ rows: [{ id: 'p1' }] });

            const result = await createCheckoutSession('c1');

            expect(result.checkout_url).toBe('https://checkout.stripe.com/...');
            expect(mockStripe.checkout.sessions.create).toHaveBeenCalledTimes(1);
        });

        it('should throw 404 if clinic not found', async () => {
            mockQuery.mockResolvedValueOnce({ rows: [] });

            await expect(createCheckoutSession('bad'))
                .rejects.toMatchObject({ statusCode: 404 });
        });
    });

    describe('handleWebhook', () => {
        it('should skip already processed events (idempotency)', async () => {
            mockStripe.webhooks.constructEvent.mockReturnValue({
                id: 'evt_1',
                type: 'checkout.session.completed',
                data: { object: {} },
            });

            // findWebhookEvent → already exists
            mockQuery.mockResolvedValueOnce({ rows: [{ id: 'w1' }] });

            const result = await handleWebhook('raw', 'sig');

            expect(result.message).toBe('Event already processed');
        });

        it('should throw 400 on invalid signature', async () => {
            mockStripe.webhooks.constructEvent.mockImplementation(() => {
                throw new Error('sig invalid');
            });

            await expect(handleWebhook('raw', 'bad-sig'))
                .rejects.toMatchObject({ statusCode: 400 });
        });
    });
});
