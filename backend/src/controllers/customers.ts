import { NextFunction, Request, Response } from 'express'
import NotFoundError from '../errors/not-found-error'
import User, { IUser } from '../models/user'
import getPagination from '../utils/pagination'
import BadRequestError from '../errors/bad-request-error'
import escapeRegExp from '../utils/escapeRegExp'

// TODO: Добавить guard admin
// eslint-disable-next-line max-len
// Get GET /customers?page=2&limit=5&sort=totalAmount&order=desc&registrationDateFrom=2023-01-01&registrationDateTo=2023-12-31&lastOrderDateFrom=2023-01-01&lastOrderDateTo=2023-12-31&totalAmountFrom=100&totalAmountTo=1000&orderCountFrom=1&orderCountTo=10
export const getCustomers = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const {
            sortField = 'createdAt',
            sortOrder = 'desc',
            registrationDateFrom,
            registrationDateTo,
            lastOrderDateFrom,
            lastOrderDateTo,
            totalAmountFrom,
            totalAmountTo,
            orderCountFrom,
            orderCountTo,
            search,
        } = req.query

        const filters: Record<string, unknown> = {}

        if (registrationDateFrom || registrationDateTo) {
            const dateFilter: Record<string, Date> = {}

            if (registrationDateFrom) {
                dateFilter.$gte = new Date(String(registrationDateFrom))
            }

            if (registrationDateTo) {
                const endOfDay = new Date(String(registrationDateTo))
                endOfDay.setHours(23, 59, 59, 999)
                dateFilter.$lte = endOfDay
            }

            filters.createdAt = dateFilter
        }

        if (lastOrderDateFrom || lastOrderDateTo) {
            const dateFilter: Record<string, Date> = {}

            if (lastOrderDateFrom) {
                dateFilter.$gte = new Date(String(lastOrderDateFrom))
            }

            if (lastOrderDateTo) {
                const endOfDay = new Date(String(lastOrderDateTo))
                endOfDay.setHours(23, 59, 59, 999)
                dateFilter.$lte = endOfDay
            }

            filters.lastOrderDate = dateFilter
        }

        if (totalAmountFrom !== undefined || totalAmountTo !== undefined) {
            const amountFilter: Record<string, number> = {}

            if (totalAmountFrom !== undefined) {
                amountFilter.$gte = Number(totalAmountFrom)
            }

            if (totalAmountTo !== undefined) {
                amountFilter.$lte = Number(totalAmountTo)
            }

            filters.totalAmount = amountFilter
        }

        if (orderCountFrom !== undefined || orderCountTo !== undefined) {
            const countFilter: Record<string, number> = {}

            if (orderCountFrom !== undefined) {
                countFilter.$gte = Number(orderCountFrom)
            }

            if (orderCountTo !== undefined) {
                countFilter.$lte = Number(orderCountTo)
            }

            filters.orderCount = countFilter
        }

        const { page, limit, skip } = getPagination(req, 10)

        const pipeline: any[] = [{ $match: filters }]

        if (typeof search === 'string' && search.length > 0) {
            const searchRegex = new RegExp(escapeRegExp(search), 'i')

            pipeline.push(
                {
                    $lookup: {
                        from: 'orders',
                        localField: 'lastOrder',
                        foreignField: '_id',
                        as: 'lastOrderInfo',
                    },
                },
                {
                    $match: {
                        $or: [
                            { name: searchRegex },
                            { 'lastOrderInfo.deliveryAddress': searchRegex },
                        ],
                    },
                }
            )
        }

        const allowedSortFields = [
            'name',
            'email',
            'createdAt',
            'lastOrderDate',
            'totalAmount',
            'orderCount',
        ]

        const safeSortField = allowedSortFields.includes(String(sortField))
            ? String(sortField)
            : 'createdAt'

        const sortDirection = sortOrder === 'asc' ? 1 : -1

        pipeline.push({
            $facet: {
                customers: [
                    {
                        $sort: {
                            [safeSortField]: sortDirection,
                            _id: 1,
                        },
                    },
                    { $skip: skip },
                    { $limit: limit },
                    {
                        $lookup: {
                            from: 'orders',
                            localField: 'orders',
                            foreignField: '_id',
                            as: 'orders',
                        },
                    },
                    {
                        $lookup: {
                            from: 'orders',
                            let: { orderId: '$lastOrder' },
                            pipeline: [
                                {
                                    $match: {
                                        $expr: {
                                            $eq: ['$_id', '$$orderId'],
                                        },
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

                                {
                                    $lookup: {
                                        from: 'users',
                                        let: { customerId: '$customer' },
                                        pipeline: [
                                            {
                                                $match: {
                                                    $expr: {
                                                        $eq: [
                                                            '$_id',
                                                            '$$customerId',
                                                        ],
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
                            as: 'lastOrder',
                        },
                    },
                    {
                        $unwind: {
                            path: '$lastOrder',
                            preserveNullAndEmptyArrays: true,
                        },
                    },
                    {
                        $project: {
                            _id: 1,
                            name: 1,
                            email: 1,
                            phone: 1,
                            totalAmount: 1,
                            orderCount: 1,
                            lastOrderDate: 1,
                            orders: 1,
                            lastOrder: 1,
                            createdAt: 1,
                            updatedAt: 1,
                        },
                    },
                ],
                metadata: [{ $count: 'totalUsers' }],
            },
        })

        const [result] = await User.aggregate(pipeline)

        const customers = result?.customers ?? []
        const totalUsers = result?.metadata[0]?.totalUsers ?? 0
        const totalPages = Math.ceil(totalUsers / limit)

        return res.status(200).json({
            customers,
            pagination: {
                totalUsers,
                totalPages,
                currentPage: page,
                pageSize: limit,
            },
        })
    } catch (error) {
        return next(error)
    }
}

// TODO: Добавить guard admin
// Get /customers/:id
export const getCustomerById = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const user = await User.findById(req.params.id).populate([
            'orders',
            'lastOrder',
        ])
        res.status(200).json(user)
    } catch (error) {
        next(error)
    }
}

// TODO: Добавить guard admin
// Patch /customers/:id

export const updateCustomer = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const { name, email, phone } = req.body

        const updateData: Partial<Pick<IUser, 'name' | 'email' | 'phone'>> = {}

        if (name !== undefined) updateData.name = name
        if (email !== undefined) updateData.email = email
        if (phone !== undefined) updateData.phone = phone

        if (Object.keys(updateData).length === 0) {
            throw new BadRequestError('Нет данных для обновления')
        }

        const updatedUser = await User.findByIdAndUpdate(
            req.params.id,
            { $set: updateData },
            {
                new: true,
                runValidators: true,
            }
        )
            .orFail(
                () =>
                    new NotFoundError(
                        'Пользователь по заданному id отсутствует в базе'
                    )
            )
            .populate(['orders', 'lastOrder'])

        res.status(200).json(updatedUser)
    } catch (error) {
        next(error)
    }
}

// TODO: Добавить guard admin
// Delete /customers/:id
export const deleteCustomer = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const deletedUser = await User.findByIdAndDelete(req.params.id).orFail(
            () =>
                new NotFoundError(
                    'Пользователь по заданному id отсутствует в базе'
                )
        )
        res.status(200).json(deletedUser)
    } catch (error) {
        next(error)
    }
}
