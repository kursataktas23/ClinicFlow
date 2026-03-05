import stripe from '../../infrastructure/stripe/stripe.config.js';
import config from '../../config/index.js';
import { AppError } from '../../utils/AppError.js';
import * as billingRepo from './billing.repository.js';
import * as clinicRepo from '../clinic/clinic.repository.js';
import logger from '../../utils/logger.js';

/**
 * Create a Stripe Checkout Session for a clinic.
 */
export const createCheckoutSession = async (clinicId) => {
    const clinic = await clinicRepo.findByIdActive(clinicId);
    if (!clinic) throw new AppError('Clinic not found', 404);

    // Create or reuse Stripe customer
    let stripeCustomerId = clinic.stripe_customer_id;
    if (!stripeCustomerId) {
        const customer = await stripe.customers.create({
            metadata: { clinic_id: clinicId },
        });
        stripeCustomerId = customer.id;
        await clinicRepo.updateById(clinicId, { stripe_customer_id: customer.id });
    }

    const session = await stripe.checkout.sessions.create({
        customer: stripeCustomerId,
        mode: 'subscription',
        payment_method_types: ['card'],
        line_items: [{ price: config.stripe.priceId, quantity: 1 }],
        success_url: `${config.frontendUrl}/billing/success`,
        cancel_url: `${config.frontendUrl}/billing/cancel`,
        metadata: { clinic_id: clinicId },
    });

    await billingRepo.createPayment({
        clinicId,
        stripeSessionId: session.id,
        status: 'pending',
    });

    return { checkout_url: session.url };
};

/**
 * Process a Stripe webhook event with idempotency.
 */
export const handleWebhook = async (rawBody, signature) => {
    // 1. Verify signature
    let event;
    try {
        event = stripe.webhooks.constructEvent(rawBody, signature, config.stripe.webhookSecret);
    } catch (err) {
        throw new AppError(`Webhook signature verification failed: ${err.message}`, 400);
    }

    // 2. Idempotency check
    const existing = await billingRepo.findWebhookEvent('stripe', event.id);
    if (existing) {
        logger.info(`Webhook event ${event.id} already processed, skipping`);
        return { message: 'Event already processed' };
    }

    // 3. Store event
    await billingRepo.createWebhookEvent({
        provider: 'stripe',
        eventId: event.id,
        payload: event,
    });

    // 4. Handle by type
    switch (event.type) {
        case 'checkout.session.completed':
            await handleCheckoutCompleted(event.data.object);
            break;
        case 'invoice.payment_succeeded':
            await handlePaymentSucceeded(event.data.object);
            break;
        case 'invoice.payment_failed':
            await handlePaymentFailed(event.data.object);
            break;
        case 'customer.subscription.deleted':
            await handleSubscriptionDeleted(event.data.object);
            break;
        default:
            logger.debug(`Unhandled webhook event type: ${event.type}`);
    }

    // 5. Mark processed
    await billingRepo.markWebhookProcessed('stripe', event.id);

    return { message: 'Webhook processed' };
};

// ─── Event Handlers (private) ───

const handleCheckoutCompleted = async (session) => {
    const clinicId = session.metadata?.clinic_id;
    if (!clinicId) return;

    await clinicRepo.updateById(clinicId, {
        subscription_status: 'active',
        is_active: true,
    });

    await billingRepo.updatePaymentBySessionId(session.id, {
        status: 'completed',
        stripe_payment_intent_id: session.payment_intent,
    });

    logger.info(`Clinic ${clinicId} subscription activated`);
};

const handlePaymentSucceeded = async (invoice) => {
    const customerId = invoice.customer;
    const clinic = await findClinicByStripeCustomer(customerId);
    if (clinic) {
        await clinicRepo.updateById(clinic.id, { subscription_status: 'active' });
    }
};

const handlePaymentFailed = async (invoice) => {
    const customerId = invoice.customer;
    const clinic = await findClinicByStripeCustomer(customerId);
    if (clinic) {
        await clinicRepo.updateById(clinic.id, { subscription_status: 'past_due' });
        logger.warn(`Payment failed for clinic ${clinic.id}`);
    }
};

const handleSubscriptionDeleted = async (subscription) => {
    const customerId = subscription.customer;
    const clinic = await findClinicByStripeCustomer(customerId);
    if (clinic) {
        await clinicRepo.updateById(clinic.id, {
            subscription_status: 'canceled',
            is_active: false,
        });
        logger.warn(`Subscription deleted for clinic ${clinic.id}`);
    }
};

const findClinicByStripeCustomer = async (stripeCustomerId) => {
    const { query: dbQuery } = await import('../../infrastructure/db/connection.js');
    const { rows } = await dbQuery(
        'SELECT id FROM clinics WHERE stripe_customer_id = $1 AND deleted_at IS NULL',
        [stripeCustomerId],
    );
    return rows[0] || null;
};
