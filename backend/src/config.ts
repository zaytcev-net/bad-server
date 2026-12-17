import { CookieOptions } from 'express'
import ms from 'ms'

const getRequiredSecret = (name: string): string => {
    const secret = process.env[name]

    if (!secret) {
        throw new Error(`Не задана обязательная переменная окружения: ${name}`)
    }

    return secret
}

export const { PORT = '3000' } = process.env
export const { DB_ADDRESS = 'mongodb://127.0.0.1:27017/weblarek' } = process.env
export const ACCESS_TOKEN = {
    secret: getRequiredSecret('AUTH_ACCESS_TOKEN_SECRET'),
    expiry: process.env.AUTH_ACCESS_TOKEN_EXPIRY || '15m',
}
export const REFRESH_TOKEN = {
    secret: getRequiredSecret('AUTH_REFRESH_TOKEN_SECRET'),
    expiry: process.env.AUTH_REFRESH_TOKEN_EXPIRY || '7d',
    cookie: {
        name: 'refreshToken',
        options: {
            httpOnly: true,
            sameSite: 'lax',
            secure: process.env.NODE_ENV === 'production',
            maxAge: ms(process.env.AUTH_REFRESH_TOKEN_EXPIRY || '7d'),
            path: '/',
        } as CookieOptions,
    },
}
export const CSRF_SECRET = getRequiredSecret('CSRF_SECRET')
