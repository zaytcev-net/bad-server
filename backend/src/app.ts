import { errors } from 'celebrate'
import cookieParser from 'cookie-parser'
import cors from 'cors'
import 'dotenv/config'
import express, { json, urlencoded } from 'express'
import helmet from 'helmet'
import mongoose from 'mongoose'
import path from 'path'
import { DB_ADDRESS } from './config'
import errorHandler from './middlewares/error-handler'
import routes from './routes'
import { doubleCsrfProtection } from './middlewares/csrf'
import apiRateLimiter from './middlewares/api-rate-limit'

const { PORT = 3000 } = process.env
const app = express()

app.set('trust proxy', 1)

app.use(helmet())

app.use(cookieParser())

const allowedOrigin = process.env.ORIGIN_ALLOW

if (!allowedOrigin) {
    throw new Error('Переменная ORIGIN_ALLOW не задана')
}

app.use(
    cors({
        origin: allowedOrigin,
        credentials: true,
    })
)

app.use(
    `/${process.env.UPLOAD_PATH || 'images'}`,
    express.static(
        path.join(__dirname, 'public', process.env.UPLOAD_PATH || 'images')
    )
)

app.use(urlencoded({ extended: true, limit: '100kb' }))
app.use(json({ limit: '100kb' }))

app.use(doubleCsrfProtection)

app.use(apiRateLimiter)

app.use(routes)
app.use(errors())
app.use(errorHandler)

// eslint-disable-next-line no-console

const bootstrap = async () => {
    try {
        await mongoose.connect(DB_ADDRESS)
        await app.listen(PORT, () => {
            console.info(`Сервер запущен на порту ${PORT}`)
        })
    } catch (error) {
        console.error(error)
    }
}

bootstrap()
