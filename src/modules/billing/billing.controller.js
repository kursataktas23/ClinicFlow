import express from 'express';
import * as billingService from './billing.service.js';
import { sendSuccess } from '../../utils/response.js';
import catchAsync from '../../utils/catchAsync.js';

export const createCheckout = catchAsync(async (req, res) => {
    const result = await billingService.createCheckoutSession(req.user.clinic_id);

    sendSuccess(res, { data: result });
});

/**
 * Webhook handler — needs raw body for signature verification.
 * express.raw() is applied at route level, not app level.
 */
export const webhook = [
    express.raw({ type: 'application/json' }),
    catchAsync(async (req, res) => {
        const signature = req.headers['stripe-signature'];
        const result = await billingService.handleWebhook(req.body, signature);

        sendSuccess(res, { data: result });
    }),
];
