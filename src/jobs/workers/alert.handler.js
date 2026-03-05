import { query } from '../../infrastructure/db/connection.js';
import { sendMail } from '../../infrastructure/mail/mail.service.js';
import logger from '../../utils/logger.js';

/**
 * Handle at-risk feedback alert:
 * 1. Create an alert record in ai_alerts table
 * 2. Send email notification to clinic admins
 */
export const dispatchAlertNotification = async (data) => {
    const {
        clinicId,
        clinicName,
        feedbackId,
        rating,
        comment,
        sentiment,
        summary,
        suggestedResponse,
        tags,
    } = data;

    // 1. Create alert in database
    const severity = sentiment === 'critical' ? 'critical' : rating === 1 ? 'high' : 'medium';
    const title = sentiment === 'critical'
        ? '🚨 Kritik Hasta Geri Bildirimi'
        : '⚠️ Riskli Hasta Geri Bildirimi';

    await query(
        `INSERT INTO ai_alerts (clinic_id, feedback_id, severity, title, description, suggested_action)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [clinicId, feedbackId, severity, title, summary || comment, suggestedResponse],
    );

    // 2. Find clinic admins to notify
    const { rows: admins } = await query(
        `SELECT email FROM users WHERE clinic_id = $1 AND role = 'clinic_admin'`,
        [clinicId],
    );

    // 3. Send alert email to each admin
    for (const admin of admins) {
        try {
            const html = buildAlertEmailHtml({
                clinicName,
                severity,
                rating,
                comment,
                summary,
                suggestedResponse,
                tags,
            });
            await sendMail(admin.email, `${title} — ${clinicName}`, html);
            logger.info(`[AlertHandler] Alert email sent to ${admin.email}`);
        } catch (err) {
            logger.error(`[AlertHandler] Failed to send alert email to ${admin.email}`, { error: err.message });
        }
    }
};

/**
 * Build alert notification email HTML.
 */
const buildAlertEmailHtml = ({ clinicName, severity, rating, comment, summary, suggestedResponse, tags }) => `
  <div style="font-family: 'Segoe UI', Arial, sans-serif; padding: 24px; max-width: 600px; margin: 0 auto;">
    <div style="background: ${severity === 'critical' ? '#FEF2F2' : '#FFFBEB'}; border-left: 4px solid ${severity === 'critical' ? '#EF4444' : '#F59E0B'}; padding: 16px; border-radius: 8px; margin-bottom: 20px;">
      <h2 style="margin: 0 0 8px; color: ${severity === 'critical' ? '#991B1B' : '#92400E'}; font-size: 18px;">
        ${severity === 'critical' ? '🚨 Kritik Geri Bildirim Algılandı' : '⚠️ Riskli Geri Bildirim Algılandı'}
      </h2>
      <p style="margin: 0; color: #374151; font-size: 14px;">
        ClinicFlow AI sistemi, bir hasta geri bildirimini incelemeniz için işaretledi.
      </p>
    </div>

    <div style="background: #F9FAFB; border-radius: 8px; padding: 16px; margin-bottom: 16px;">
      <p style="margin: 0 0 8px; font-size: 13px; color: #6B7280; text-transform: uppercase; letter-spacing: 0.05em;">Hasta Yorumu</p>
      <p style="margin: 0; font-size: 15px; color: #111827;"><strong>Puan:</strong> ${'⭐'.repeat(rating)}${'☆'.repeat(5 - rating)} (${rating}/5)</p>
      <p style="margin: 8px 0 0; font-size: 15px; color: #111827;">"${comment || 'Yorum yok'}"</p>
    </div>

    ${summary ? `
    <div style="background: #EFF6FF; border-radius: 8px; padding: 16px; margin-bottom: 16px;">
      <p style="margin: 0 0 4px; font-size: 13px; color: #1E40AF; text-transform: uppercase; letter-spacing: 0.05em;">🤖 AI Özet</p>
      <p style="margin: 0; font-size: 14px; color: #1E3A5F;">${summary}</p>
    </div>
    ` : ''}

    ${tags && tags.length > 0 ? `
    <div style="margin-bottom: 16px;">
      <p style="margin: 0 0 8px; font-size: 13px; color: #6B7280; text-transform: uppercase;">Etiketler</p>
      <div>${tags.map((t) => `<span style="display: inline-block; background: #E0E7FF; color: #3730A3; padding: 4px 10px; border-radius: 12px; font-size: 12px; margin: 2px 4px 2px 0;">${t}</span>`).join('')}</div>
    </div>
    ` : ''}

    ${suggestedResponse ? `
    <div style="background: #F0FDF4; border-radius: 8px; padding: 16px; margin-bottom: 16px;">
      <p style="margin: 0 0 4px; font-size: 13px; color: #166534; text-transform: uppercase; letter-spacing: 0.05em;">💡 Önerilen Yanıt Taslağı</p>
      <p style="margin: 0; font-size: 14px; color: #14532D; font-style: italic;">"${suggestedResponse}"</p>
    </div>
    ` : ''}

    <div style="border-top: 1px solid #E5E7EB; padding-top: 16px; margin-top: 8px;">
      <p style="margin: 0; font-size: 12px; color: #9CA3AF;">
        Bu bildirim <strong>${clinicName}</strong> adına ClinicFlow AI tarafından otomatik olarak oluşturulmuştur.
      </p>
    </div>
  </div>
`;
