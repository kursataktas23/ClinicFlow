import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import requestLogger from './middlewares/request-logger.middleware.js';
import errorHandler from './middlewares/error-handler.middleware.js';
import { AppError } from './utils/AppError.js';

const app = express();

app.use(helmet());
app.use(cors());

// Stripe webhook needs raw body, so we mount it before json parser in routes
app.use((req, res, next) => {
    if (req.originalUrl === '/api/v1/billing/webhook') {
        next();
    } else {
        express.json()(req, res, next);
    }
});

app.use(requestLogger);

app.get('/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

import authRoutes from './modules/auth/auth.routes.js';
import userRoutes from './modules/user/user.routes.js';
import clinicRoutes from './modules/clinic/clinic.routes.js';
import surveyRoutes from './modules/survey/survey.routes.js';
import feedbackRoutes from './modules/feedback/feedback.routes.js';
import billingRoutes from './modules/billing/billing.routes.js';
import reportRoutes from './modules/report/report.routes.js';
import adminRoutes from './modules/admin/admin.routes.js';

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/clinics', clinicRoutes);
app.use('/api/v1/surveys', surveyRoutes);
app.use('/api/v1/feedback', feedbackRoutes);
app.use('/api/v1/billing', billingRoutes);
app.use('/api/v1/reports', reportRoutes);
app.use('/api/v1/admin', adminRoutes);

import aiInsightsRoutes from './modules/ai-insights/ai-insights.routes.js';
app.use('/api/v1/ai-insights', aiInsightsRoutes);

import patientRoutes from './modules/patient/patient.routes.js';
app.use('/api/v1/patients', patientRoutes);

app.all('*', (req, _res, next) => {
    next(new AppError(`Route ${req.method} ${req.originalUrl} not found`, 404));
});

app.use(errorHandler);

export default app;
