import config from '../../config/index.js';
import logger from '../../utils/logger.js';

/**
 * AI Service — Uses Google Gemini API for sentiment analysis and text generation.
 * Falls back gracefully if API key is not configured.
 */

const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';

/**
 * Call Gemini API with a prompt.
 * @param {string} prompt
 * @returns {Promise<string>}
 */
const callGemini = async (prompt) => {
    if (!config.ai.geminiApiKey) {
        logger.warn('[AIService] Gemini API key not configured, skipping AI analysis');
        return null;
    }

    const url = `${GEMINI_API_URL}?key=${config.ai.geminiApiKey}`;

    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
                temperature: 0.3,
                maxOutputTokens: 1024,
                responseMimeType: 'application/json',
            },
        }),
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Gemini API error (${response.status}): ${errorText}`);
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    return text || null;
};

/**
 * Analyze feedback sentiment, extract tags, generate a summary and suggested response.
 *
 * @param {object} feedback - { id, rating, comment, survey_name, clinic_name }
 * @returns {Promise<object>} - { sentiment, sentimentScore, tags, summary, suggestedResponse, isAtRisk }
 */
export const analyzeFeedback = async (feedback) => {
    const { rating, comment, clinic_name, responses = [] } = feedback;

    // Build context from granular responses
    const responsesContext = responses.map(r =>
        `- ${r.question_text}: ${r.answer_text || r.answer_value}`
    ).join('\n');

    // If no comment and no responses, do basic analysis from rating only
    if ((!comment || comment.trim().length === 0) && responses.length === 0) {
        return ratingOnlyAnalysis(rating);
    }

    const prompt = `
Sen bir klinik hasta geri bildirim analiz uzmanısın. Aşağıdaki hasta geri bildirimini ve anket yanıtlarını analiz et.

Klinik: ${clinic_name || 'Bilinmiyor'}
Genel Puan: ${rating}/5
Genel Yorum: "${comment || 'Yorum bırakılmadı'}"

Detaylı Anket Yanıtları:
${responsesContext || 'Detaylı yanıt bulunmuyor'}

Lütfen aşağıdaki JSON formatında yanıt ver:
{
  "sentiment": "positive" | "neutral" | "negative" | "critical",
  "sentimentScore": -1 ile 1 arası bir sayı (1=çok pozitif, -1=çok negatif),
  "tags": ["ilgili_etiketler", "max_5_adet"],
  "summary": "Yorumun kısa Türkçe özeti (1-2 cümle)",
  "suggestedResponse": "Klinik yöneticisinin hastaya gönderebileceği profesyonel Türkçe yanıt taslağı (2-3 cümle)",
  "isAtRisk": true/false (hasta kaybetme riski var mı?)
}

Kurallar:
- "critical" sentiment: tıbbi hata iması, ciddi şikayet, sağlık riski varsa
- "negative" sentiment: memnuniyetsizlik ama kritik değil
- isAtRisk: puan 1-2 VEYA ciddi şikayet varsa true
- suggestedResponse: empatik, profesyonel, ve çözüm odaklı olmalı
- tags: bekleme_suresi, personel_ilgi, doktor_ilgi, temizlik, fiyat, tedavi_kalitesi, iletisim vb.
`;

    try {
        const responseText = await callGemini(prompt);
        if (!responseText) {
            return ratingOnlyAnalysis(rating);
        }

        const result = JSON.parse(responseText);

        return {
            sentiment: result.sentiment || (rating >= 4 ? 'positive' : rating >= 3 ? 'neutral' : 'negative'),
            sentimentScore: typeof result.sentimentScore === 'number' ? result.sentimentScore : (rating - 3) / 2,
            tags: Array.isArray(result.tags) ? result.tags.slice(0, 5) : [],
            summary: result.summary || comment.substring(0, 100),
            suggestedResponse: result.suggestedResponse || null,
            isAtRisk: result.isAtRisk === true || rating <= 2,
        };
    } catch (err) {
        logger.error('[AIService] Gemini analysis failed, using fallback', { error: err.message });
        return ratingOnlyAnalysis(rating);
    }
};

/**
 * Generate AI coaching insights for a doctor based on aggregated feedback data.
 *
 * @param {object} data - { doctorEmail, overallStats, recentFeedbacks, ratingDistribution }
 * @returns {Promise<object>} - { strengths, improvements, actionItems, overallAssessment }
 */
export const generateDoctorCoaching = async (data) => {
    const { doctorEmail, overallStats, recentFeedbacks, ratingDistribution } = data;

    const feedbackSummary = (recentFeedbacks || [])
        .filter((f) => f.comment)
        .map((f) => `- Puan: ${f.rating}/5, Yorum: "${f.comment}"`)
        .join('\n');

    const prompt = `
Sen bir sağlık hizmetleri performans koçusun. Aşağıdaki doktor performans verilerini analiz et ve gelişim tavsiyeleri üret.

Doktor: ${doctorEmail}
Genel Ortalama: ${overallStats.average_rating || 'Veri yok'}/5
Toplam Geri Bildirim: ${overallStats.total_feedback || 0}
Puan Dağılımı: ${JSON.stringify(ratingDistribution || {})}

Son Geri Bildirimler:
${feedbackSummary || 'Yorum bulunmuyor'}

Lütfen aşağıdaki JSON formatında yanıt ver:
{
  "strengths": ["Güçlü yönler listesi (max 3)"],
  "improvements": ["Gelişim alanları listesi (max 3)"],
  "actionItems": ["Somut aksiyon önerileri (max 3)"],
  "overallAssessment": "Genel değerlendirme (2-3 cümle, Türkçe)"
}

Kurallar:
- Yapıcı ve motive edici bir dil kullan
- Somut ve uygulanabilir öneriler ver
- Mevcut verilere dayalı değerlendirme yap
`;

    try {
        const responseText = await callGemini(prompt);
        if (!responseText) {
            return null;
        }
        return JSON.parse(responseText);
    } catch (err) {
        logger.error('[AIService] Doctor coaching generation failed', { error: err.message });
        return null;
    }
};

/**
 * Fallback analysis when no AI is available or comment is empty.
 */
const ratingOnlyAnalysis = (rating) => {
    const sentiment = rating >= 4 ? 'positive' : rating === 3 ? 'neutral' : rating === 2 ? 'negative' : 'critical';
    return {
        sentiment,
        sentimentScore: (rating - 3) / 2,
        tags: [],
        summary: null,
        suggestedResponse: null,
        isAtRisk: rating <= 2,
    };
};

/**
 * Calculate churn risk for a patient using AI analysis.
 *
 * @param {object} data - { patientName, totalVisits, lastVisitDaysAgo, ratingHistory, sentimentHistory, feedbackSummaries, currentAvgRating }
 * @returns {Promise<object|null>} - { churnScore, riskLevel, factors, recommendedAction }
 */
export const calculateChurnRisk = async (data) => {
    const {
        patientName,
        totalVisits,
        lastVisitDaysAgo,
        ratingHistory,
        sentimentHistory,
        feedbackSummaries,
        currentAvgRating,
    } = data;

    const prompt = `
Sen bir sağlık hizmeti hasta kaybı (churn) tahmin uzmanısın. Aşağıdaki hasta verilerini analiz ederek kaybetme riskini değerlendir.

Hasta: ${patientName}
Toplam Ziyaret: ${totalVisits}
Son Ziyaretten Bu Yana Geçen Gün: ${lastVisitDaysAgo}
Ortalama Puan: ${currentAvgRating || 'Hesaplanmadı'}/5
Puan Geçmişi (en yeniden eskiye): [${ratingHistory.join(', ')}]
Duygu Geçmişi: [${sentimentHistory.join(', ')}]

Son Geri Bildirim Özetleri:
${feedbackSummaries.length > 0 ? feedbackSummaries.join('\n') : 'Veri yok'}

Lütfen aşağıdaki JSON formatında yanıt ver:
{
  "churnScore": 0 ile 1 arası bir sayı (0=kayıp riski yok, 1=kesinlikle kaybedilecek),
  "riskLevel": "low" | "medium" | "high" | "critical",
  "factors": ["Risk faktörleri listesi (Türkçe, max 4 madde)"],
  "recommendedAction": "Kliniğin bu hastayı tutmak için yapması gereken somut, kısa öneri (Türkçe, 1-2 cümle)"
}

Değerlendirme Kuralları:
- Puan TRENDI önemli: düşüş varsa risk artar, yükseliş varsa azalır
- ${lastVisitDaysAgo > 90 ? 'Son ziyaret 90 günden fazla — bu önemli bir risk sinyali' : lastVisitDaysAgo > 60 ? 'Son ziyaret 60 günden fazla — dikkat edimeli' : 'Son ziyaret yakın zamanda'}
- Toplam ziyaret sayısı az + negatif duygu = yüksek risk
- Negatif/kritik sentiment sayısı artan hastalarda risk yüksek
`;

    try {
        const responseText = await callGemini(prompt);
        if (!responseText) return null;

        const result = JSON.parse(responseText);
        return {
            churnScore: typeof result.churnScore === 'number' ? result.churnScore : null,
            riskLevel: result.riskLevel || 'medium',
            factors: Array.isArray(result.factors) ? result.factors.slice(0, 4) : [],
            recommendedAction: result.recommendedAction || null,
        };
    } catch (err) {
        logger.error('[AIService] Churn risk calculation failed', { error: err.message });
        return null;
    }
};
