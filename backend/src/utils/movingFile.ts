import { mkdir, link, unlink } from 'fs/promises'
import { basename, join } from 'path'
import BadRequestError from '../errors/bad-request-error'

async function movingFile(imagePath: string, from: string, to: string) {
    const fileName = basename(imagePath)

    // Разрешаем только имена, которые генерирует сервер.
    const publicPath = process.env.UPLOAD_PATH || 'images'

    if (
        imagePath !== `/${publicPath}/${fileName}` ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(png|jpg|gif)$/i.test(
            fileName
        )
    ) {
        throw new BadRequestError('Недопустимое имя файла')
    }

    const imagePathTemp = join(from, fileName)
    const imagePathPermanent = join(to, fileName)

    await mkdir(to, { recursive: true })

    try {
        // Создаём постоянный файл, только если его ещё нет.
        await link(imagePathTemp, imagePathPermanent)

        // Удаляем временный файл после успешного переноса.
        await unlink(imagePathTemp)
    } catch {
        throw new BadRequestError('Ошибка при сохранении файла')
    }
}

export default movingFile
