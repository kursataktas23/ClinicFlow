import winston from 'winston';
import config from '../config/index.js';

const { combine, timestamp, json, colorize, printf } = winston.format;

const devFormat = combine(
    colorize(),
    timestamp({ format: 'HH:mm:ss' }),
    printf(({ timestamp: ts, level, message, ...meta }) => {
        const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
        return `${ts} ${level}: ${message}${metaStr}`;
    }),
);

const prodFormat = combine(timestamp(), json());

const logger = winston.createLogger({
    level: config.env === 'production' ? 'info' : 'debug',
    format: config.env === 'production' ? prodFormat : devFormat,
    transports: [new winston.transports.Console()],
    silent: config.env === 'test',
});

export default logger;
