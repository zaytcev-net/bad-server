import { unlink } from 'fs'
import mongoose, { Document } from 'mongoose'
import { join } from 'path'

export interface IFile {
    fileName: string
    originalName: string
}

export interface IProduct extends Document {
    title: string
    image: IFile
    category: string
    description: string
    price: number
}

const cardsSchema = new mongoose.Schema<IProduct>(
    {
        title: {
            type: String,
            unique: true,
            required: [true, 'Поле "title" должно быть заполнено'],
            minlength: [2, 'Минимальная длина поля "title" - 2'],
            maxlength: [30, 'Максимальная длина поля "title" - 30'],
        },
        image: {
            fileName: {
                type: String,
                required: [true, 'Поле "image.fileName" должно быть заполнено'],
            },
            originalName: String,
        },
        category: {
            type: String,
            required: [true, 'Поле "category" должно быть заполнено'],
        },
        description: {
            type: String,
        },
        price: {
            type: Number,
            default: null,
        },
    },
    { versionKey: false }
)

cardsSchema.index({ title: 'text' })

// Безопасно удаляет изображение из публичной директории.
const deleteImage = (fileName: string): void => {
    const publicPath = process.env.UPLOAD_PATH || 'images'
    const prefix = `/${publicPath}/`

    if (
        !/^[a-zA-Z0-9_-]+$/.test(publicPath) ||
        typeof fileName !== 'string' ||
        !fileName.startsWith(prefix)
    ) {
        console.error('Некорректный путь к изображению')
        return
    }

    const actualFileName = fileName.slice(prefix.length)

    if (
        !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(png|jpg|gif)$/i.test(
            actualFileName
        )
    ) {
        console.error('Некорректное имя файла изображения')
        return
    }

    const imagePath = join(__dirname, '../public', publicPath, actualFileName)

    unlink(imagePath, (err) => {
        if (err && err.code !== 'ENOENT') {
            console.error('Ошибка удаления изображения:', err)
        }
    })
}

// Сохраняем имя старого изображения до обновления товара.
cardsSchema.pre('findOneAndUpdate', async function saveOldImage() {
    // @ts-ignore
    const update = this.getUpdate() as Record<string, any> | null
    const updateImage = update?.$set?.image ?? update?.image

    if (!updateImage) {
        return
    }

    const docToUpdate = await this.model.findOne(this.getQuery())

    if (docToUpdate?.image?.fileName) {
        ;(this as any).oldImageFileName = docToUpdate.image.fileName
    }
})

// Удаляем старое изображение после успешного обновления товара.
cardsSchema.post(
    'findOneAndUpdate',
    async function deleteOldImage(doc: IProduct | null) {
        const { oldImageFileName } = this as any

        if (
            oldImageFileName &&
            doc?.image?.fileName &&
            oldImageFileName !== doc.image.fileName
        ) {
            deleteImage(oldImageFileName)
        }
    }
)

// Удаляем изображение после удаления товара.
cardsSchema.post('findOneAndDelete', async (doc: IProduct | null) => {
    if (doc?.image?.fileName) {
        deleteImage(doc.image.fileName)
    }
})

export default mongoose.model<IProduct>('product', cardsSchema)
