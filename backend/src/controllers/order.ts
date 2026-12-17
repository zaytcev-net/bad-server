import { NextFunction, Request, Response } from 'express'
import { QueryFilter, Error as MongooseError } from 'mongoose'
import BadRequestError from '../errors/bad-request-error'
import NotFoundError from '../errors/not-found-error'
import Order, { IOrder, StatusType } from '../models/order'
import Product, { IProduct } from '../models/product'
import escapeRegExp from '../utils/escapeRegExp'
import getPagination from '../utils/pagination'
import sanitizeComment from '../utils/sanitizeComment'

// eslint-disable-next-line max-len
// GET /orders?page=2&limit=5&sort=totalAmount&order=desc&orderDateFrom=2024-07-01&orderDateTo=2024-08-01&status=delivering&totalAmountFrom=100&totalAmountTo=1000&search=%2B1

export const getOrders = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const {
            sortField = 'createdAt',
            sortOrder = 'desc',
            status,
            totalAmountFrom,
            totalAmountTo,
            orderDateFrom,
            orderDateTo,
            search,
        } = req.query

        const filters: QueryFilter<Partial<IOrder>> = {}

        if (status !== undefined) {
            filters.status = status as StatusType
        }

        if (totalAmountFrom !== undefined || totalAmountTo !== undefined) {
            const amountFilter: { $gte?: number; $lte?: number } = {}

            if (totalAmountFrom !== undefined) {
                amountFilter.$gte = Number(totalAmountFrom)
            }

            if (totalAmountTo !== undefined) {
                amountFilter.$lte = Number(totalAmountTo)
            }

            filters.totalAmount = amountFilter
        }

        if (orderDateFrom !== undefined || orderDateTo !== undefined) {
            const dateFilter: { $gte?: Date; $lte?: Date } = {}

            if (orderDateFrom !== undefined) {
                dateFilter.$gte = new Date(String(orderDateFrom))
            }

            if (orderDateTo !== undefined) {
                dateFilter.$lte = new Date(String(orderDateTo))
            }

            filters.createdAt = dateFilter
        }

        const { page, limit, skip } = getPagination(req)

        const searchConditions: any[] = []

        if (search) {
            const searchRegex = new RegExp(escapeRegExp(String(search)), 'i')
            const searchNumber = Number(search)

            searchConditions.push({ 'products.title': searchRegex })

            if (!Number.isNaN(searchNumber)) {
                searchConditions.push({ orderNumber: searchNumber })
            }
        }

        const sortDirection = sortOrder === 'desc' ? -1 : 1

        const aggregatePipeline: any[] = [
            { $match: filters },
            {
                $lookup: {
                    from: 'products',
                    localField: 'products',
                    foreignField: '_id',
                    as: 'products',
                },
            },
        ]

        if (searchConditions.length > 0) {
            aggregatePipeline.push({
                $match: {
                    $or: searchConditions,
                },
            })
        }

        aggregatePipeline.push({
            $facet: {
                orders: [
                    {
                        $sort: {
                            [String(sortField)]: sortDirection,
                            _id: 1,
                        },
                    },
                    { $skip: skip },
                    { $limit: limit },
                    {
                        $lookup: {
                            from: 'users',
                            let: { customerId: '$customer' },
                            pipeline: [
                                {
                                    $match: {
                                        $expr: {
                                            $eq: ['$_id', '$$customerId'],
                                        },
                                    },
                                },
                                {
                                    $project: {
                                        _id: 1,
                                        name: 1,
                                        email: 1,
                                        phone: 1,
                                    },
                                },
                            ],
                            as: 'customer',
                        },
                    },
                    {
                        $unwind: {
                            path: '$customer',
                            preserveNullAndEmptyArrays: true,
                        },
                    },
                    {
                        $project: {
                            _id: 1,
                            orderNumber: 1,
                            status: 1,
                            totalAmount: 1,
                            products: 1,
                            customer: 1,
                            createdAt: 1,
                        },
                    },
                ],
                metadata: [{ $count: 'totalOrders' }],
            },
        })

        const [result] = await Order.aggregate(aggregatePipeline)

        const orders = result?.orders ?? []
        const totalOrders = result?.metadata[0]?.totalOrders ?? 0
        const totalPages = Math.ceil(totalOrders / limit)

        res.status(200).json({
            orders,
            pagination: {
                totalOrders,
                totalPages,
                currentPage: page,
                pageSize: limit,
            },
        })
    } catch (error) {
        next(error)
    }
}

export const getOrdersCurrentUser = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const userId = res.locals.user._id
        const { search } = req.query
        const { page, limit, skip } = getPagination(req)

        const pipeline: any[] = [
            {
                $match: {
                    customer: userId,
                },
            },
            {
                $lookup: {
                    from: 'products',
                    localField: 'products',
                    foreignField: '_id',
                    as: 'products',
                },
            },
        ]

        if (search) {
            const searchRegex = new RegExp(escapeRegExp(String(search)), 'i')
            const searchNumber = Number(search)

            const searchConditions: any[] = [{ 'products.title': searchRegex }]

            if (!Number.isNaN(searchNumber)) {
                searchConditions.push({ orderNumber: searchNumber })
            }

            pipeline.push({
                $match: {
                    $or: searchConditions,
                },
            })
        }

        pipeline.push({
            $facet: {
                orders: [
                    { $sort: { createdAt: -1, _id: 1 } },
                    { $skip: skip },
                    { $limit: limit },
                    {
                        $lookup: {
                            from: 'users',
                            let: { customerId: '$customer' },
                            pipeline: [
                                {
                                    $match: {
                                        $expr: {
                                            $eq: ['$_id', '$$customerId'],
                                        },
                                    },
                                },
                                {
                                    $project: {
                                        _id: 1,
                                        name: 1,
                                        email: 1,
                                        phone: 1,
                                    },
                                },
                            ],
                            as: 'customer',
                        },
                    },
                    {
                        $unwind: {
                            path: '$customer',
                            preserveNullAndEmptyArrays: true,
                        },
                    },
                ],
                metadata: [{ $count: 'totalOrders' }],
            },
        })

        const [result] = await Order.aggregate(pipeline)

        const orders = result?.orders ?? []
        const totalOrders = result?.metadata[0]?.totalOrders ?? 0
        const totalPages = Math.ceil(totalOrders / limit)

        return res.status(200).json({
            orders,
            pagination: {
                totalOrders,
                totalPages,
                currentPage: page,
                pageSize: limit,
            },
        })
    } catch (error) {
        next(error)
    }
}

// Get order by ID
export const getOrderByNumber = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const order = await Order.findOne({
            orderNumber: Number(req.params.orderNumber),
        })
            .populate([
                {
                    path: 'customer',
                    select: 'name email phone',
                },
                {
                    path: 'products',
                },
            ])
            .orFail(
                () =>
                    new NotFoundError(
                        'Заказ по заданному id отсутствует в базе'
                    )
            )
        return res.status(200).json(order)
    } catch (error) {
        if (error instanceof MongooseError.CastError) {
            return next(new BadRequestError('Передан не валидный ID заказа'))
        }
        return next(error)
    }
}

export const getOrderCurrentUserByNumber = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    const userId = res.locals.user._id
    try {
        const order = await Order.findOne({
            orderNumber: Number(req.params.orderNumber),
        })
            .populate([
                {
                    path: 'customer',
                    select: 'name email phone',
                },
                {
                    path: 'products',
                },
            ])
            .orFail(
                () =>
                    new NotFoundError(
                        'Заказ по заданному id отсутствует в базе'
                    )
            )
        if (!order.customer._id.equals(userId)) {
            // Если нет доступа не возвращаем 403, а отдаем 404
            return next(
                new NotFoundError('Заказ по заданному id отсутствует в базе')
            )
        }
        return res.status(200).json(order)
    } catch (error) {
        if (error instanceof MongooseError.CastError) {
            return next(new BadRequestError('Передан не валидный ID заказа'))
        }
        return next(error)
    }
}

// POST /product

export const createOrder = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const { address, payment, phone, total, email, items, comment } =
            req.body

        const userId = res.locals.user._id

        // Очищаем комментарий от потенциально опасного HTML
        const safeComment = sanitizeComment(comment ?? '')

        // Загружаем только товары, указанные в заказе
        const products = await Product.find<IProduct>({
            _id: { $in: items },
        })

        // Создаём Map для быстрого поиска товаров по ID
        const productsById = new Map(
            products.map((product) => [product._id.toString(), product])
        )

        // Проверяем товары и формируем корзину
        const basket: IProduct[] = items.map((id: string) => {
            const product = productsById.get(id)

            if (!product) {
                throw new BadRequestError(`Товар с id ${id} не найден`)
            }

            if (product.price === null) {
                throw new BadRequestError(`Товар с id ${id} не продается`)
            }

            return product
        })

        // Проверяем итоговую сумму заказа
        const totalBasket = basket.reduce((a, c) => a + c.price, 0)

        if (totalBasket !== total) {
            return next(new BadRequestError('Неверная сумма заказа'))
        }

        const newOrder = new Order({
            totalAmount: total,
            products: items,
            payment,
            phone,
            email,
            comment: safeComment,
            customer: userId,
            deliveryAddress: address,
        })

        const populateOrder = await newOrder.populate([
            {
                path: 'customer',
                select: 'name email phone',
            },
            {
                path: 'products',
            },
        ])

        await populateOrder.save()

        return res.status(200).json(populateOrder)
    } catch (error) {
        if (error instanceof MongooseError.ValidationError) {
            return next(new BadRequestError(error.message))
        }

        return next(error)
    }
}

// Update an order
export const updateOrder = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const { status } = req.body
        const updatedOrder = await Order.findOneAndUpdate(
            { orderNumber: Number(req.params.orderNumber) },
            { status },
            { new: true, runValidators: true }
        )
            .orFail(
                () =>
                    new NotFoundError(
                        'Заказ по заданному id отсутствует в базе'
                    )
            )
            .populate([
                {
                    path: 'customer',
                    select: 'name email phone',
                },
                {
                    path: 'products',
                },
            ])
        return res.status(200).json(updatedOrder)
    } catch (error) {
        if (error instanceof MongooseError.ValidationError) {
            return next(new BadRequestError(error.message))
        }
        if (error instanceof MongooseError.CastError) {
            return next(new BadRequestError('Передан не валидный ID заказа'))
        }
        return next(error)
    }
}

// Delete an order
export const deleteOrder = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const deletedOrder = await Order.findByIdAndDelete(req.params.id)
            .orFail(
                () =>
                    new NotFoundError(
                        'Заказ по заданному id отсутствует в базе'
                    )
            )
            .populate([
                {
                    path: 'customer',
                    select: 'name email phone',
                },
                {
                    path: 'products',
                },
            ])
        return res.status(200).json(deletedOrder)
    } catch (error) {
        if (error instanceof MongooseError.CastError) {
            return next(new BadRequestError('Передан не валидный ID заказа'))
        }
        return next(error)
    }
}
