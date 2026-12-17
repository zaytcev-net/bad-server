import { Request, Express } from 'express'
import multer, { FileFilterCallback } from 'multer'
import BadRequestError from '../errors/bad-request-error'

const types = ['image/png', 'image/jpeg', 'image/gif']

const fileFilter = (
    _req: Request,
    file: Express.Multer.File,
    cb: FileFilterCallback
) => {
    if (!types.includes(file.mimetype)) {
        return cb(
            new BadRequestError('Допустимы только изображения PNG, JPEG и GIF')
        )
    }

    return cb(null, true)
}

const storage = multer.memoryStorage()

export default multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1,
    },
})
