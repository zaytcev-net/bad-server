import { NextFunction, Request, Response } from 'express'
import { constants } from 'http2'
import { mkdir, writeFile } from 'fs/promises'
import { randomUUID } from 'crypto'
import { join } from 'path'
import BadRequestError from '../errors/bad-request-error'

const getImageExtension = (buffer: Buffer): string | null => {
    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
        buffer.length >= 8 &&
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47 &&
        buffer[4] === 0x0d &&
        buffer[5] === 0x0a &&
        buffer[6] === 0x1a &&
        buffer[7] === 0x0a
    ) {
        return '.png'
    }

    // JPEG: FF D8 FF
    if (
        buffer.length >= 3 &&
        buffer[0] === 0xff &&
        buffer[1] === 0xd8 &&
        buffer[2] === 0xff
    ) {
        return '.jpg'
    }

    // GIF87a или GIF89a
    if (
        buffer.length >= 6 &&
        (buffer.subarray(0, 6).toString('ascii') === 'GIF87a' ||
            buffer.subarray(0, 6).toString('ascii') === 'GIF89a')
    ) {
        return '.gif'
    }

    return null
}

export const uploadFile = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        if (!req.file) {
            throw new BadRequestError('Файл не загружен')
        }

        if (req.file.size <= 2 * 1024) {
            throw new BadRequestError('Размер файла должен быть больше 2 КБ')
        }

        const extension = getImageExtension(req.file.buffer)

        if (!extension) {
            throw new BadRequestError(
                'Содержимое файла не соответствует PNG, JPEG или GIF'
            )
        }

        const fileName = `${randomUUID()}${extension}`

        const uploadDirectory = join(
            __dirname,
            '../public',
            process.env.UPLOAD_PATH_TEMP || 'temp'
        )

        await mkdir(uploadDirectory, { recursive: true })

        await writeFile(
            join(uploadDirectory, fileName),
            Uint8Array.from(req.file.buffer),
            { flag: 'wx' }
        )

        const publicPath = process.env.UPLOAD_PATH || 'images'

        return res.status(constants.HTTP_STATUS_CREATED).send({
            fileName: `/${publicPath}/${fileName}`,
            originalName: req.file.originalname,
        })
    } catch (error) {
        return next(error)
    }
}

export default {}
