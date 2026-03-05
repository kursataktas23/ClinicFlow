import nodemailer from 'nodemailer';
import config from '../../config/index.js';
import logger from '../../utils/logger.js';

const transporter = nodemailer.createTransport({
    host: config.mail.host,
    port: config.mail.port,
    secure: config.mail.secure,
    auth: {
        user: config.mail.user,
        pass: config.mail.pass,
    },
});

/**
 * Send an email.
 *
 * @param {string} to - Recipient email
 * @param {string} subject - Email subject
 * @param {string} html - HTML content
 */
export const sendMail = async (to, subject, html) => {
    const mailOptions = {
        from: `"ClinicFlow" <${config.mail.from}>`,
        to,
        subject,
        html,
    };

    const info = await transporter.sendMail(mailOptions);
    logger.info(`Email sent to ${to}`, { messageId: info.messageId });
    return info;
};

/**
 * Build survey feedback email HTML.
 */
export const buildSurveyEmailHtml = (surveyLink, clinicName) => `
  <div style="font-family: Arial, sans-serif; padding: 20px; max-width: 600px;">
    <h2 style="color: #4F46E5;">Geri Bildiriminizi Bekliyoruz</h2>
    <p>Merhaba,</p>
    <p>${clinicName} olarak son randevunuz hakkında geri bildiriminizi almak isteriz.</p>
    <a href="${surveyLink}"
       style="background: #4F46E5; color: white; padding: 12px 24px;
              border-radius: 6px; text-decoration: none; display: inline-block; margin: 16px 0;">
      Ankete Katıl
    </a>
    <p style="color: #666; font-size: 12px; margin-top: 20px;">
      Bu e-posta ${clinicName} tarafından gönderilmiştir.
    </p>
  </div>
`;
