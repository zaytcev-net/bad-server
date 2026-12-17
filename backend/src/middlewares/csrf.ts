import { doubleCsrf } from 'csrf-csrf'
import { CSRF_SECRET } from '../config'

const {
    generateCsrfToken,
    doubleCsrfProtection,
} = doubleCsrf({
    getSecret: () => CSRF_SECRET,

    getSessionIdentifier: (req) =>
        `${req.ip}:${req.get('user-agent') || ''}`,

    cookieName: '_csrf',

    cookieOptions: {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
    },
})

export { generateCsrfToken, doubleCsrfProtection }
