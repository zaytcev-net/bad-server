import { ErrorRequestHandler } from 'express'
import multer from 'multer'

const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
    if (res.headersSent) {
        return next(err)
    }

    let statusCode = err.statusCode || 500
    let message =
        statusCode === 500 ? 'На сервере произошла ошибка' : err.message

    if (err instanceof multer.MulterError) {
        statusCode = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400

        message =
            err.code === 'LIMIT_FILE_SIZE'
                ? 'Размер файла не должен превышать 5 МБ'
                : 'Ошибка при загрузке файла'
    }

    console.error(err)

    return res.status(statusCode).send({ message })
}

export default errorHandler
