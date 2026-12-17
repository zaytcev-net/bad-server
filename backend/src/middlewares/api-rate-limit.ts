import { rateLimit } from 'express-rate-limit'

const apiRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 40,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Слишком много запросов. Попробуйте позже.',
    },
})

export default apiRateLimiter
