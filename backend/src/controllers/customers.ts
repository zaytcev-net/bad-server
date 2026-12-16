import { NextFunction, Request, Response } from 'express'
import { QueryFilter } from 'mongoose'
import NotFoundError from '../errors/not-found-error'
import Order from '../models/order'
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

        const filters: QueryFilter<Partial<IUser>> = {}

        if (registrationDateFrom || registrationDateTo) {
            const dateFilter: { $gte?: Date; $lte?: Date } = {}

            if (registrationDateFrom) {
                dateFilter.$gte = new Date(registrationDateFrom as string)
            }

            if (registrationDateTo) {
                const endOfDay = new Date(registrationDateTo as string)
                endOfDay.setHours(23, 59, 59, 999)
                dateFilter.$lte = endOfDay
            }

            filters.createdAt = dateFilter
        }

        if (lastOrderDateFrom || lastOrderDateTo) {
            const dateFilter: { $gte?: Date; $lte?: Date } = {}

            if (lastOrderDateFrom) {
                dateFilter.$gte = new Date(lastOrderDateFrom as string)
            }

            if (lastOrderDateTo) {
                const endOfDay = new Date(lastOrderDateTo as string)
                endOfDay.setHours(23, 59, 59, 999)
                dateFilter.$lte = endOfDay
            }

            filters.lastOrderDate = dateFilter
        }

        if (totalAmountFrom || totalAmountTo) {
            const amountFilter: { $gte?: number; $lte?: number } = {}

            if (totalAmountFrom) {
                amountFilter.$gte = Number(totalAmountFrom)
            }

            if (totalAmountTo) {
                amountFilter.$lte = Number(totalAmountTo)
            }

            filters.totalAmount = amountFilter
        }

        if (orderCountFrom || orderCountTo) {
            const countFilter: { $gte?: number; $lte?: number } = {}

            if (orderCountFrom) {
                countFilter.$gte = Number(orderCountFrom)
            }

            if (orderCountTo) {
                countFilter.$lte = Number(orderCountTo)
            }

            filters.orderCount = countFilter
        }

        if (search !== undefined) {
            if (typeof search !== 'string') {
                throw new BadRequestError(
                    'Поисковый запрос должен быть строкой'
                )
            }

            if (search.length > 100) {
                throw new BadRequestError(
                    'Длина поискового запроса не должна превышать 100 символов'
                )
            }

            if (search.length > 0) {
                const searchRegex = new RegExp(escapeRegExp(search), 'i')

                const orders = await Order.find(
                    {
                        deliveryAddress: searchRegex,
                    },
                    '_id'
                )

                const orderIds = orders.map((order) => order._id)

                filters.$or = [
                    { name: searchRegex },
                    { lastOrder: { $in: orderIds } },
                ]
            }
        }

        const sort: { [key: string]: any } = {}

        if (sortField && sortOrder) {
            sort[sortField as string] = sortOrder === 'desc' ? -1 : 1
        }

        const { page, limit, skip } = getPagination(req, 10)

        const options = {
            sort,
            skip,
            limit,
        }

        const users = await User.find(filters, null, options).populate([
            'orders',
            {
                path: 'lastOrder',
                populate: {
                    path: 'products',
                },
            },
            {
                path: 'lastOrder',
                populate: {
                    path: 'customer',
                },
            },
        ])

        const totalUsers = await User.countDocuments(filters)
        const totalPages = Math.ceil(totalUsers / limit)

        res.status(200).json({
            customers: users,
            pagination: {
                totalUsers,
                totalPages,
                currentPage: page,
                pageSize: limit,
            },
        })
    } catch (error) {
        next(error)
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
        const updatedUser = await User.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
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
