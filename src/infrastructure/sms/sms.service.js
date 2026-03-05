import twilio from 'twilio';
import config from '../../config/index.js';
import logger from '../../utils/logger.js';

let client = null;

const getClient = () => {
    if (!client && config.sms.accountSid && config.sms.authToken) {
        client = twilio(config.sms.accountSid, config.sms.authToken);
    }
    return client;
};

/**
 * Send an SMS message.
 *
 * @param {string} to - Recipient phone number
 * @param {string} body - Message body
 */
export const sendSMS = async (to, body) => {
    const twilioClient = getClient();
    if (!twilioClient) {
        logger.warn('SMS client not configured, skipping SMS send');
        return null;
    }

    const message = await twilioClient.messages.create({
        body,
        from: config.sms.fromNumber,
        to,
    });

    logger.info(`SMS sent to ${to}`, { sid: message.sid });
    return message;
};

/**
 * Build survey SMS message.
 */
export const buildSurveySmsMessage = (surveyLink, clinicName) =>
    `${clinicName}: Geri bildiriminizi bekliyoruz. Ankete katılmak için: ${surveyLink}`;
