import { Request } from 'express'
import BadRequestError from '../errors/bad-request-error'

interface Pagination {
    page: number
    limit: number
    skip: number
}

const MAX_PAGE = 2_147_483_647
const MAX_LIMIT = 10

export default function getPagination(
    req: Request,
    defaultLimit = 5
): Pagination {
    const { page = 1, limit = defaultLimit } = req.query

    if (typeof page !== 'string' && typeof page !== 'number') {
        throw new BadRequestError('Номер страницы должен быть числом')
    }

    if (typeof limit !== 'string' && typeof limit !== 'number') {
        throw new BadRequestError('Размер страницы должен быть числом')
    }

    const parsedPage = Number(page)
    const parsedLimit = Number(limit)

    if (
        !Number.isSafeInteger(parsedPage) ||
        parsedPage < 1 ||
        parsedPage > MAX_PAGE
    ) {
        throw new BadRequestError(
            `Номер страницы должен быть целым числом от 1 до ${MAX_PAGE}`
        )
    }

    if (
        !Number.isSafeInteger(parsedLimit) ||
        parsedLimit < 1
    ) {
        throw new BadRequestError(
            'Размер страницы должен быть положительным целым числом'
        )
    }
    const normalizedLimit = Math.min(parsedLimit, MAX_LIMIT)
    const skip = (parsedPage - 1) * normalizedLimit

    if (!Number.isSafeInteger(skip)) {
        throw new BadRequestError('Слишком большой номер страницы')
    }

    return {
        page: parsedPage,
        limit: normalizedLimit,
        skip,
    }
}
